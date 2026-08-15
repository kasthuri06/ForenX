# ForensicAI — AI-Powered Forensic Triage & Postmortem Intelligence System

## 🚀 Overview

ForensicAI is a comprehensive AI-powered investigation assistance platform designed for forensic investigators to analyze autopsy reports, correlate digital evidence, estimate time of death, detect anomalies, and generate investigation timelines. This full-stack application combines cutting-edge AI technology with forensic science best practices.

**⚠️ IMPORTANT DISCLAIMER**: ForensicAI is an investigation SUPPORT tool only. All AI-generated findings must be verified by licensed forensic pathologists before any official determination. This system does NOT replace human forensic experts.

## 🌟 Key Features

### 1. Authentication & Authorization
- JWT-based authentication
- Role-based access control (Administrator, Investigator, Forensic Expert, Read-only Reviewer)
- Secure password hashing
- Refresh token mechanism
- Comprehensive audit logging

### 2. Case Management
- Full CRUD operations for forensic cases
- Priority levels (Low, Medium, High, Critical)
- Status tracking (Open, Active, Pending Review, Closed, Archived)
- Victim information management
- Incident location tracking
- Case assignment to investigators
- Searchable and filterable case lists

### 3. Evidence Management
- Multi-format file upload (PDF, Images, CSV, Text)
- Evidence categorization (CCTV, GPS Logs, Call Logs, Mobile Metadata, etc.)
- File size validation
- Chain of custody tracking
- Evidence tagging and search
- Preview and download capabilities

### 4. AI Autopsy Report Analysis
- **OCR** from scanned PDFs using PyMuPDF + Tesseract
- **Digital text extraction** using pdfplumber
- **AI-powered entity extraction**:
  - Victim demographics
  - Cause of death
  - Manner of death (Homicide, Suicide, Accident, Natural, Undetermined)
  - Injury patterns with locations
  - Organ observations
  - Toxicology findings
  - PMI (Postmortem Interval) estimates
- **Confidence scoring** for all AI outputs
- **Reasoning explanations** for transparency
- Split-screen UI showing original report vs. AI analysis

### 5. Time of Death Estimation
- **Multi-indicator PMI calculation**:
  - Body temperature (Henssge nomogram)
  - Ambient temperature
  - Rigor mortis stage
  - Livor mortis stage
  - Environmental conditions
  - Body weight corrections
- Confidence intervals (min, max, most likely)
- Medical explanations for all estimates
- Forensic timeline generation
- Full methodology transparency

### 6. Digital Evidence Correlation
- **Multi-source timeline unification**:
  - CCTV timestamps
  - GPS logs
  - Call logs
  - Mobile metadata
  - Location history
- **Anomaly detection**:
  - Missing time intervals
  - Impossible movements
  - Suspicious travel speeds
- Evidence relationship mapping
- AI-enhanced pattern detection

### 7. Anomaly Detection
- **Automated inconsistency detection**:
  - Conflicting timestamps
  - Impossible movements
  - Medical inconsistencies
  - Duplicate evidence
  - Data integrity issues
- Severity classification (Low, Medium, High, Critical)
- Detailed explanations for every anomaly
- Resolution tracking and notes

### 8. Risk Scoring
- **Multi-factor risk assessment**:
  - Case priority
  - Manner of death
  - Toxicology findings
  - Anomaly count
  - Evidence complexity
- Score normalization (0-100)
- Risk level categorization (Low, Medium, High, Critical)
- Actionable recommendations
- Transparent factor contributions

### 9. Interactive Timeline
- Unified chronological view
- Event type filtering
- Zoom and pan controls
- Evidence markers
- Autopsy findings integration
- Anomaly indicators
- Confidence visualization

### 10. AI Investigation Assistant
- **RAG-based chat** using case evidence only
- Source citation for every claim
- Confidence scoring
- Session-based conversations
- **No hallucination**: Explicitly states when information is not available
- Context-aware responses

