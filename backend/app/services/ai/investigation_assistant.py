from typing import Dict, Any, List, Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime
import uuid
from app.services.ai.ai_provider import ai_provider
import structlog
import json

logger = structlog.get_logger()

ASSISTANT_SYSTEM_PROMPT = """You are ForensicAI Investigation Assistant, a specialized AI assistant for forensic investigators.

CRITICAL RULES:
1. ONLY answer questions based on the provided case evidence and documents.
2. ALWAYS cite which specific document or evidence you used for each claim.
3. NEVER hallucinate or invent information not present in the evidence.
4. If evidence doesn't contain information to answer a question, say so explicitly.
5. Always include a confidence score (0.0 to 1.0) for your answers.
6. You are an investigation SUPPORT tool. Never replace forensic experts.
7. Always recommend expert verification for critical findings.

Response format:
- Be precise and professional
- Use forensic terminology appropriately
- Structure answers clearly
- Always cite sources"""


class InvestigationAssistant:
    """AI-powered investigation assistant that answers questions about case evidence."""

    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    async def chat(
        self,
        case_id: str,
        user_id: str,
        message: str,
        session_id: Optional[str] = None
    ) -> Dict[str, Any]:
        if not session_id:
            session_id = str(uuid.uuid4())

        # Gather case context
        context = await self._build_context(case_id)

        # Get conversation history
        history = await self._get_history(case_id, user_id, session_id)

        # Build the prompt
        prompt = self._build_prompt(message, context, history)

        # Generate response
        raw_response = await ai_provider.generate(prompt, ASSISTANT_SYSTEM_PROMPT)

        # Parse response
        response_data = self._parse_response(raw_response)

        # Save to history
        await self._save_message(case_id, user_id, session_id, message, response_data)

        return {
            "session_id": session_id,
            "message": message,
            "response": response_data["response"],
            "sources": response_data["sources"],
            "confidence": response_data["confidence"],
            "timestamp": datetime.utcnow()
        }

    async def _build_context(self, case_id: str) -> str:
        context_parts = []

        # Case info
        case = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        if case:
            context_parts.append(f"""CASE INFORMATION:
Case Number: {case.get('case_number')}
Title: {case.get('title')}
Status: {case.get('status')}
Priority: {case.get('priority')}
Description: {case.get('description')}""")

            if case.get("victim_info"):
                vi = case["victim_info"]
                context_parts.append(f"""VICTIM INFORMATION:
Name: {vi.get('full_name', 'N/A')}
Age: {vi.get('age', 'N/A')}
Gender: {vi.get('gender', 'N/A')}""")

        # Autopsy analysis
        autopsy = await self.db.autopsy_reports.find_one(
            {"case_id": case_id, "status": "completed"}
        )
        if autopsy and autopsy.get("analysis"):
            an = autopsy["analysis"]
            context_parts.append(f"""AUTOPSY ANALYSIS (Source: {autopsy.get('file_name', 'Autopsy Report')}):
Cause of Death: {an.get('cause_of_death', 'N/A')}
Manner of Death: {an.get('manner_of_death', 'N/A')}
PMI Estimate: {self._format_pmi(an.get('pmi_estimate'))}
Key Findings: {', '.join(an.get('medical_findings', [])[:5])}
Summary: {an.get('summary', 'N/A')}
Confidence: {an.get('confidence_score', 0):.0%}""")

        # Timeline events
        timeline_events = []
        async for te in self.db.timeline_events.find({"case_id": case_id}).sort("event_time", 1).limit(20):
            timeline_events.append(
                f"- [{te.get('event_time', 'N/A')}] {te.get('event_type', '')}: {te.get('title')} - {te.get('description')}"
            )
        if timeline_events:
            context_parts.append(f"""TIMELINE EVENTS:
{chr(10).join(timeline_events)}""")

        # Anomalies
        anomalies = []
        async for an in self.db.anomalies.find({"case_id": case_id, "is_resolved": False}).limit(10):
            anomalies.append(f"- [{an.get('severity', '').upper()}] {an.get('title')}: {an.get('description')}")
        if anomalies:
            context_parts.append(f"""DETECTED ANOMALIES:
{chr(10).join(anomalies)}""")

        # Risk score
        risk = await self.db.risk_scores.find_one({"case_id": case_id})
        if risk:
            context_parts.append(f"""RISK ASSESSMENT:
Overall Score: {risk.get('overall_score', 0):.1f}/100
Risk Level: {risk.get('risk_level', 'N/A').upper()}
Summary: {risk.get('summary', 'N/A')}""")

        # Evidence list
        ev_list = []
        async for ev in self.db.evidence.find({"case_id": case_id}).limit(10):
            ev_list.append(f"- {ev.get('title')} ({ev.get('evidence_type')}, {ev.get('file_size', 0)//1024}KB)")
        if ev_list:
            context_parts.append(f"""EVIDENCE ITEMS:
{chr(10).join(ev_list)}""")

        return "\n\n".join(context_parts)

    def _format_pmi(self, pmi: Optional[Dict]) -> str:
        if not pmi:
            return "Not estimated"
        return f"{pmi.get('min_hours', 0):.1f}-{pmi.get('max_hours', 0):.1f} hours (confidence: {pmi.get('confidence', 0):.0%})"

    async def _get_history(self, case_id: str, user_id: str, session_id: str) -> List[Dict]:
        history_doc = await self.db.chat_history.find_one({
            "case_id": case_id,
            "user_id": user_id,
            "session_id": session_id
        })
        if history_doc:
            return history_doc.get("messages", [])[-6:]  # Last 3 exchanges
        return []

    def _build_prompt(self, message: str, context: str, history: List[Dict]) -> str:
        history_text = ""
        for h in history:
            role = "Investigator" if h.get("role") == "user" else "Assistant"
            history_text += f"\n{role}: {h.get('content', '')}\n"

        return f"""CASE EVIDENCE AND CONTEXT:
{context}

CONVERSATION HISTORY:{history_text}

INVESTIGATOR QUESTION: {message}

INSTRUCTIONS:
- Answer ONLY based on the case evidence provided above.
- If information is not in the evidence, clearly state that.
- Cite specific sources for each claim.
- Return your response as JSON: {{"response": "string", "sources": [{{"document_name": "string", "document_type": "string", "relevant_excerpt": "string", "relevance_score": 0.0-1.0}}], "confidence": 0.0-1.0}}"""

    def _parse_response(self, raw: str) -> Dict[str, Any]:
        data = ai_provider.extract_json_from_response(raw)
        if data and isinstance(data, dict):
            return {
                "response": data.get("response", raw),
                "sources": data.get("sources", []),
                "confidence": float(data.get("confidence", 0.7))
            }
        return {
            "response": raw,
            "sources": [],
            "confidence": 0.6
        }

    async def _save_message(
        self,
        case_id: str,
        user_id: str,
        session_id: str,
        user_message: str,
        response_data: Dict
    ):
        messages = [
            {"role": "user", "content": user_message, "timestamp": datetime.utcnow()},
            {
                "role": "assistant",
                "content": response_data["response"],
                "sources": response_data["sources"],
                "confidence": response_data["confidence"],
                "timestamp": datetime.utcnow()
            }
        ]

        await self.db.chat_history.update_one(
            {"case_id": case_id, "user_id": user_id, "session_id": session_id},
            {
                "$push": {"messages": {"$each": messages}},
                "$set": {"updated_at": datetime.utcnow()},
                "$setOnInsert": {
                    "created_at": datetime.utcnow(),
                    "case_id": case_id,
                    "user_id": user_id,
                    "session_id": session_id
                }
            },
            upsert=True
        )

    async def get_history(self, case_id: str, user_id: str, session_id: str) -> Dict:
        doc = await self.db.chat_history.find_one({
            "case_id": case_id,
            "user_id": user_id,
            "session_id": session_id
        })
        if not doc:
            return {"session_id": session_id, "case_id": case_id, "messages": [], "created_at": datetime.utcnow(), "updated_at": datetime.utcnow()}
        doc["id"] = str(doc.pop("_id"))
        return doc
