import pytest
from app.services.ai.tod_estimator import TODEstimator
from app.services.ai.ocr_service import OCRService
from app.schemas.autopsy import TimeOfDeathRequest


class TestTODEstimator:
    def setup_method(self):
        self.estimator = TODEstimator()

    def test_estimate_with_body_temp(self):
        request = TimeOfDeathRequest(
            case_id="test123",
            body_temperature_celsius=30.0,
            ambient_temperature_celsius=20.0,
            body_weight_kg=75.0,
            environment_type="air_still"
        )
        result = self.estimator.estimate(request)
        assert result["pmi_min_hours"] >= 0
        assert result["pmi_max_hours"] > result["pmi_min_hours"]
        assert 0 <= result["confidence"] <= 1
        assert result["medical_explanation"]
        assert result["disclaimer"]

    def test_estimate_with_rigor_mortis(self):
        request = TimeOfDeathRequest(
            case_id="test123",
            rigor_mortis_stage="full"
        )
        result = self.estimator.estimate(request)
        assert result["pmi_min_hours"] >= 0
        assert result["pmi_most_likely_hours"] >= result["pmi_min_hours"]
        assert len(result["contributing_factors"]) > 0

    def test_estimate_with_livor_mortis(self):
        request = TimeOfDeathRequest(
            case_id="test123",
            livor_mortis_stage="fixed"
        )
        result = self.estimator.estimate(request)
        assert result["pmi_min_hours"] >= 0

    def test_estimate_all_indicators(self):
        request = TimeOfDeathRequest(
            case_id="test123",
            body_temperature_celsius=28.0,
            ambient_temperature_celsius=18.0,
            body_weight_kg=80.0,
            rigor_mortis_stage="full",
            livor_mortis_stage="fixed",
            environment_type="air_still",
            humidity_percent=60.0
        )
        result = self.estimator.estimate(request)
        assert result["confidence"] > 0.5
        assert len(result["contributing_factors"]) >= 2

    def test_estimate_insufficient_data(self):
        request = TimeOfDeathRequest(case_id="test123")
        result = self.estimator.estimate(request)
        assert result["confidence"] < 0.3
        assert result["pmi_min_hours"] == 0.0

    def test_disclaimer_always_present(self):
        request = TimeOfDeathRequest(case_id="test123")
        result = self.estimator.estimate(request)
        assert "forensic pathologist" in result["disclaimer"].lower()

    def test_risk_levels(self):
        critical = self.estimator._determine_risk_level(3)
        high = self.estimator._determine_risk_level(12)
        medium = self.estimator._determine_risk_level(48)
        low = self.estimator._determine_risk_level(100)
        assert critical == "critical"
        assert high == "high"
        assert medium == "medium"
        assert low == "low"


class TestOCRService:
    def setup_method(self):
        self.service = OCRService()

    def test_clean_text(self):
        dirty = "Hello  World\n\n\n\nTest   Text\fNew Page"
        clean = self.service._clean_text(dirty)
        assert "  " not in clean
        assert "\n\n\n" not in clean

    def test_clean_empty_text(self):
        result = self.service._clean_text("")
        assert result == ""

    def test_demo_text_fallback(self):
        demo = self.service._get_demo_autopsy_text()
        assert "AUTOPSY REPORT" in demo
        assert "Cause of Death" in demo or "CAUSE OF DEATH" in demo


class TestAutopsyAnalyzerRuleBased:
    def test_rule_based_extraction_homicide(self):
        from app.services.ai.autopsy_analyzer import AutopsyAnalyzer
        analyzer = AutopsyAnalyzer()
        text = """
        AUTOPSY REPORT
        Cause of Death: Subdural hematoma due to blunt force trauma
        Manner of Death: Homicide
        Blood alcohol concentration: 0.12 g/dL
        Postmortem interval: 8-12 hours prior to discovery
        """
        result = analyzer._rule_based_extraction(text)
        assert result["manner_of_death"] == "homicide"
        assert len(result["toxicology_findings"]) > 0
        assert result["pmi_estimate"]["min_hours"] == 8.0
        assert result["pmi_estimate"]["max_hours"] == 12.0

    def test_normalize_analysis(self):
        from app.services.ai.autopsy_analyzer import AutopsyAnalyzer
        analyzer = AutopsyAnalyzer()
        data = {
            "cause_of_death": "Test cause",
            "manner_of_death": "homicide",
            "confidence_score": 0.85,
            "injury_patterns": [{"location": "Head", "type": "Blunt", "description": "Laceration"}],
            "organ_observations": [],
            "toxicology_findings": [],
            "medical_findings": ["Finding 1"],
            "recommendations": ["Rec 1"],
            "extracted_entities": {},
            "reasoning": {}
        }
        result = analyzer._normalize_analysis(data, "test text")
        assert result["cause_of_death"] == "Test cause"
        assert result["confidence_score"] == 0.85
        assert len(result["injury_patterns"]) == 1
