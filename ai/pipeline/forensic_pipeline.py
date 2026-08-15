"""
ForensicAI Processing Pipeline
Orchestrates the complete AI analysis pipeline for forensic cases.
"""

from typing import Dict, Any, Optional
import structlog

logger = structlog.get_logger()


class ForensicPipeline:
    """
    Main orchestrator for the ForensicAI analysis pipeline.

    Pipeline Steps:
    1. Document Ingestion (PDF/Image/Text)
    2. OCR Processing (if needed)
    3. Text Cleaning & Normalization
    4. Medical NLP Entity Extraction
    5. Cause/Manner of Death Detection
    6. PMI Estimation
    7. Risk Factor Analysis
    8. Anomaly Detection
    9. Confidence Calculation
    10. Structured JSON Generation
    """

    def __init__(self):
        self.steps = [
            "document_ingestion",
            "ocr_processing",
            "text_cleaning",
            "medical_nlp",
            "entity_extraction",
            "cod_detection",
            "pmi_estimation",
            "risk_analysis",
            "anomaly_detection",
            "confidence_calculation",
            "json_generation",
        ]

    async def run(self, document_path: str, case_id: str) -> Dict[str, Any]:
        """Run the complete analysis pipeline."""
        from app.services.ai.ocr_service import ocr_service
        from app.services.ai.autopsy_analyzer import autopsy_analyzer

        logger.info("Starting forensic pipeline", case_id=case_id, document=document_path)

        # Step 1-2: Extract text
        text, ocr_applied = await ocr_service.extract_text_from_pdf(document_path)

        if not text:
            logger.warning("No text extracted", document=document_path)
            return {"status": "failed", "error": "No text could be extracted"}

        # Steps 3-10: Run analysis
        result = await autopsy_analyzer.analyze(text=text)
        result["pipeline_steps_completed"] = len(self.steps)
        result["case_id"] = case_id

        logger.info("Pipeline complete", case_id=case_id, confidence=result["analysis"].get("confidence_score"))
        return result

    def get_pipeline_status(self) -> Dict[str, Any]:
        return {
            "pipeline_version": "1.0.0",
            "steps": self.steps,
            "total_steps": len(self.steps),
            "status": "ready",
        }


forensic_pipeline = ForensicPipeline()
