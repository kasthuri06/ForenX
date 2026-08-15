from typing import Dict, Any, List, Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime
from app.services.ai.ai_provider import ai_provider
import structlog
import json

logger = structlog.get_logger()

ANOMALY_SYSTEM_PROMPT = """You are a forensic AI anomaly detection specialist.
Your role is to identify inconsistencies, contradictions, and suspicious patterns in forensic case evidence.
Be precise, cite specific evidence, and explain every finding.
This is an investigation support tool only - all findings require expert human review."""


class AnomalyDetector:
    """Detects anomalies and inconsistencies across forensic case evidence."""

    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    async def detect_anomalies(self, case_id: str, detected_by: str) -> List[Dict[str, Any]]:
        detected = []

        # Gather all evidence
        evidence_list = []
        async for ev in self.db.evidence.find({"case_id": case_id}):
            ev["id"] = str(ev["_id"])
            evidence_list.append(ev)

        # Gather timeline events
        timeline_events = []
        async for te in self.db.timeline_events.find({"case_id": case_id}).sort("event_time", 1):
            te["id"] = str(te["_id"])
            timeline_events.append(te)

        # Gather autopsy analysis
        autopsy = await self.db.autopsy_reports.find_one(
            {"case_id": case_id, "status": "completed"}
        )

        # Run detection algorithms
        duplicates = self._detect_duplicate_evidence(evidence_list)
        detected.extend(duplicates)

        if len(timeline_events) >= 2:
            timeline_anomalies = self._detect_timeline_conflicts(timeline_events)
            detected.extend(timeline_anomalies)

        if autopsy and autopsy.get("analysis"):
            medical_anomalies = self._detect_medical_inconsistencies(autopsy["analysis"], evidence_list)
            detected.extend(medical_anomalies)

        # AI-enhanced anomaly detection
        if evidence_list or timeline_events:
            ai_anomalies = await self._ai_enhanced_detection(
                case_id, evidence_list, timeline_events, autopsy
            )
            detected.extend(ai_anomalies)

        # Store detected anomalies
        stored = []
        for anomaly in detected:
            anomaly_doc = {
                "case_id": case_id,
                "anomaly_type": anomaly["anomaly_type"],
                "severity": anomaly["severity"],
                "title": anomaly["title"],
                "description": anomaly["description"],
                "explanation": anomaly["explanation"],
                "affected_evidence_ids": anomaly.get("affected_evidence_ids", []),
                "detected_by": detected_by,
                "is_resolved": False,
                "resolution_notes": None,
                "metadata": anomaly.get("metadata", {}),
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }
            result = await self.db.anomalies.insert_one(anomaly_doc)
            anomaly_doc["id"] = str(result.inserted_id)
            stored.append(anomaly_doc)

        return stored

    def _detect_duplicate_evidence(self, evidence_list: List[Dict]) -> List[Dict]:
        anomalies = []
        seen_names = {}
        seen_sizes = {}

        for ev in evidence_list:
            name = ev.get("file_name", "").lower()
            size = ev.get("file_size", 0)

            if name in seen_names:
                anomalies.append({
                    "anomaly_type": "duplicate_evidence",
                    "severity": "medium",
                    "title": f"Potential Duplicate Evidence: {ev.get('title', name)}",
                    "description": f"Two evidence items share the same filename: '{name}'",
                    "explanation": "Duplicate filenames may indicate evidence was uploaded multiple times or that identical files from different sources were collected. This requires verification to ensure evidence integrity and chain of custody.",
                    "affected_evidence_ids": [seen_names[name], ev["id"]],
                    "metadata": {"duplicate_filename": name}
                })
            else:
                seen_names[name] = ev["id"]

        return anomalies

    def _detect_timeline_conflicts(self, events: List[Dict]) -> List[Dict]:
        anomalies = []
        prev = None

        for event in events:
            if prev:
                # Check for impossible movements (same location, large time gap claimed)
                prev_loc = prev.get("location")
                curr_loc = event.get("location")
                if (prev_loc and curr_loc and
                        prev_loc != curr_loc and
                        prev_loc != "Unknown" and curr_loc != "Unknown"):

                    time_diff = (event["event_time"] - prev["event_time"]).total_seconds() / 3600
                    if time_diff < 0:
                        anomalies.append({
                            "anomaly_type": "conflicting_timestamp",
                            "severity": "high",
                            "title": "Timestamp Inconsistency Detected",
                            "description": f"Timeline event '{event['title']}' has a timestamp earlier than the preceding event '{prev['title']}'",
                            "explanation": f"Event timestamps are out of chronological order. This may indicate data entry error, timezone discrepancy, or intentional manipulation of evidence timestamps. Time difference: {abs(time_diff):.1f} hours.",
                            "affected_evidence_ids": list(set(
                                prev.get("evidence_ids", []) + event.get("evidence_ids", [])
                            )),
                            "metadata": {
                                "event1": prev["title"],
                                "event2": event["title"],
                                "time_diff_hours": time_diff
                            }
                        })
            prev = event

        return anomalies

    def _detect_medical_inconsistencies(
        self,
        analysis: Dict[str, Any],
        evidence_list: List[Dict]
    ) -> List[Dict]:
        anomalies = []

        pmi = analysis.get("pmi_estimate", {})
        if pmi:
            min_h = pmi.get("min_hours", 0)
            max_h = pmi.get("max_hours", 999)
            confidence = pmi.get("confidence", 1.0)

            if confidence < 0.3:
                anomalies.append({
                    "anomaly_type": "medical_inconsistency",
                    "severity": "medium",
                    "title": "Low Confidence PMI Estimate",
                    "description": "The postmortem interval (PMI) estimate has very low confidence",
                    "explanation": f"The AI analysis assigned a confidence of {confidence:.0%} to the PMI estimate ({min_h}-{max_h} hours). Low confidence indicates conflicting or insufficient forensic indicators. Additional forensic examination is recommended.",
                    "affected_evidence_ids": [],
                    "metadata": {"pmi_confidence": confidence, "pmi_range": f"{min_h}-{max_h}h"}
                })

        # Check for high toxicology with natural manner of death
        tox = analysis.get("toxicology_findings", [])
        manner = analysis.get("manner_of_death", "")
        if tox and manner == "natural" and len(tox) > 2:
            anomalies.append({
                "anomaly_type": "medical_inconsistency",
                "severity": "high",
                "title": "Toxicology-Manner of Death Inconsistency",
                "description": "Multiple substances detected but manner listed as natural",
                "explanation": f"The autopsy identified {len(tox)} substances in toxicology findings, yet the manner of death is classified as 'natural'. This warrants additional expert review to rule out drug-related cause.",
                "affected_evidence_ids": [],
                "metadata": {"substance_count": len(tox), "manner": manner}
            })

        return anomalies

    async def _ai_enhanced_detection(
        self,
        case_id: str,
        evidence_list: List[Dict],
        timeline_events: List[Dict],
        autopsy: Optional[Dict]
    ) -> List[Dict]:
        summary = {
            "evidence_count": len(evidence_list),
            "timeline_event_count": len(timeline_events),
            "evidence_types": list(set(e.get("evidence_type") for e in evidence_list)),
            "autopsy_available": autopsy is not None
        }

        if autopsy and autopsy.get("analysis"):
            summary["cause_of_death"] = autopsy["analysis"].get("cause_of_death")
            summary["manner_of_death"] = autopsy["analysis"].get("manner_of_death")

        prompt = f"""Analyze this forensic case summary and identify any additional anomalies or inconsistencies not already detected:

Case Summary: {json.dumps(summary, indent=2, default=str)}

Return a JSON array of anomalies. Each anomaly should have:
{{
  "anomaly_type": "conflicting_timestamp|impossible_movement|medical_inconsistency|duplicate_evidence|suspicious_pattern|data_integrity",
  "severity": "low|medium|high|critical",
  "title": "string",
  "description": "string",
  "explanation": "string - detailed forensic reasoning",
  "metadata": {{}}
}}

Return empty array [] if no additional anomalies found. Return ONLY the JSON array."""

        response = await ai_provider.generate(prompt, ANOMALY_SYSTEM_PROMPT)
        data = ai_provider.extract_json_from_response(response)

        if isinstance(data, list):
            ai_anomalies = []
            for item in data:
                if isinstance(item, dict) and item.get("title"):
                    ai_anomalies.append({
                        "anomaly_type": item.get("anomaly_type", "suspicious_pattern"),
                        "severity": item.get("severity", "medium"),
                        "title": item.get("title", "AI-Detected Anomaly"),
                        "description": item.get("description", ""),
                        "explanation": item.get("explanation", "AI-detected pattern"),
                        "affected_evidence_ids": [],
                        "metadata": item.get("metadata", {"source": "ai_enhanced"})
                    })
            return ai_anomalies

        return []

    async def get_anomalies(self, case_id: str) -> List[Dict]:
        cursor = self.db.anomalies.find({"case_id": case_id}).sort("created_at", -1)
        anomalies = []
        async for doc in cursor:
            doc["id"] = str(doc.pop("_id"))
            anomalies.append(doc)
        return anomalies

    async def resolve_anomaly(self, anomaly_id: str, resolution_notes: str) -> Dict:
        await self.db.anomalies.update_one(
            {"_id": ObjectId(anomaly_id)},
            {"$set": {
                "is_resolved": True,
                "resolution_notes": resolution_notes,
                "updated_at": datetime.utcnow()
            }}
        )
        doc = await self.db.anomalies.find_one({"_id": ObjectId(anomaly_id)})
        doc["id"] = str(doc.pop("_id"))
        return doc