### 11. Professional Report Generation
- **PDF export** with ReportLab
- Comprehensive sections:
  - Case summary
  - Victim information
  - Evidence inventory
  - Autopsy findings
  - Timeline visualization
  - Risk assessment
  - Anomalies
  - Recommendations
- Professional formatting
- Disclaimer inclusion

### 12. Admin Panel
- User management
- Role assignment
- Account activation/deactivation
- Audit log access
- System statistics
- AI configuration

## 🏗️ Architecture

### Tech Stack

**Frontend**
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui + Radix UI
- **Animation**: Framer Motion
- **Forms**: React Hook Form + Zod validation
- **State Management**: Zustand
- **Data Fetching**: TanStack Query
- **Charts**: Recharts
- **HTTP Client**: Axios

**Backend**
- **Framework**: FastAPI
- **Language**: Python 3.11+
- **Validation**: Pydantic
- **Database**: MongoDB (Motor async driver)
- **Authentication**: JWT (python-jose)
- **Password Hashing**: Passlib + bcrypt

**AI & NLP**
- **AI Providers**: Google Gemini / OpenAI (abstracted)
- **PDF Processing**: PyMuPDF, pdfplumber
- **OCR**: Tesseract + pytesseract
- **NLP**: spaCy, Transformers, Sentence Transformers
- **Orchestration**: LangChain (optional)

**Storage**
- **Files**: Local filesystem (uploads/)
- **Database**: MongoDB

## 📦 Installation

### Prerequisites

- **Python** 3.11+
- **Node.js** 18+ and npm/yarn
- **MongoDB** 6.0+ (local or MongoDB Atlas)
- **Tesseract OCR** (for scanned PDFs)

### Backend Setup

1. **Navigate to backend directory**:
```bash
cd backend
```

2. **Create virtual environment**:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. **Install dependencies**:
```bash
pip install -r requirements.txt
```

4. **Install spaCy model** (for NLP):
```bash
python -m spacy download en_core_web_sm
```

5. **Install Tesseract OCR**:

**Ubuntu/Debian**:
```bash
sudo apt-get install tesseract-ocr
```

**macOS**:
```bash
brew install tesseract
```

**Windows**:
Download installer from https://github.com/UB-Mannheim/tesseract/wiki

6. **Configure environment**:
```bash
cp .env.example .env
# Edit .env and set:
# - MongoDB connection string
# - Gemini/OpenAI API keys (optional, for AI features)
# - Tesseract path (Windows only)
```

7. **Start MongoDB** (if running locally):
```bash
mongod --dbpath /path/to/data
```

8. **Run backend**:
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend will be available at http://localhost:8000
API documentation: http://localhost:8000/api/docs

### Frontend Setup

1. **Navigate to frontend directory**:
```bash
cd frontend
```

2. **Install dependencies**:
```bash
npm install
# or
yarn install
```

3. **Configure environment**:
```bash
# Create .env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1" > .env.local
```

4. **Run development server**:
```bash
npm run dev
# or
yarn dev
```

Frontend will be available at http://localhost:3000

### Default Credentials

On first startup, a default admin account is automatically created:

- **Username**: `admin`
- **Password**: `Admin@12345`

**⚠️ Change this password immediately in production!**

## 🗂️ Project Structure

