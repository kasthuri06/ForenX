import time
import json
import re
from typing import Dict, Any, Optional, List
from app.services.ai.ai_provider import ai_provider
import structlog

logger = structlog.get_logger()

AUTOPSY_SYSTEM_PROMPT = """You are a forensic AI assistant helping investigators analyze autopsy reports.
Your task is to extract structured medical and forensic information from autopsy report text.
Always be precise, cite specific passages, and explain your reasoning.
Never make claims beyond what the text supports. Always include confidence scores.
Clearly distinguish DOCUMENT FACTS from AI-INFERRED ANALYSIS.
If information is not present in the report, return null or "not available" — do NOT fabricate missing information.
You are an INVESTIGATION SUPPORT TOOL only. All findings must be verified by licensed forensic pathologists."""

AUTOPSY_EXTRACTION_PROMPT = """Extract forensic information from this autopsy report. Return ONLY a JSON object:

{{
  "victim_name": null,
  "victim_age": null,
  "victim_gender": null,
  "autopsy_date": null,
  "pathologist": null,
  "cause_of_death": "string",
  "manner_of_death": "natural/accident/homicide/suicide/undetermined",
  "mechanism_of_death": null,
  "injury_patterns": [{{"location":"","type":"","description":"","significance":""}}],
  "organ_observations": [{{"organ":"","finding":"","abnormal":false}}],
  "toxicology_findings": [{{"substance":"","concentration":null,"significance":""}}],
  "pmi_estimate": {{"min_hours":0,"max_hours":24,"most_likely_hours":12,"confidence":0.5,"method":"","explanation":""}},
  "medical_findings": [],
  "recommendations": [],
  "summary": "string",
  "confidence_score": 0.7,
  "extracted_entities": {{"persons":[],"locations":[],"dates":[],"medical_terms":[]}},
  "reasoning": {{"cause_of_death_reasoning":"","manner_of_death_reasoning":"","pmi_reasoning":"","confidence_reasoning":""}}
}}

REPORT:
{text}

Return ONLY valid JSON, no extra text."""


