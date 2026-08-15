# ForensicAI — System Architecture

## Overview

ForensicAI is a monolithic full-stack web application with a clear separation of concerns between the AI pipeline, backend API, and frontend UI.

```
┌─────────────────────────────────────────────────────────────────┐
│                         BROWSER                                  │
│                    Next.js 14 Frontend                           │
│         React + TypeScript + Tailwind + Framer Motion           │
└──────────────────────┬──────────────────────────────────────────┘
                       │ HTTP/REST (Axios)
                       │ JWT Bearer Token
┌──────────────────────▼──────────────────────────────────────────┐
│                    FastAPI Backend                               │
│                                                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │    Auth     │  │    Cases    │  │  Evidence   │            │
│  │  /auth/*    │  │  /cases/*  │  │ /evidence/* │            │
│  └─────────────┘  └─────────────┘  └─────────────┘            │
│                                                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │   Autopsy   │  │  Timeline   │  │  Anomalies  │            │
│  │ /autopsy/* │  │ /timeline/* │  │ /anomalies/*│            │
│  └─────────────┘  └─────────────┘  └─────────────┘            │
│                                                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │    Risk     │  │    Chat     │  │   Reports   │            │
│  │  /risk/*   │  │   /chat/*  │  │  /reports/* │            │
│  └─────────────┘  └─────────────┘  └─────────────┘            │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    AI Services Layer                      │  │
│  │                                                           │  │
│  │  OCRService → AutopsyAnalyzer → RiskScorer               │  │
│  │  TODEstimator → AnomalyDetector → DigitalCorrelator      │  │
│  │  InvestigationAssistant → AIProvider (Gemini/OpenAI)     │  │
│  └──────────────────────────────────────────────────────────┘  │
└──────────────────────┬──────────────────────────────────────────┘
                       │ Motor (async)
┌──────────────────────▼──────────────────────────────────────────┐
│                       MongoDB                                    │
│                                                                  │
│  users  cases  evidence  autopsy_reports  timeline_events       │
│  anomalies  risk_scores  ai_analysis  chat_history  reports     │
│  audit_logs  counters                                           │
└─────────────────────────────────────────────────────────────────┘
```

## Component Descriptions

### Frontend (Next.js 14 App Router)

```
src/
├── app/
│   ├── (auth)/              # Public auth pages (no layout)
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   └── (dashboard)/         # Protected pages with sidebar layout
│       ├── dashboard/        # Overview + stats + charts
│       ├── cases/            # Case CRUD + detail view
│       ├── evidence/         # Evidence upload + gallery
│       ├── autopsy/          # AI analysis + TOD estimation
│       ├── timeline/         # Interactive timeline + correlation
│       ├── anomalies/        # Anomaly detection + resolution
│       ├── risk/             # Risk scoring dashboard
│       ├── assistant/        # RAG-based chat
│       ├── reports/          # PDF report generation
│       └── admin/            # User + audit management
├── components/
│   ├── ui/                  # Atomic shadcn/ui components
│   ├── layout/              # Sidebar, Topbar, DashboardLayout
│   ├── cases/               # Case dialogs
│   ├── evidence/            # Upload dialogs
│   ├── autopsy/             # Analysis UI + TOD form
│   ├── timeline/            # Event dialogs + correlation
│   └── charts/              # Recharts components
├── hooks/                   # TanStack Query mutations/queries
├── lib/                     # API client + utilities
├── store/                   # Zustand auth store
└── types/                   # TypeScript interfaces
```

### Backend (FastAPI)

```
app/
├── api/v1/endpoints/        # Route handlers (thin layer)
│   ├── auth.py
│   ├── cases.py
│   ├── evidence.py
│   ├── autopsy.py
│   ├── timeline.py
│   ├── anomalies.py
│   ├── risk.py
│   ├── chat.py
│   ├── reports.py
│   └── admin.py
├── services/                # Business logic
│   ├── auth_service.py
│   ├── case_service.py
│   ├── evidence_service.py
│   ├── report_generator.py
│   └── ai/                  # AI pipeline services
│       ├── ai_provider.py       # Gemini/OpenAI abstraction
│       ├── ocr_service.py       # PDF + image OCR
│       ├── autopsy_analyzer.py  # Report analysis
│       ├── tod_estimator.py     # PMI calculation
│       ├── risk_scorer.py       # Multi-factor risk
│       ├── anomaly_detector.py  # Inconsistency detection
│       ├── digital_correlator.py # Evidence timeline fusion
│       └── investigation_assistant.py  # RAG chat
├── models/                  # MongoDB document schemas
├── schemas/                 # Pydantic request/response models
├── core/                    # Config, security, dependencies
├── db/                      # Database connection + indexes
└── middleware/              # Request logging
```

## Data Flow: Autopsy Analysis

```
1. Investigator uploads PDF/text via POST /autopsy/case/{id}/upload
2. Backend saves file to uploads/autopsy/
3. Background task starts async analysis:
   a. OCRService.extract_text_from_pdf()
      - Try pdfplumber (digital text)
      - Fallback to PyMuPDF + Tesseract (OCR)
   b. AutopsyAnalyzer.analyze(text)
      - Send to Gemini/OpenAI with structured prompt
      - Parse JSON response
      - Fallback to rule-based extraction
   c. Store results in autopsy_reports collection
   d. Increment case.ai_analysis_count
4. Frontend polls GET /autopsy/{id} every 3s
5. When status == "completed", display split-screen analysis
```

## Data Flow: AI Chat (RAG)

```
1. User sends message via POST /chat/case/{id}
2. InvestigationAssistant._build_context(case_id):
   - Fetch case info, victim info
   - Fetch completed autopsy analysis
   - Fetch timeline events (last 20)
   - Fetch anomalies
   - Fetch risk score
   - Fetch evidence list
3. Build prompt with context + conversation history
4. Send to AI provider (Gemini/OpenAI)
5. Parse response: extract response text + sources + confidence
6. Save to chat_history collection (session-based)
7. Return to frontend with citations
```

## Security Model

```
JWT Flow:
  Login → Access Token (30min) + Refresh Token (7 days)
  Request → Bearer token → Verify → Get user from DB
  Expired → Use refresh token → New token pair

Role Hierarchy:
  administrator > forensic_expert > investigator > readonly_reviewer

  administrator    — Full access to all endpoints + admin panel
  forensic_expert  — All investigative features + AI analysis
  investigator     — Case/evidence management + analysis
  readonly_reviewer — Read-only on all endpoints
```

## MongoDB Collections & Relationships

```
users
  └── _id ─────────────────┐
                           │
cases                      │
  └── _id ──────────────┐  │
  └── assigned_investigator_id → users._id
  └── created_by → users._id

evidence
  └── case_id → cases._id
  └── uploaded_by → users._id

autopsy_reports
  └── case_id → cases._id
  └── evidence_id → evidence._id (optional)

timeline_events
  └── case_id → cases._id
  └── evidence_ids → [evidence._id]

anomalies
  └── case_id → cases._id
  └── affected_evidence_ids → [evidence._id]

risk_scores
  └── case_id → cases._id (1:1)

ai_analysis
  └── case_id → cases._id

chat_history
  └── case_id → cases._id
  └── user_id → users._id

reports
  └── case_id → cases._id

audit_logs
  └── user_id → users._id
```
