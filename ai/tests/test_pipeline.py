"""Tests for AI pipeline components."""

import pytest
from ai.utils.text_cleaner import clean_forensic_text, extract_sections, extract_medical_entities, truncate_for_ai


class TestTextCleaner:
    def test_clean_basic_text(self):
        dirty = "Hello  World\r\n\r\nTest   Text"
        clean = clean_forensic_text(dirty)
        assert "  " not in clean
        assert "\r" not in clean

    def test_clean_empty(self):
        assert clean_forensic_text("") == ""

    def test_clean_form_feeds(self):
        text = "Page 1\fPage 2"
        result = clean_forensic_text(text)
        assert "\f" not in result
        assert "Page 1" in result
        assert "Page 2" in result

    def test_hyphen_line_breaks(self):
        text = "hemo-\nglobin"
        result = clean_forensic_text(text)
        assert "hemoglobin" in result

    def test_extract_medical_entities_substances(self):
        text = "Toxicology positive for alcohol (0.12 g/dL) and cocaine metabolites."
        entities = extract_medical_entities(text)
        assert "alcohol" in entities["substances"]
        assert "cocaine" in entities["substances"]

    def test_extract_medical_entities_measurements(self):
        text = "Heart weight: 360 grams. Height: 180 cm. Weight: 82 kg."
        entities = extract_medical_entities(text)
        assert len(entities["measurements"]) > 0

    def test_truncate_long_text(self):
        long_text = "A" * 10000
        result = truncate_for_ai(long_text, max_chars=8000)
        assert len(result) < 10000
        assert "omitted" in result

    def test_truncate_short_text(self):
        short = "Short text"
        result = truncate_for_ai(short)
        assert result == short

    def test_extract_sections(self):
        text = """
EXTERNAL EXAMINATION
The body is that of a male.

INTERNAL EXAMINATION
Heart weight 360 grams.

TOXICOLOGY FINDINGS
Alcohol detected.

CAUSE OF DEATH
Blunt force trauma to head.

MANNER OF DEATH
Homicide
"""
        sections = extract_sections(text)
        assert "cause_of_death" in sections
        assert "manner_of_death" in sections
