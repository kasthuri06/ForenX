"""Unit tests for Time of Death estimator."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../backend'))

import pytest
from app.services.ai.tod_estimator import TODEstimator
from app.schemas.autopsy import TimeOfDeathRequest


@pytest.fixture
def estimator():
    return TODEstimator()


class TestHenssgeCalculation:
    def test_body_temp_below_ambient(self, estimator):
        # Body temp below ambient — very long PMI
        result = estimator._calculate_henssge(15.0, 20.0, 70.0, "air_still")
        assert result is not None
        assert result["min"] >= 12

    def test_body_temp_at_normal(self, estimator):
        # Body at normal temp — very recent death
        result = estimator._calculate_henssge(37.2, 20.0, 70.0, "air_still")
        assert result is not None
        assert result["max"] <= 5

    def test_cooling_in_water_faster(self, estimator):
        r_still = estimator._calculate_henssge(30.0, 18.0, 70.0, "air_still")
        r_water = estimator._calculate_henssge(30.0, 18.0, 70.0, "water_still")
        assert r_still is not None and r_water is not None
        # Water cools faster → lower PMI
        assert r_water["max"] < r_still["max"]

    def test_heavy_body_cools_slower(self, estimator):
        r_light = estimator._calculate_henssge(30.0, 20.0, 50.0, "air_still")
        r_heavy = estimator._calculate_henssge(30.0, 20.0, 120.0, "air_still")
        assert r_light is not None and r_heavy is not None
        # Heavy body retains heat longer → higher PMI
        assert r_heavy["max"] > r_light["max"]


class TestRigorMortis:
    def test_no_rigor(self, estimator):
        req = TimeOfDeathRequest(case_id="t1", rigor_mortis_stage="none")
        result = estimator.estimate(req)
        assert result["pmi_max_hours"] <= 5

    def test_full_rigor(self, estimator):
        req = TimeOfDeathRequest(case_id="t1", rigor_mortis_stage="full")
        result = estimator.estimate(req)
        assert result["pmi_min_hours"] >= 4
        assert result["pmi_max_hours"] <= 15

    def test_resolved_rigor(self, estimator):
        req = TimeOfDeathRequest(case_id="t1", rigor_mortis_stage="resolved")
        result = estimator.estimate(req)
        assert result["pmi_min_hours"] >= 20


class TestMultipleIndicators:
    def test_higher_confidence_with_more_indicators(self, estimator):
        r1 = estimator.estimate(TimeOfDeathRequest(
            case_id="t1", rigor_mortis_stage="full"))
        r3 = estimator.estimate(TimeOfDeathRequest(
            case_id="t1",
            body_temperature_celsius=28.0,
            ambient_temperature_celsius=18.0,
            rigor_mortis_stage="full",
            livor_mortis_stage="fixed"))
        assert r3["confidence"] > r1["confidence"]

    def test_disclaimer_always_present(self, estimator):
        req = TimeOfDeathRequest(case_id="t1")
        result = estimator.estimate(req)
        assert "disclaimer" in result
        assert len(result["disclaimer"]) > 50

    def test_result_structure(self, estimator):
        req = TimeOfDeathRequest(case_id="t1", rigor_mortis_stage="full")
        result = estimator.estimate(req)
        required_keys = [
            "pmi_min_hours", "pmi_max_hours", "pmi_most_likely_hours",
            "confidence", "risk_level", "medical_explanation",
            "contributing_factors", "timeline", "disclaimer"
        ]
        for key in required_keys:
            assert key in result, f"Missing key: {key}"

    def test_confidence_bounds(self, estimator):
        req = TimeOfDeathRequest(
            case_id="t1",
            body_temperature_celsius=31.0,
            ambient_temperature_celsius=21.0,
            rigor_mortis_stage="developing"
        )
        result = estimator.estimate(req)
        assert 0.0 <= result["confidence"] <= 1.0

    def test_pmi_range_valid(self, estimator):
        req = TimeOfDeathRequest(case_id="t1", rigor_mortis_stage="full")
        result = estimator.estimate(req)
        assert result["pmi_min_hours"] <= result["pmi_most_likely_hours"]
        assert result["pmi_most_likely_hours"] <= result["pmi_max_hours"]
