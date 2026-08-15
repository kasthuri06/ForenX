from typing import Dict, Any, List, Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime
import structlog

logger = structlog.get_logger()


class RiskScorer:
    """
    AI-powered risk scoring for forensic cases.
    Analyzes multiple factors to generate comprehensive risk scores.
    Every factor is explained for full transparency.
    """

    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    async def calculate_risk_score(self, case_id: str, calculated_by: str) -> Dict[str, Any]:
        # Gather all case data
        case = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        if not case:
            raise ValueError(f"Case {case_id} not found")

        evidence_count = await self.db.evidence.count_documents({"case_id": case_id})
        autopsy_count = await self.db.autopsy_reports.count_documents({"case_id": case_id})
        anomaly_count = await self.db.anomalies.count_documents({"case_id": case_id, "is_resolved": False})
        timeline_count = await self.db.timeline_events.count_documents({"case_id": case_id})

        autopsy = await self.db.autopsy_reports.find_one(
            {"case_id": case_id, "status": "completed"}
        )

        factors = []
        total_score = 0.0

        # Factor 1: Case Priority
        priority = case.get("priority", "medium")
        priority_scores = {"critical": 25, "high": 20, "medium": 12, "low": 5}
        priority_score = priority_scores.get(priority, 12)
        factors.append({
            "factor": "Case Priority",
            "contribution": priority_score,
            "explanation": f"Case is marked as '{priority}' priority. Higher priority cases inherently carry greater risk weight.",
            "evidence_refs": []
        })
        total_score += priority_score

        # Factor 2: Manner of Death from Autopsy
        if autopsy and autopsy.get("analysis"):
            manner = autopsy["analysis"].get("manner_of_death", "undetermined")
            manner_scores = {"homicide": 30, "suicide": 20, "undetermined": 15, "accident": 10, "natural": 5}
            manner_score = manner_scores.get(manner, 15)
            factors.append({
                "factor": "Manner of Death",
                "contribution": manner_score,
                "explanation": f"Autopsy analysis indicates manner of death as '{manner}'. Homicide cases receive highest risk weighting due to public safety implications.",
                "evidence_refs": [str(autopsy["_id"])]
            })
            total_score += manner_score

            # Factor 3: Toxicology
            tox = autopsy["analysis"].get("toxicology_findings", [])
            if tox:
                tox_score = min(15, len(tox) * 5)
                factors.append({
                    "factor": "Toxicological Findings",
                    "contribution": tox_score,
                    "explanation": f"{len(tox)} substance(s) detected in toxicology screen. Presence of multiple substances increases case complexity and risk.",
                    "evidence_refs": [str(autopsy["_id"])]
                })
                total_score += tox_score

        # Factor 4: Anomalies detected
        if anomaly_count > 0:
            anomaly_score = min(20, anomaly_count * 7)
            factors.append({
                "factor": "Unresolved Anomalies",
                "contribution": anomaly_score,
                "explanation": f"{anomaly_count} unresolved anomaly/anomalies detected in case evidence. Inconsistencies in evidence increase investigative risk and complexity.",
                "evidence_refs": []
            })
            total_score += anomaly_score

        # Factor 5: Evidence volume (more evidence = better picture but also more complexity)
        if evidence_count > 0:
            ev_score = min(10, evidence_count * 2)
            factors.append({
                "factor": "Evidence Volume",
                "contribution": ev_score,
                "explanation": f"{evidence_count} evidence item(s) uploaded. Cases with more evidence have higher complexity and require more investigative resources.",
                "evidence_refs": []
            })
            total_score += ev_score

        # Normalize to 0-100
        normalized_score = min(100.0, total_score)
        risk_level = self._score_to_level(normalized_score)

        recommendations = self._generate_recommendations(risk_level, factors, case)

        # Store in database
        risk_doc = {
            "case_id": case_id,
            "overall_score": normalized_score,
            "risk_level": risk_level,
            "factors": factors,
            "summary": f"Case risk level: {risk_level.upper()}. Score: {normalized_score:.1f}/100. Based on {len(factors)} contributing factors.",
            "recommendations": recommendations,
            "calculated_by": calculated_by,
            "confidence": self._calculate_confidence(factors, autopsy),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }

        # Upsert risk score
        await self.db.risk_scores.replace_one(
            {"case_id": case_id},
            risk_doc,
            upsert=True
        )

        # Update case risk score
        await self.db.cases.update_one(
            {"_id": ObjectId(case_id)},
            {"$set": {"risk_score": normalized_score}}
        )

        risk_doc["id"] = case_id
        return risk_doc

    def _score_to_level(self, score: float) -> str:
        if score >= 75:
            return "critical"
        elif score >= 50:
            return "high"
        elif score >= 25:
            return "medium"
        return "low"

    def _calculate_confidence(self, factors: List[Dict], autopsy) -> float:
        base = 0.5
        if len(factors) >= 3:
            base += 0.2
        if autopsy:
            base += 0.2
        return min(0.9, base)

    def _generate_recommendations(
        self,
        risk_level: str,
        factors: List[Dict],
        case: Dict
    ) -> List[str]:
        recommendations = []

        if risk_level in ("critical", "high"):
            recommendations.append("Escalate case to senior investigator for immediate review")
            recommendations.append("Ensure all evidence is secured and chain of custody is maintained")

        if risk_level == "critical":
            recommendations.append("Consider requesting additional forensic resources")
            recommendations.append("Notify relevant authorities per protocol")

        factor_names = [f["factor"] for f in factors]

        if "Unresolved Anomalies" in factor_names:
            recommendations.append("Resolve all detected evidence anomalies before proceeding")

        if "Toxicological Findings" in factor_names:
            recommendations.append("Request comprehensive toxicology analysis from certified laboratory")

        if "Manner of Death" in factor_names:
            for f in factors:
                if f["factor"] == "Manner of Death" and "homicide" in f["explanation"]:
                    recommendations.append("Cross-reference with criminal database")
                    recommendations.append("Interview all known associates")
                    break

        if not recommendations:
            recommendations.append("Continue routine investigation procedures")
            recommendations.append("Document all findings in investigation log")

        return recommendations

    async def get_risk_score(self, case_id: str) -> Optional[Dict[str, Any]]:
        doc = await self.db.risk_scores.find_one({"case_id": case_id})
        if not doc:
            return None
        doc["id"] = str(doc.pop("_id"))
        return doc
