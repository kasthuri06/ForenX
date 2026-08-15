from typing import Dict, Any, List, Optional
from datetime import datetime
from app.services.ai.ai_provider import ai_provider
import structlog
import json

logger = structlog.get_logger()

CORRELATOR_SYSTEM_PROMPT = """You are a digital forensics correlation specialist.
Analyze digital evidence including CCTV timestamps, GPS logs, call records, and location data.
Identify patterns, gaps, suspicious movements, and correlations.
This is an investigation support tool - all findings require expert human review."""


class DigitalCorrelator:
    """Correlates digital evidence to generate unified timelines and detect patterns."""

    async def correlate(self, request_data: Dict[str, Any]) -> Dict[str, Any]:
        all_events = []

        # Process CCTV timestamps
        for entry in request_data.get("cctv_timestamps", []):
            if entry.get("timestamp"):
                all_events.append({
                    "time": entry["timestamp"],
                    "type": "cctv",
                    "source": entry.get("location", "Unknown CCTV"),
                    "description": entry.get("description", "CCTV footage event"),
                    "raw": entry
                })

        # Process GPS logs
        for entry in request_data.get("gps_logs", []):
            if entry.get("timestamp"):
                all_events.append({
                    "time": entry["timestamp"],
                    "type": "gps",
                    "source": f"GPS: {entry.get('lat', 'N/A')}, {entry.get('lng', 'N/A')}",
                    "description": entry.get("description", "GPS location recorded"),
                    "raw": entry
                })

        # Process call logs
        for entry in request_data.get("call_logs", []):
            if entry.get("timestamp"):
                all_events.append({
                    "time": entry["timestamp"],
                    "type": "call",
                    "source": entry.get("number", "Unknown number"),
                    "description": f"{entry.get('type', 'Call')} - Duration: {entry.get('duration', 'N/A')}",
                    "raw": entry
                })

        # Process mobile metadata
        for entry in request_data.get("mobile_metadata", []):
            if entry.get("timestamp"):
                all_events.append({
                    "time": entry["timestamp"],
                    "type": "mobile",
                    "source": entry.get("device", "Mobile device"),
                    "description": entry.get("description", "Mobile data point"),
                    "raw": entry
                })

        # Process location history
        for entry in request_data.get("location_history", []):
            if entry.get("timestamp"):
                all_events.append({
                    "time": entry["timestamp"],
                    "type": "location",
                    "source": entry.get("source", "Location history"),
                    "description": entry.get("place", "Location point"),
                    "raw": entry
                })

        # Sort by time
        def parse_time(t):
            try:
                if isinstance(t, str):
                    return datetime.fromisoformat(t.replace("Z", "+00:00"))
                return datetime.min
            except Exception:
                return datetime.min

        all_events.sort(key=lambda x: parse_time(x["time"]))

        # Build unified timeline
        unified_timeline = []
        for i, ev in enumerate(all_events):
            unified_timeline.append({
                "sequence": i + 1,
                "timestamp": ev["time"],
                "event_type": ev["type"],
                "source": ev["source"],
                "description": ev["description"],
                "metadata": ev.get("raw", {})
            })

        # Detect missing intervals
        missing_intervals = self._detect_missing_intervals(all_events)

        # Detect suspicious movements
        suspicious = self._detect_suspicious_movements(all_events)

        # Generate evidence relationships
        relationships = self._find_relationships(all_events)

        # AI-enhanced analysis
        ai_insights = await self._ai_analysis(all_events, missing_intervals, suspicious)

        return {
            "unified_timeline": unified_timeline,
            "missing_intervals": missing_intervals,
            "suspicious_movements": suspicious,
            "evidence_relationships": relationships,
            "anomalies_detected": len(missing_intervals) + len(suspicious),
            "summary": ai_insights.get("summary", self._build_summary(all_events, missing_intervals, suspicious))
        }

    def _detect_missing_intervals(self, events: List[Dict]) -> List[Dict]:
        if len(events) < 2:
            return []

        gaps = []
        for i in range(len(events) - 1):
            t1 = self._parse_time(events[i]["time"])
            t2 = self._parse_time(events[i + 1]["time"])
            if t1 and t2:
                gap_hours = (t2 - t1).total_seconds() / 3600
                if gap_hours > 2.0:
                    gaps.append({
                        "from_event": events[i]["description"],
                        "to_event": events[i + 1]["description"],
                        "from_time": events[i]["time"],
                        "to_time": events[i + 1]["time"],
                        "gap_hours": round(gap_hours, 2),
                        "significance": "high" if gap_hours > 6 else "medium",
                        "explanation": f"No digital activity recorded for {gap_hours:.1f} hours between events. This gap may indicate device was off, location was without coverage, or data was deleted."
                    })
        return gaps

    def _detect_suspicious_movements(self, events: List[Dict]) -> List[Dict]:
        suspicious = []
        gps_events = [e for e in events if e["type"] in ("gps", "location")]

        for i in range(len(gps_events) - 1):
            curr = gps_events[i].get("raw", {})
            next_ev = gps_events[i + 1].get("raw", {})

            lat1 = float(curr.get("lat") or 0)
            lng1 = float(curr.get("lng") or 0)
            lat2 = float(next_ev.get("lat") or 0)
            lng2 = float(next_ev.get("lng") or 0)

            if not (lat1 or lng1 or lat2 or lng2):
                continue

            t1 = self._parse_time(gps_events[i]["time"])
            t2 = self._parse_time(gps_events[i + 1]["time"])

            if t1 and t2:
                hours = max(0.001, (t2 - t1).total_seconds() / 3600)
                # Rough distance in degrees
                dist_deg = ((lat2 - lat1) ** 2 + (lng2 - lng1) ** 2) ** 0.5
                dist_km = dist_deg * 111
                speed_kmh = dist_km / hours

                if speed_kmh > 150:
                    suspicious.append({
                        "from_location": f"{lat1}, {lng1}",
                        "to_location": f"{lat2}, {lng2}",
                        "from_time": gps_events[i]["time"],
                        "to_time": gps_events[i + 1]["time"],
                        "estimated_speed_kmh": round(speed_kmh, 1),
                        "distance_km": round(dist_km, 1),
                        "severity": "critical" if speed_kmh > 500 else "high",
                        "explanation": f"Estimated travel speed of {speed_kmh:.0f} km/h between locations is suspicious. Maximum realistic vehicle speed would be ~200 km/h. This may indicate GPS data tampering or erroneous coordinates."
                    })

        return suspicious

    def _find_relationships(self, events: List[Dict]) -> List[Dict]:
        relationships = []
        type_groups = {}

        for ev in events:
            t = ev["type"]
            if t not in type_groups:
                type_groups[t] = []
            type_groups[t].append(ev)

        types = list(type_groups.keys())
        for i, t1 in enumerate(types):
            for t2 in types[i + 1:]:
                if type_groups[t1] and type_groups[t2]:
                    relationships.append({
                        "source_type": t1,
                        "target_type": t2,
                        "relationship": f"{t1.upper()} data correlates with {t2.upper()} records",
                        "event_count": len(type_groups[t1]) + len(type_groups[t2]),
                        "description": f"{len(type_groups[t1])} {t1} events and {len(type_groups[t2])} {t2} events can be cross-referenced for timeline verification"
                    })

        return relationships

    async def _ai_analysis(
        self,
        events: List[Dict],
        gaps: List[Dict],
        suspicious: List[Dict]
    ) -> Dict[str, Any]:
        if not events:
            return {}

        summary_data = {
            "total_events": len(events),
            "event_types": list(set(e["type"] for e in events)),
            "gaps_found": len(gaps),
            "suspicious_movements": len(suspicious),
            "time_range": {
                "start": events[0]["time"] if events else None,
                "end": events[-1]["time"] if events else None
            }
        }

        prompt = f"""Analyze this digital evidence correlation summary and provide insights:

{json.dumps(summary_data, indent=2, default=str)}

Provide a brief investigative summary (2-3 sentences) highlighting key findings and investigative recommendations.
Return as JSON: {{"summary": "string"}}"""

        response = await ai_provider.generate(prompt, CORRELATOR_SYSTEM_PROMPT)
        data = ai_provider.extract_json_from_response(response)
        return data or {}

    def _build_summary(
        self,
        events: List[Dict],
        gaps: List[Dict],
        suspicious: List[Dict]
    ) -> str:
        return (
            f"Digital correlation analysis complete. {len(events)} events analyzed from "
            f"{len(set(e['type'] for e in events))} source type(s). "
            f"{len(gaps)} time gap(s) identified. "
            f"{len(suspicious)} suspicious movement(s) detected. "
            "Review timeline for complete analysis."
        )

    def _parse_time(self, t):
        try:
            if isinstance(t, str):
                return datetime.fromisoformat(t.replace("Z", "+00:00"))
            return None
        except Exception:
            return None


digital_correlator = DigitalCorrelator()