```
forensic-ai/
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/     # API route handlers
│   │   ├── core/                 # Config, security, dependencies
│   │   ├── models/               # MongoDB document models
│   │   ├── schemas/              # Pydantic validation schemas
│   │   ├── services/             # Business logic
│   │   │   └── ai/               # AI services
│   │   │       ├── ai_provider.py         # Gemini/OpenAI abstraction
│   │   │       ├── autopsy_analyzer.py    # Autopsy AI analysis
│   │   │       ├── ocr_service.py         # PDF OCR
│   │   │       ├── tod_estimator.py       # Time of death estimation
│   │   │       ├── risk_scorer.py         # Risk scoring
│   │   │       ├── anomaly_detector.py    # Anomaly detection
│   │   │       ├── digital_correlator.py  # Digital evidence correlation
│   │   │       └── investigation_assistant.py  # RAG chat assistant
│   │   ├── db/                   # Database connection
│   │   └── main.py               # FastAPI app
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── app/                  # Next.js App Router pages
│   │   │   ├── (auth)/           # Authentication pages
│   │   │   └── (dashboard)/      # Protected dashboard pages
│   │   ├── components/           # React components
│   │   │   ├── ui/               # shadcn/ui primitives
│   │   │   ├── layout/           # Layout components
│   │   │   ├── cases/            # Case-specific components
│   │   │   ├── autopsy/          # Autopsy components
│   │   │   └── charts/           # Data visualization
│   │   ├── lib/                  # Utilities
│   │   │   ├── api.ts            # API client
│   │   │   └── utils.ts          # Helper functions
│   │   ├── store/                # Zustand stores
│   │   ├── types/                # TypeScript types
│   │   └── hooks/                # Custom React hooks
│   ├── package.json
│   └── tailwind.config.js
├── uploads/                      # File storage (auto-created)
│   ├── evidence/
│   ├── autopsy/
│   └── reports/
└── README.md
```

## 🗄️ Database Schema

### MongoDB Collections

**users**
- Authentication and user profiles
- Roles and permissions
- Department and badge information

**cases**
- Case metadata
- Victim information
- Incident details
- Status and priority

**evidence**
- File metadata
- Evidence type
- Chain of custody
- Tags and categorization

**autopsy_reports**
- Original text/files
- OCR results
- AI analysis results
- Processing metadata

**timeline_events**
- Chronological events
- Event types
- Evidence references
- Confidence scores

**anomalies**
- Detected inconsistencies
- Severity levels
- Resolution tracking

**risk_scores**
- Overall risk scores
- Contributing factors
- Recommendations

**ai_analysis**
- AI processing results
- Time of death estimates
- Digital correlations

**chat_history**
- Investigation assistant conversations
- Session tracking
- Source citations

**reports**
- Generated PDF reports
- Metadata

**audit_logs**
- User actions
- System events
- Timestamps

## 🧪 AI Pipeline

### Autopsy Analysis Flow

```
1. Upload PDF/Text
2. Text Extraction (pdfplumber or PyMuPDF)
3. OCR if needed (Tesseract)
4. Text Cleaning
5. AI Analysis (Gemini/OpenAI)
   - Entity extraction
   - Cause of death determination
   - Manner of death classification
   - PMI estimation
   - Injury pattern analysis
   - Toxicology parsing
6. Confidence Calculation
7. Structured JSON Generation
8. MongoDB Storage
9. Frontend Visualization
```

### Time of Death Estimation Methodology

**Henssge Nomogram** (Body Cooling):
- Uses body and ambient temperature
- Corrects for body weight
- Adjusts for environmental conditions
- Calculates cooling rate

**Rigor Mortis Stages**:
- None: 0-3 hours
- Developing: 2-8 hours
- Full: 6-12 hours
- Resolved: 24-48 hours

**Livor Mortis Stages**:
- Early blanchable: 1-4 hours
- Well developed: 4-8 hours
- Fixed: 8-48 hours

**Multi-indicator Fusion**:
- Weighted average of all indicators
- Confidence based on indicator count
- Range calculation (min, max, most likely)

## 🔐 Security Features

- **JWT Authentication** with access and refresh tokens
- **Password Hashing** using bcrypt
- **Role-Based Access Control** (RBAC)
- **Input Validation** using Pydantic
- **File Validation** (type, size limits)
- **SQL/NoSQL Injection Prevention**
- **CORS Configuration**
- **Audit Logging** for all sensitive operations
- **Session Management**

## 🚀 API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/logout` - Logout
- `POST /api/v1/auth/refresh` - Refresh tokens
- `GET /api/v1/auth/me` - Get current user

### Cases
- `GET /api/v1/cases` - List cases (paginated, filterable)
- `POST /api/v1/cases` - Create case
- `GET /api/v1/cases/{id}` - Get case details
- `PUT /api/v1/cases/{id}` - Update case
- `DELETE /api/v1/cases/{id}` - Delete case
- `GET /api/v1/cases/dashboard/stats` - Dashboard statistics

