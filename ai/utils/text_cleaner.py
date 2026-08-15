"""
Text cleaning utilities for ForensicAI.
Normalizes extracted text from PDFs and OCR for AI processing.
"""

import re
from typing import Optional


def clean_forensic_text(text: str) -> str:
    """Clean and normalize text extracted from forensic documents."""
    if not text:
        return ""

    # Normalize line endings
    text = text.replace('\r\n', '\n').replace('\r', '\n')

    # Remove form feeds (page breaks)
    text = text.replace('\f', '\n\n')

    # Remove null bytes
    text = text.replace('\x00', '')

    # Collapse multiple blank lines to double newline
    text = re.sub(r'\n{3,}', '\n\n', text)

    # Collapse multiple spaces
    text = re.sub(r'[ \t]{2,}', ' ', text)

    # Fix hyphenated line breaks (PDF artifacts)
    text = re.sub(r'(\w)-\n(\w)', r'\1\2', text)

    # Remove leading/trailing whitespace per line
    lines = [line.strip() for line in text.split('\n')]
    text = '\n'.join(lines)

    return text.strip()


def extract_sections(text: str) -> dict:
    """
    Extract key sections from an autopsy report.
    Returns a dictionary of section_name -> content.
    """
    sections = {}

    section_patterns = {
        "external_examination": r'EXTERNAL EXAMINATION(.*?)(?=INTERNAL EXAMINATION|CARDIOVASCULAR|HEAD|$)',
        "internal_examination": r'INTERNAL EXAMINATION(.*?)(?=TOXICOLOGY|CAUSE OF DEATH|$)',
        "cardiovascular": r'CARDIOVASCULAR(.*?)(?=RESPIRATORY|HEAD|TOXICOLOGY|$)',
        "toxicology": r'TOXICOLOG(?:Y|ICAL) FINDINGS?(.*?)(?=CAUSE OF DEATH|MANNER|$)',
        "cause_of_death": r'CAUSE OF DEATH(.*?)(?=MANNER OF DEATH|$)',
        "manner_of_death": r'MANNER OF DEATH(.*?)(?=OPINION|CONCLUSIONS?|SIGNED|$)',
    }

    text_upper = text.upper()
    for section, pattern in section_patterns.items():
        match = re.search(pattern, text_upper, re.DOTALL | re.IGNORECASE)
        if match:
            # Extract from original (non-uppercase) text for same positions
            start, end = match.span(1)
            sections[section] = text[start:end].strip()

    return sections


def extract_medical_entities(text: str) -> dict:
    """
    Extract medical entities using pattern matching.
    Fallback for when AI/NLP libraries are unavailable.
    """
    entities = {
        "ages": [],
        "measurements": [],
        "substances": [],
        "body_parts": [],
        "conditions": [],
    }

    # Ages
    age_matches = re.findall(r'\b(\d{1,3})\s*(?:years?|yr)\s*(?:old|of age)?\b', text, re.IGNORECASE)
    entities["ages"] = [int(a) for a in age_matches if 0 < int(a) < 150]

    # Measurements (weight, height, volumes)
    meas_matches = re.findall(r'\b\d+(?:\.\d+)?\s*(?:kg|lbs?|grams?|g|mL|cm|mm|inches?)\b', text, re.IGNORECASE)
    entities["measurements"] = meas_matches[:10]

    # Common toxic substances
    substances = ["alcohol", "ethanol", "cocaine", "heroin", "methamphetamine",
                  "fentanyl", "opioid", "benzodiazepine", "barbiturate", "acetaminophen"]
    for s in substances:
        if re.search(r'\b' + s + r'\b', text, re.IGNORECASE):
            entities["substances"].append(s)

    # Body parts commonly mentioned in autopsies
    body_parts = ["head", "brain", "neck", "chest", "thorax", "abdomen",
                  "liver", "heart", "lungs?", "kidney", "stomach"]
    for bp in body_parts:
        if re.search(r'\b' + bp + r'\b', text, re.IGNORECASE):
            entities["body_parts"].append(bp.rstrip('?'))

    return entities


def truncate_for_ai(text: str, max_chars: int = 8000) -> str:
    """Truncate text to fit within AI token limits while preserving key sections."""
    if len(text) <= max_chars:
        return text

    # Try to keep the most informative parts
    # First 3000 chars (usually header, victim info, external examination)
    # Last 3000 chars (usually conclusions, cause of death, recommendations)
    # Middle section abbreviated
    first_part = text[:3000]
    last_part = text[-3000:]
    middle_note = f"\n\n[... {len(text) - 6000} characters omitted for length ...]\n\n"

    return first_part + middle_note + last_part
