from typing import Dict, Any, List, Optional
from app.schemas.autopsy import TimeOfDeathRequest
import structlog
import math

logger = structlog.get_logger()

RIGOR_STAGES = {
    "none": {"description": "No rigor mortis", "min_h": 0, "max_h": 3},
    "early": {"description": "Early onset", "min_h": 2, "max_h": 6},
    "developing": {"description": "Developing rigor", "min_h": 4, "max_h": 8},
    "full": {"description": "Full rigor mortis", "min_h": 6, "max_h": 12},
    "partially_resolved": {"description": "Partial resolution", "min_h": 12, "max_h": 24},
    "resolved": {"description": "Fully resolved", "min_h": 24, "max_h": 48},
}

LIVOR_STAGES = {
    "none": {"description": "No livor mortis", "min_h": 0, "max_h": 2},
    "early": {"description": "Early blanchable", "min_h": 1, "max_h": 4},
    "well_developed": {"description": "Well developed, still blanchable", "min_h": 4, "max_h": 8},
    "fixed": {"description": "Fixed, non-blanchable", "min_h": 8, "max_h": 48},
    "pronounced": {"description": "Pronounced/dark", "min_h": 12, "max_h": 72},
}


class TODEstimator:
    """
    Time of Death estimator using multiple forensic indicators.
    Based on Henssge's nomogram and standard forensic methodology.
    DISCLAIMER: This is an investigation support tool only.
    All estimations must be verified by licensed forensic pathologists.
    """

    def estimate(self, request: TimeOfDeathRequest) -> Dict[str, Any]:
        estimates = []
        factors = []

        # Henssge Nomogram (body cooling method)
        if (request.body_temperature_celsius is not None and
                request.ambient_temperature_celsius is not None):
            hensge = self._calculate_henssge(
                request.body_temperature_celsius,
                request.ambient_temperature_celsius,
                request.body_weight_kg,
                request.environment_type
            )
            if hensge:
                estimates.append(hensge)
                factors.append({
                    "factor": "Body Temperature (Algor Mortis)",
                    "value": f"{request.body_temperature_celsius}°C body / {request.ambient_temperature_celsius}°C ambient",
                    "pmi_estimate": f"{hensge['min']:.1f}-{hensge['max']:.1f} hours",
                    "contribution": 0.4,
                    "explanation": f"Henssge nomogram calculation. Body cools ~1°C/hour under standard conditions. Corrected for environment type '{request.environment_type or 'standard'}'."
                })

        # Rigor Mortis
        if request.rigor_mortis_stage:
            rigor_key = request.rigor_mortis_stage.lower().replace(" ", "_")
            if rigor_key in RIGOR_STAGES:
                stage = RIGOR_STAGES[rigor_key]
                estimates.append({"min": stage["min_h"], "max": stage["max_h"], "weight": 0.3})
                factors.append({
                    "factor": "Rigor Mortis",
                    "value": stage["description"],
                    "pmi_estimate": f"{stage['min_h']}-{stage['max_h']} hours",
                    "contribution": 0.3,
                    "explanation": f"Rigor mortis typically begins 2-4 hours post-mortem, reaches full development at 6-12 hours, and fully resolves at 24-48 hours. Stage '{request.rigor_mortis_stage}' is consistent with the estimated PMI range."
                })

        # Livor Mortis
        if request.livor_mortis_stage:
            livor_key = request.livor_mortis_stage.lower().replace(" ", "_")
            if livor_key in LIVOR_STAGES:
                stage = LIVOR_STAGES[livor_key]
                estimates.append({"min": stage["min_h"], "max": stage["max_h"], "weight": 0.25})
                factors.append({
                    "factor": "Livor Mortis",
                    "value": stage["description"],
                    "pmi_estimate": f"{stage['min_h']}-{stage['max_h']} hours",
                    "contribution": 0.25,
                    "explanation": f"Livor mortis (hypostasis) begins 1-2 hours post-mortem. It becomes fixed and non-blanchable at approximately 8-12 hours. Stage '{request.livor_mortis_stage}' indicates the observed distribution."
                })

        if not estimates:
            return self._insufficient_data_response()

        # Weighted combination
        combined = self._combine_estimates(estimates)
        confidence = self._calculate_confidence(len(estimates), request)
        risk_level = self._determine_risk_level(combined["most_likely"])

        timeline = self._generate_timeline(combined["most_likely"], combined["min"], combined["max"])

        return {
            "pmi_min_hours": round(combined["min"], 1),
            "pmi_max_hours": round(combined["max"], 1),
            "pmi_most_likely_hours": round(combined["most_likely"], 1),
            "confidence": round(confidence, 2),
            "risk_level": risk_level,
            "medical_explanation": self._generate_explanation(request, combined, factors),
            "contributing_factors": factors,
            "timeline": timeline,
            "disclaimer": (
                "IMPORTANT: This is an AI-generated estimation for investigative support only. "
                "Postmortem interval estimates have inherent variability. "
                "Environmental conditions, individual physiology, and other factors can significantly affect accuracy. "
                "All findings MUST be reviewed and validated by a licensed forensic pathologist before any official determination."
            )
        }

    def _calculate_henssge(
        self,
        body_temp: float,
        ambient_temp: float,
        weight_kg: Optional[float],
        environment: Optional[str]
    ) -> Optional[Dict[str, Any]]:
        if body_temp <= ambient_temp:
            return {"min": 12.0, "max": 48.0, "weight": 0.4}

        if body_temp >= 37.2:
            return {"min": 0.0, "max": 3.0, "weight": 0.4}

        # Cooling factor based on environment
        env_factors = {
            "air_still": 1.0,
            "air_moving": 1.3,
            "water_still": 1.8,
            "water_flowing": 2.5,
            "buried": 0.5,
        }
        f = env_factors.get(environment or "air_still", 1.0)

        # Body weight correction (Henssge formula approximation)
        weight_factor = 1.0
        if weight_kg:
            weight_factor = (weight_kg / 70.0) ** 0.5

        # Simplified Henssge: cooling rate ~0.85°C/hour corrected
        cooling_rate = 0.85 * f / weight_factor
        normal_body_temp = 37.2
        temp_diff = normal_body_temp - ambient_temp
        current_diff = body_temp - ambient_temp

        if temp_diff <= 0:
            return None

        ratio = current_diff / temp_diff
        if ratio <= 0 or ratio >= 1:
            return None

        pmi = -math.log(ratio) / cooling_rate

        variance = max(1.0, pmi * 0.3)
        return {
            "min": max(0.0, pmi - variance),
            "max": pmi + variance,
            "weight": 0.4
        }

    def _combine_estimates(self, estimates: List[Dict]) -> Dict[str, float]:
        if not estimates:
            return {"min": 0, "max": 24, "most_likely": 12}

        total_weight = sum(e.get("weight", 1.0) for e in estimates)
        weighted_min = sum(e["min"] * e.get("weight", 1.0) for e in estimates) / total_weight
        weighted_max = sum(e["max"] * e.get("weight", 1.0) for e in estimates) / total_weight

        # Expand range to encompass all estimates
        absolute_min = min(e["min"] for e in estimates)
        absolute_max = max(e["max"] for e in estimates)
        final_min = max(0, min(weighted_min, absolute_min + (absolute_max - absolute_min) * 0.1))
        final_max = min(absolute_max + (absolute_max - absolute_min) * 0.1, absolute_max)

        return {
            "min": final_min,
            "max": final_max,
            "most_likely": (weighted_min + weighted_max) / 2
        }

    def _calculate_confidence(self, indicator_count: int, request: TimeOfDeathRequest) -> float:
        base = 0.4 + (indicator_count * 0.15)
        if request.body_weight_kg:
            base += 0.05
        if request.environment_type:
            base += 0.05
        return min(0.85, base)

    def _determine_risk_level(self, pmi_hours: float) -> str:
        if pmi_hours < 6:
            return "critical"
        elif pmi_hours < 24:
            return "high"
        elif pmi_hours < 72:
            return "medium"
        return "low"

    def _generate_explanation(
        self,
        request: TimeOfDeathRequest,
        combined: Dict,
        factors: List[Dict]
    ) -> str:
        parts = [
            f"Based on {len(factors)} forensic indicator(s), the estimated postmortem interval (PMI) "
            f"is {combined['min']:.1f} to {combined['max']:.1f} hours, with {combined['most_likely']:.1f} hours being most likely. "
        ]
        factor_names = [f["factor"] for f in factors]
        parts.append(f"Contributing indicators: {', '.join(factor_names)}. ")

        if request.ambient_temperature_celsius is not None:
            if request.ambient_temperature_celsius > 25:
                parts.append("NOTE: High ambient temperature accelerates decomposition and may shorten apparent PMI. ")
            elif request.ambient_temperature_celsius < 10:
                parts.append("NOTE: Low ambient temperature slows decomposition and may extend apparent PMI. ")

        return "".join(parts)

    def _generate_timeline(
        self,
        most_likely: float,
        min_h: float,
        max_h: float
    ) -> List[Dict[str, str]]:
        return [
            {
                "stage": "Death",
                "estimated_offset_hours": "0",
                "description": "Time of death (estimated reference point)"
            },
            {
                "stage": "Early Changes",
                "estimated_offset_hours": "0-2",
                "description": "Algor mortis begins, early livor mortis appears"
            },
            {
                "stage": "Rigor Development",
                "estimated_offset_hours": "2-6",
                "description": "Rigor mortis begins, livor mortis develops"
            },
            {
                "stage": "Full Rigor",
                "estimated_offset_hours": "6-12",
                "description": "Complete rigor mortis, livor becomes fixed"
            },
            {
                "stage": "Discovery (Estimated)",
                "estimated_offset_hours": f"{most_likely:.1f} ({min_h:.1f}-{max_h:.1f})",
                "description": "Estimated time of discovery based on forensic indicators"
            }
        ]

    def _insufficient_data_response(self) -> Dict[str, Any]:
        return {
            "pmi_min_hours": 0.0,
            "pmi_max_hours": 72.0,
            "pmi_most_likely_hours": 24.0,
            "confidence": 0.1,
            "risk_level": "unknown",
            "medical_explanation": "Insufficient forensic indicators provided for accurate PMI estimation. Please provide body temperature, ambient temperature, rigor mortis stage, and/or livor mortis stage.",
            "contributing_factors": [],
            "timeline": [],
            "disclaimer": "IMPORTANT: This is an AI-generated estimation for investigative support only. All findings MUST be reviewed by a licensed forensic pathologist."
        }


tod_estimator = TODEstimator()