### Evidence
- `POST /api/v1/evidence/case/{case_id}` - Upload evidence
- `GET /api/v1/evidence/case/{case_id}` - List evidence
- `GET /api/v1/evidence/{id}` - Get evidence details
- `GET /api/v1/evidence/{id}/download` - Download evidence
- `DELETE /api/v1/evidence/{id}` - Delete evidence

### Autopsy Analysis
- `POST /api/v1/autopsy/case/{case_id}/upload` - Upload autopsy report
- `GET /api/v1/autopsy/case/{case_id}` - List autopsy reports
- `GET /api/v1/autopsy/{id}` - Get autopsy analysis
- `POST /api/v1/autopsy/time-of-death` - Estimate PMI

### Timeline
- `POST /api/v1/timeline/case/{case_id}/events` - Create event
- `GET /api/v1/timeline/case/{case_id}/events` - List events
- `POST /api/v1/timeline/case/{case_id}/correlate` - Correlate digital evidence

### Anomalies
- `POST /api/v1/anomalies/case/{case_id}/detect` - Detect anomalies
- `GET /api/v1/anomalies/case/{case_id}` - List anomalies
- `PUT /api/v1/anomalies/{id}/resolve` - Resolve anomaly

### Risk Scoring
- `POST /api/v1/risk/case/{case_id}/calculate` - Calculate risk score
- `GET /api/v1/risk/case/{case_id}` - Get risk score

### AI Assistant
- `POST /api/v1/chat/case/{case_id}` - Send message
- `GET /api/v1/chat/case/{case_id}/history` - Get chat history

### Reports
- `POST /api/v1/reports/case/{case_id}/generate` - Generate report
- `GET /api/v1/reports/case/{case_id}` - List reports
- `GET /api/v1/reports/{id}/download` - Download report

### Admin
- `GET /api/v1/admin/users` - List users
- `PUT /api/v1/admin/users/{id}` - Update user
- `GET /api/v1/admin/audit-logs` - View audit logs
- `GET /api/v1/admin/stats` - System statistics

## 🎯 Use Cases

1. **Homicide Investigation**: Upload autopsy report, correlate CCTV/GPS evidence, detect timeline anomalies
2. **Suspicious Death**: Estimate PMI, analyze toxicology, calculate risk score
3. **Cold Case Review**: Use AI assistant to query historical evidence, identify missed patterns
4. **Multi-jurisdictional Cases**: Centralized evidence management, comprehensive timeline
5. **Training**: Forensic expert training with AI-assisted analysis

## ⚠️ Limitations & Disclaimers

1. **AI is NOT a replacement for forensic experts**
2. **PMI estimates have inherent variability** - environmental factors matter
3. **OCR accuracy depends on scan quality**
4. **AI may miss context** that human experts would catch
5. **All findings require expert verification**
6. **Not admissible in court without expert review**
7. **Privacy and data security** must be ensured per local regulations

## 📈 Future Enhancements

- [ ] Multi-language support
- [ ] Advanced DNA analysis integration
- [ ] Ballistics database integration
- [ ] Facial recognition for suspect identification
- [ ] Voice analysis for audio evidence
- [ ] Blockchain for chain of custody
- [ ] Mobile app for field investigators
- [ ] Real-time collaboration features
- [ ] Advanced ML models (fine-tuned for forensics)
- [ ] Integration with CODIS, AFIS, NIBIN databases

## 🤝 Contributing

This is a hackathon project. For production use, please ensure:
- Comprehensive testing
- Security audits
- Expert forensic pathologist review
- Compliance with legal requirements
- Data privacy safeguards

## 📄 License

This project is for educational and demonstration purposes.

## 👥 Team

Built for the International AI Hackathon 2024.

## 📞 Support

For technical issues or questions:
- Check API documentation at `/api/docs`
- Review logs in `backend/logs/`
- Consult MongoDB collections for data inspection

---

**Remember**: ForensicAI is a tool to ASSIST, not REPLACE, forensic experts. Always verify AI outputs with licensed professionals.
