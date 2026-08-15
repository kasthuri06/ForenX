"""
Forensic entity models for NLP extraction.
Used by the autopsy analysis pipeline.
"""

from dataclasses import dataclass, field
from typing import List, Optional
from enum import Enum


class MannerOfDeath(str, Enum):
    NATURAL = "natural"
    ACCIDENT = "accident"
    HOMICIDE = "homicide"
    SUICIDE = "suicide"
    UNDETERMINED = "undetermined"


class RigorMortisStage(str, Enum):
    NONE = "none"
    EARLY = "early"
    DEVELOPING = "developing"
    FULL = "full"
    PARTIALLY_RESOLVED = "partially_resolved"
    RESOLVED = "resolved"


class LivorMortisStage(str, Enum):
    NONE = "none"
    EARLY = "early"
    WELL_DEVELOPED = "well_developed"
    FIXED = "fixed"
    PRONOUNCED = "pronounced"


@dataclass
class VictimEntity:
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    race: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None


@dataclass
class InjuryEntity:
    location: str = ""
    injury_type: str = ""
    description: str = ""
    dimensions: Optional[str] = None
    significance: Optional[str] = None


@dataclass
class ToxicologyEntity:
    substance: str = ""
    concentration: Optional[str] = None
    unit: Optional[str] = None
    significance: Optional[str] = None
    is_lethal_level: bool = False


@dataclass
class PMIIndicators:
    body_temperature: Optional[float] = None
    ambient_temperature: Optional[float] = None
    rigor_stage: Optional[RigorMortisStage] = None
    livor_stage: Optional[LivorMortisStage] = None
    decomposition_stage: Optional[str] = None
    entomology_notes: Optional[str] = None


@dataclass
class AutopsyExtraction:
    """Complete extraction result from an autopsy report."""
    victim: VictimEntity = field(default_factory=VictimEntity)
    cause_of_death: Optional[str] = None
    manner_of_death: Optional[MannerOfDeath] = None
    mechanism_of_death: Optional[str] = None
    injuries: List[InjuryEntity] = field(default_factory=list)
    toxicology: List[ToxicologyEntity] = field(default_factory=list)
    pmi_indicators: PMIIndicators = field(default_factory=PMIIndicators)
    pathologist: Optional[str] = None
    autopsy_date: Optional[str] = None
    case_reference: Optional[str] = None
    raw_findings: List[str] = field(default_factory=list)
    recommendations: List[str] = field(default_factory=list)
    confidence_score: float = 0.0
