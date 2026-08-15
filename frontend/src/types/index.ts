// Auth Types
export type UserRole = 'administrator' | 'investigator' | 'forensic_officer' | 'forensic_expert' | 'readonly_reviewer';

export interface User {
  id: string;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  department?: string;
  badge_number?: string;
  is_active: boolean;
  profile_image?: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

// Case Types
export type CaseStatus = 'draft' | 'pending' | 'under_review' | 'approved' | 'active' | 'rejected' | 'closed' | 'archived';
export type CasePriority = 'low' | 'medium' | 'high' | 'critical';

export interface VictimInfo {
  full_name?: string;
  age?: number;
  gender?: string;
  nationality?: string;
  id_number?: string;
  physical_description?: string;
  known_conditions?: string;
}

export interface IncidentLocation {
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  coordinates?: { lat: number; lng: number };
  scene_description?: string;
}

export interface Case {
  id: string;
  case_number: string;
  title: string;
  description: string;
  status: CaseStatus;
  priority: CasePriority;
  victim_info?: VictimInfo;
  incident_location?: IncidentLocation;
  incident_date?: string;
  assigned_investigator_id?: string;
  assigned_investigator_name?: string;
  created_by: string;
  created_by_name?: string;
  tags: string[];
  risk_score?: number;
  ai_analysis_count: number;
  evidence_count: number;
  // Approval workflow
  approved_by?: string;
  approved_by_name?: string;
  approved_at?: string;
  rejected_by?: string;
  rejected_by_name?: string;
  rejected_at?: string;
  rejection_reason?: string;
  submitted_at?: string;
  created_at: string;
  updated_at: string;
}

export interface CaseListResponse {
  cases: Case[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// Evidence Types
export type EvidenceType = 'pdf' | 'image' | 'text' | 'csv' | 'cctv' | 'gps_log' | 'call_log' | 'mobile_metadata' | 'location_history' | 'other';
export type EvidenceStatus = 'pending' | 'processing' | 'analyzed' | 'failed';

export interface Evidence {
  id: string;
  case_id: string;
  title: string;
  description?: string;
  evidence_type: EvidenceType;
  file_name: string;
  file_size: number;
  mime_type: string;
  status: EvidenceStatus;
  uploaded_by: string;
  uploader_name?: string;
  tags: string[];
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// Autopsy Types
export interface PMIEstimate {
  min_hours: number;
  max_hours: number;
  most_likely_hours: number;
  confidence: number;
  method: string;
  explanation: string;
}

export interface InjuryPattern {
  location: string;
  type: string;
  description: string;
  significance?: string;
}

export interface OrganObservation {
  organ: string;
  finding: string;
  abnormal: boolean;
}

export interface ToxicologyFinding {
  substance: string;
  concentration?: string;
  significance?: string;
}

export interface AutopsyAnalysis {
  victim_name?: string;
  victim_age?: string;
  victim_gender?: string;
  autopsy_date?: string;
  pathologist?: string;
  case_reference?: string;
  cause_of_death?: string;
  manner_of_death?: string;
  mechanism_of_death?: string;
  injury_patterns: InjuryPattern[];
  organ_observations: OrganObservation[];
  toxicology_findings: ToxicologyFinding[];
  pmi_estimate?: PMIEstimate;
  medical_findings: string[];
  recommendations: string[];
  summary?: string;
  confidence_score: number;
  extracted_entities: Record<string, string[]>;
  reasoning: Record<string, string>;
}

export interface AutopsyReport {
  id: string;
  case_id: string;
  file_name: string;
  ocr_applied: boolean;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  analysis?: AutopsyAnalysis;
  processing_time_seconds?: number;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
}

// Risk Types
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface RiskFactor {
  factor: string;
  contribution: number;
  explanation: string;
  evidence_refs: string[];
}

export interface RiskScore {
  id: string;
  case_id: string;
  overall_score: number;
  risk_level: RiskLevel;
  factors: RiskFactor[];
  summary: string;
  recommendations: string[];
  confidence: number;
  created_at: string;
}

// Anomaly Types
export type AnomalyType = 'conflicting_timestamp' | 'impossible_movement' | 'medical_inconsistency' | 'duplicate_evidence' | 'suspicious_pattern' | 'data_integrity';
export type AnomalySeverity = 'low' | 'medium' | 'high' | 'critical';

export interface Anomaly {
  id: string;
  case_id: string;
  anomaly_type: AnomalyType;
  severity: AnomalySeverity;
  title: string;
  description: string;
  explanation: string;
  affected_evidence_ids: string[];
  detected_by: string;
  is_resolved: boolean;
  resolution_notes?: string;
  created_at: string;
}

// Timeline Types
export type TimelineEventType = 'autopsy_finding' | 'digital_evidence' | 'witness_statement' | 'cctv_footage' | 'gps_data' | 'call_log' | 'anomaly' | 'investigation_action' | 'ai_inference';

export interface TimelineEvent {
  id: string;
  case_id: string;
  event_type: TimelineEventType;
  title: string;
  description: string;
  event_time: string;
  source: string;
  evidence_ids: string[];
  location?: string;
  is_anomaly: boolean;
  confidence: number;
  metadata: Record<string, unknown>;
  created_by: string;
  created_at: string;
}

// Chat Types
export interface ChatSource {
  document_name: string;
  document_type: string;
  evidence_id?: string;
  relevant_excerpt: string;
  relevance_score: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  sources?: ChatSource[];
  confidence?: number;
  timestamp: string;
}

export interface ChatResponse {
  session_id: string;
  message: string;
  response: string;
  sources: ChatSource[];
  confidence: number;
  timestamp: string;
}

// Dashboard Stats
export interface DashboardStats {
  total_cases: number;
  pending_cases: number;
  under_review_cases: number;
  active_cases: number;
  closed_cases: number;
  rejected_cases: number;
  high_risk_cases: number;
  total_evidence: number;
  unresolved_anomalies: number;
  pending_approval_count: number;
  monthly_cases: { year: number; month: number; count: number }[];
  priority_distribution: Record<string, number>;
  recent_cases: Case[];
  pending_review_cases: Case[];
}

// Time of Death
export interface TimeOfDeathRequest {
  case_id: string;
  body_temperature_celsius?: number;
  ambient_temperature_celsius?: number;
  humidity_percent?: number;
  livor_mortis_stage?: string;
  rigor_mortis_stage?: string;
  environment_type?: string;
  body_weight_kg?: number;
  clothing_description?: string;
  additional_notes?: string;
}

export interface TimeOfDeathResponse {
  pmi_min_hours: number;
  pmi_max_hours: number;
  pmi_most_likely_hours: number;
  confidence: number;
  risk_level: string;
  medical_explanation: string;
  contributing_factors: {
    factor: string;
    value: string;
    pmi_estimate: string;
    contribution: number;
    explanation: string;
  }[];
  timeline: { stage: string; estimated_offset_hours: string; description: string }[];
  disclaimer: string;
}

// API Error
export interface APIError {
  error: string;
  detail: string;
  path?: string;
}

// Note Types
export interface Note {
  id: string;
  case_id: string;
  title?: string;
  content: string;
  created_by: string;
  created_by_name?: string;
  created_at: string;
  updated_at: string;
}

// Report
export interface Report {
  id: string;
  case_id: string;
  title: string;
  file_name: string;
  file_path: string;
  file_size?: number;
  status: string;
  generated_by: string;
  metadata: Record<string, unknown>;
  created_at: string;
}
