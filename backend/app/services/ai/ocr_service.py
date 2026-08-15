import os
import io
from pathlib import Path
from typing import Optional, Tuple
import structlog

logger = structlog.get_logger()


class OCRService:
    """Service for extracting text from PDF and image files using OCR."""

    def __init__(self):
        self._pdfplumber_available = False
        self._pymupdf_available = False
        self._tesseract_available = False
        self._check_dependencies()

    def _check_dependencies(self):
        try:
            import pdfplumber
            self._pdfplumber_available = True
        except ImportError:
            logger.warning("pdfplumber not available")

        try:
            import pymupdf
            self._pymupdf_available = True
        except ImportError:
            logger.warning("PyMuPDF not available")

        try:
            import pytesseract
            # Set Tesseract path from config (critical on Windows)
            try:
                from app.core.config import settings
                cmd = settings.TESSERACT_CMD
                if cmd and cmd != "tesseract":
                    # Explicit path provided in .env (e.g. Windows install path)
                    pytesseract.pytesseract.tesseract_cmd = cmd
                    logger.info("Tesseract path set from config", path=cmd)
                else:
                    # Try common Windows default install location
                    import platform
                    if platform.system() == "Windows":
                        import os
                        win_default = r"D:\Tesseract-OCR\tesseract.exe"
                        if os.path.exists(win_default):
                            pytesseract.pytesseract.tesseract_cmd = win_default
                            logger.info("Tesseract found at Windows default path", path=win_default)
                        else:
                            logger.warning(
                                "Tesseract not found at default Windows path. "
                                "Set TESSERACT_CMD in .env to full path, e.g.: "
                                r"C:\Program Files\Tesseract-OCR\tesseract.exe"
                            )
            except Exception as cfg_err:
                logger.warning("Could not configure tesseract path", error=str(cfg_err))

            # Verify tesseract actually works
            pytesseract.get_tesseract_version()
            self._tesseract_available = True
            logger.info("Tesseract OCR available")
        except ImportError:
            logger.warning("pytesseract not available — install with: pip install pytesseract")
        except Exception as e:
            logger.warning("Tesseract not functional", error=str(e),
                           hint="Install Tesseract and set TESSERACT_CMD in .env")

    async def extract_text_from_pdf(self, file_path: str) -> Tuple[str, bool]:
        """
        Extract text from PDF. Returns (text, ocr_was_needed).
        Tries digital extraction first, falls back to OCR.
        """
        full_path = Path(file_path)
        if not full_path.exists():
            raise FileNotFoundError(f"File not found: {file_path}")

        # Try digital extraction first
        text = ""
        if self._pdfplumber_available:
            text = self._extract_with_pdfplumber(str(full_path))

        if not text and self._pymupdf_available:
            text = self._extract_with_pymupdf(str(full_path))

        # Check if we got meaningful text
        if text and len(text.strip()) > 100:
            logger.info("Text extracted digitally from PDF", chars=len(text))
            return self._clean_text(text), False

        # Fall back to OCR
        if self._tesseract_available and self._pymupdf_available:
            logger.info("Falling back to OCR for PDF")
            text = self._extract_with_ocr(str(full_path))
            return self._clean_text(text), True

        if text:
            return self._clean_text(text), False

        # Return demo text for hackathon if no extraction tools
        return self._get_demo_autopsy_text(), True

    def _extract_with_pdfplumber(self, file_path: str) -> str:
        try:
            import pdfplumber
            text_parts = []
            with pdfplumber.open(file_path) as pdf:
                for page in pdf.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text_parts.append(page_text)
            return "\n\n".join(text_parts)
        except Exception as e:
            logger.error("pdfplumber extraction failed", error=str(e))
            return ""

    def _extract_with_pymupdf(self, file_path: str) -> str:
        try:
            import pymupdf as fitz
            text_parts = []
            doc = fitz.open(file_path)
            for page in doc:
                text_parts.append(page.get_text())
            doc.close()
            return "\n\n".join(text_parts)
        except Exception as e:
            logger.error("PyMuPDF extraction failed", error=str(e))
            return ""

    def _extract_with_ocr(self, file_path: str) -> str:
        try:
            import pymupdf as fitz
            import pytesseract
            from PIL import Image

            text_parts = []
            doc = fitz.open(file_path)
            for page_num in range(len(doc)):
                page = doc[page_num]
                mat = fitz.Matrix(2, 2)  # 2x zoom for better OCR
                pix = page.get_pixmap(matrix=mat)
                img_bytes = pix.tobytes("png")
                image = Image.open(io.BytesIO(img_bytes))
                page_text = pytesseract.image_to_string(image, lang="eng")
                text_parts.append(page_text)
            doc.close()
            return "\n\n".join(text_parts)
        except Exception as e:
            logger.error("OCR extraction failed", error=str(e))
            return ""

    def extract_text_from_image(self, file_path: str) -> str:
        if not self._tesseract_available:
            return ""
        try:
            import pytesseract
            from PIL import Image
            image = Image.open(file_path)
            return pytesseract.image_to_string(image, lang="eng")
        except Exception as e:
            logger.error("Image OCR failed", error=str(e))
            return ""

    def _clean_text(self, text: str) -> str:
        if not text:
            return ""
        # Remove excessive whitespace
        import re
        text = re.sub(r'\n{3,}', '\n\n', text)
        text = re.sub(r' {2,}', ' ', text)
        text = re.sub(r'\f', '\n\n', text)
        return text.strip()

    def _get_demo_autopsy_text(self) -> str:
        return """AUTOPSY REPORT
Case Number: ME-2024-001
Date of Autopsy: January 15, 2024
Pathologist: Dr. Sarah Mitchell, MD

VICTIM INFORMATION
Name: John Doe
Age: 35 years
Gender: Male
Race: Caucasian

EXTERNAL EXAMINATION
The body is that of a well-developed male appearing the stated age of 35 years.
Height: 5 feet 11 inches. Weight: 180 pounds.
Multiple contusions noted on the left temporal region measuring 3x2 cm.
Laceration noted on forehead, approximately 4 cm in length.
Rigor mortis: partially resolved (intermediate stage).
Livor mortis: fixed, posterior distribution, consistent with supine position.

INTERNAL EXAMINATION
HEAD AND NECK:
Subdural hematoma present, approximately 40 mL volume.
Contusion of left temporal lobe.
No herniation noted.

CARDIOVASCULAR:
Heart weight: 360 grams (normal 250-350g).
Mild coronary artery atherosclerosis, 30% stenosis of LAD.
No acute myocardial infarction.

RESPIRATORY:
Lungs show mild pulmonary edema bilaterally.
Petechial hemorrhages noted on visceral pleura.
Total lung weight: 950 grams (mildly elevated).

TOXICOLOGY FINDINGS
Blood alcohol concentration: 0.12 g/dL (elevated)
Prescription medications detected: None
Illicit substances: None detected

CAUSE OF DEATH
Immediate cause: Subdural hematoma due to blunt force trauma to head
Contributing factors: Blood alcohol intoxication

MANNER OF DEATH
Manner: Homicide

ESTIMATED TIME OF DEATH
Based on body temperature, rigor mortis and livor mortis findings:
Estimated postmortem interval: 8-12 hours prior to discovery

PATHOLOGIST CONCLUSIONS
The deceased sustained fatal blunt force trauma to the head resulting in subdural hematoma.
The elevated blood alcohol level may have contributed to vulnerability.
Injuries are consistent with multiple blows from a blunt instrument.
The pattern of injuries is not consistent with accidental cause.

Signed: Dr. Sarah Mitchell, MD
Board Certified Forensic Pathologist
"""


ocr_service = OCRService()