class AutopsyAnalyzer:
    """AI-powered autopsy report analyzer."""

    async def analyze(self, text: str, file_path: Optional[str] = None) -> Dict[str, Any]:
        start_time = time.time()

        # Extract text from PDF using digital extraction only (no OCR)
        extracted_via_file = False
        if file_path and file_path.strip() and not (text and text.strip()):
            if file_path.endswith(".pdf"):
                text = self._extract_pdf_text(file_path)
                extracted_via_file = True
            # For text files, read directly
            elif file_path.endswith(".txt"):
                try:
                    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                        text = f.read()
                    extracted_via_file = True
                except Exception as e:
                    logger.error("Text file read failed", error=str(e))

        if not text or len(text.strip()) < 50:
            return self._empty_analysis("Insufficient text to analyze")

        # Use AI to extract structured data — Gemini/Groq handles the analysis
        prompt = AUTOPSY_EXTRACTION_PROMPT.format(text=text[:4000])
        raw_response = await ai_provider.generate(prompt, AUTOPSY_SYSTEM_PROMPT)
        analysis_data = ai_provider.extract_json_from_response(raw_response)

        if not analysis_data:
            analysis_data = self._rule_based_extraction(text)

        analysis = self._normalize_analysis(analysis_data, text)
        processing_time = time.time() - start_time

        return {
            "analysis": analysis,
            "original_text": text,
            "ocr_applied": False,  # OCR removed from pipeline
            "processing_time_seconds": round(processing_time, 2)
        }

    def _extract_pdf_text(self, file_path: str) -> str:
        """Extract text from digital PDF using pdfplumber or PyMuPDF — no OCR."""
        # Try pdfplumber first
        try:
            import pdfplumber
            parts = []
            with pdfplumber.open(file_path) as pdf:
                for page in pdf.pages:
                    t = page.extract_text()
                    if t:
                        parts.append(t)
            text = "\n\n".join(parts).strip()
            if len(text) > 100:
                logger.info("PDF text extracted via pdfplumber", chars=len(text))
                return text
        except Exception as e:
            logger.warning("pdfplumber extraction failed", error=str(e))

        # Fallback to PyMuPDF
        try:
            import pymupdf
            parts = []
            doc = pymupdf.open(file_path)
            for page in doc:
                parts.append(page.get_text())
            doc.close()
            text = "\n\n".join(parts).strip()
            if len(text) > 100:
                logger.info("PDF text extracted via PyMuPDF", chars=len(text))
                return text
        except Exception as e:
            logger.warning("PyMuPDF extraction failed", error=str(e))

        logger.warning("Could not extract text from PDF — file may be image-only or corrupted")
        return ""

    def _normalize_analysis(self, data: Dict[str, Any], original_text: str) -> Dict[str, Any]:
        """Normalize and validate AI-extracted data."""
        injury_patterns = []
        for ip in data.get("injury_patterns", []):
            injury_patterns.append({
                "location": ip.get("location", "Unknown"),
                "type": ip.get("type", "Unknown"),
                "description": ip.get("description", ""),
                "significance": ip.get("significance")
            })

        organ_observations = []
        for oo in data.get("organ_observations", []):
            organ_observations.append({
                "organ": oo.get("organ", "Unknown"),
                "finding": oo.get("finding", ""),
                "abnormal": bool(oo.get("abnormal", False))
            })

        toxicology = []
        for tf in data.get("toxicology_findings", []):
            toxicology.append({
                "substance": tf.get("substance", "Unknown"),
                "concentration": tf.get("concentration"),
                "significance": tf.get("significance", "")
            })

        pmi_raw = data.get("pmi_estimate") or {}
        pmi = {
            "min_hours": float(pmi_raw.get("min_hours", 0) or 0),
            "max_hours": float(pmi_raw.get("max_hours", 24) or 24),
            "most_likely_hours": float(pmi_raw.get("most_likely_hours", 12) or 12),
            "confidence": float(pmi_raw.get("confidence", 0.5) or 0.5),
            "method": pmi_raw.get("method", "Clinical indicators"),
            "explanation": pmi_raw.get("explanation", "Based on available indicators")
        }

        return {
            "victim_name": data.get("victim_name"),
            "victim_age": data.get("victim_age"),
            "victim_gender": data.get("victim_gender"),
            "autopsy_date": data.get("autopsy_date"),
            "pathologist": data.get("pathologist"),
            "case_reference": data.get("case_reference"),
            "cause_of_death": data.get("cause_of_death", "Undetermined"),
            "manner_of_death": data.get("manner_of_death", "undetermined"),
            "mechanism_of_death": data.get("mechanism_of_death"),
            "injury_patterns": injury_patterns,
            "organ_observations": organ_observations,
            "toxicology_findings": toxicology,
            "pmi_estimate": pmi,
            "medical_findings": data.get("medical_findings", []),
            "recommendations": data.get("recommendations", []),
            "summary": data.get("summary", "Analysis complete. Please review findings."),
            "confidence_score": min(1.0, max(0.0, float(data.get("confidence_score", 0.7) or 0.7))),
            "extracted_entities": data.get("extracted_entities", {}),
            "reasoning": data.get("reasoning", {})
        }

    def _rule_based_extraction(self, text: str) -> Dict[str, Any]:
        """Fallback rule-based extraction when AI is unavailable."""
        text_lower = text.lower()

        # Extract cause of death
        cod_match = re.search(r'cause of death[:\s]+([^\n]+)', text, re.IGNORECASE)
        cause_of_death = cod_match.group(1).strip() if cod_match else "Unable to determine from text"

        # Extract manner of death
        manner = "undetermined"
        for m in ["homicide", "suicide", "accident", "natural"]:
            if m in text_lower:
                manner = m
                break

        # Extract toxicology
        tox_findings = []
        if "alcohol" in text_lower:
            bac_match = re.search(r'blood alcohol[:\s]+([0-9.]+)', text, re.IGNORECASE)
            tox_findings.append({
                "substance": "Alcohol",
                "concentration": bac_match.group(1) + " g/dL" if bac_match else "Detected",
                "significance": "May have contributed to circumstances"
            })

        # Extract PMI indicators
        pmi_match = re.search(r'postmortem interval[:\s]+([0-9-]+)\s*hours?', text, re.IGNORECASE)
        min_h, max_h = 6.0, 24.0
        if pmi_match:
            nums = re.findall(r'\d+', pmi_match.group(1))
            if len(nums) >= 2:
                min_h, max_h = float(nums[0]), float(nums[1])
            elif nums:
                min_h = max_h = float(nums[0])

        return {
            "cause_of_death": cause_of_death,
            "manner_of_death": manner,
            "mechanism_of_death": None,
            "injury_patterns": [],
            "organ_observations": [],
            "toxicology_findings": tox_findings,
            "pmi_estimate": {
                "min_hours": min_h,
                "max_hours": max_h,
                "most_likely_hours": (min_h + max_h) / 2,
                "confidence": 0.5,
                "method": "Text pattern matching",
                "explanation": "Estimated from text mentions of postmortem indicators"
            },
            "medical_findings": [],
            "recommendations": ["Verify findings with licensed forensic pathologist"],
            "summary": "Rule-based extraction completed. AI analysis recommended for complete results.",
            "confidence_score": 0.5,
            "extracted_entities": {},
            "reasoning": {
                "cause_of_death_reasoning": "Extracted from report text",
                "manner_of_death_reasoning": "Keyword detection",
                "pmi_reasoning": "Pattern matching on text",
                "confidence_reasoning": "Rule-based extraction has lower confidence"
            }
        }

    def _empty_analysis(self, reason: str) -> Dict[str, Any]:
        return {
            "analysis": {
                "cause_of_death": "Unable to analyze",
                "manner_of_death": "undetermined",
                "summary": reason,
                "confidence_score": 0.0,
                "injury_patterns": [],
                "organ_observations": [],
                "toxicology_findings": [],
                "pmi_estimate": None,
                "medical_findings": [],
                "recommendations": [],
                "extracted_entities": {},
                "reasoning": {}
            },
            "original_text": "",
            "ocr_applied": False,
            "processing_time_seconds": 0.0
        }


autopsy_analyzer = AutopsyAnalyzer()
