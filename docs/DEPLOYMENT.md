# ForensicAI — Deployment Guide

## Local Development (Recommended for Hackathon)

### Prerequisites
- Python 3.11+
- Node.js 18+
- MongoDB 6.0+ running on localhost:27017
- Tesseract OCR installed

### Quick Start

**Windows:**
```bat
start.bat
```

**Linux/Mac:**
```bash
chmod +x start.sh
./start.sh
```

**Manual Setup:**

```bash
# Terminal 1 — Backend
cd backend
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
uvicorn app.main:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev

# Terminal 3 — MongoDB (if not running as service)
mongod --dbpath /data/db
```

### Seed Demo Data
```bash
cd backend
source venv/bin/activate
python ../database/seeds/seed_data.py
```

---

## Environment Variables

### Backend (.env)
```
SECRET_KEY=your-secret-key-min-32-chars
MONGODB_URL=mongodb://localhost:27017
DATABASE_NAME=forensic_ai_db
AI_PROVIDER=gemini
GEMINI_API_KEY=your-gemini-api-key
OPENAI_API_KEY=your-openai-api-key
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7
UPLOAD_DIR=uploads
MAX_FILE_SIZE_MB=50
FRONTEND_URL=http://localhost:3000
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

---

## Getting AI API Keys

### Google Gemini (Free tier available)
1. Go to https://aistudio.google.com/app/apikey
2. Create API key
3. Set `GEMINI_API_KEY` in backend `.env`
4. Set `AI_PROVIDER=gemini`

### OpenAI (GPT-4)
1. Go to https://platform.openai.com/api-keys
2. Create API key
3. Set `OPENAI_API_KEY` in backend `.env`
4. Set `AI_PROVIDER=openai`

### No API Key (Fallback Mode)
The system works without an API key using rule-based extraction.
Set `AI_PROVIDER=none` or leave keys empty.

---

## Default Credentials

| Role | Username | Password |
|------|----------|----------|
| Administrator | `admin` | `Admin@12345` |
| Investigator | `det_smith` | `Detective@123` (after seed) |
| Forensic Expert | `dr_chen` | `Doctor@1234` (after seed) |
| Reviewer | `reviewer_jones` | `Reviewer@123` (after seed) |

---

## Running Tests

```bash
# Backend unit tests
cd backend
pytest tests/ -v

# Integration tests
cd tests
pytest integration/ -v

# API smoke tests
pytest api/ -v

# With coverage
cd backend
pytest tests/ --cov=app --cov-report=html
```

---

## Tesseract Installation

**Ubuntu/Debian:**
```bash
sudo apt-get update
sudo apt-get install tesseract-ocr tesseract-ocr-eng poppler-utils
```

**macOS:**
```bash
brew install tesseract poppler
```

**Windows:**
1. Download from https://github.com/UB-Mannheim/tesseract/wiki
2. Install to `C:\Program Files\Tesseract-OCR\`
3. Update `.env`: `TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe`

---

## MongoDB Setup

**Local:**
```bash
# Ubuntu
sudo systemctl start mongod

# macOS
brew services start mongodb-community

# Windows
net start MongoDB
```

**MongoDB Atlas (Cloud Free Tier):**
1. Create account at https://cloud.mongodb.com
2. Create M0 free cluster
3. Get connection string
4. Update `MONGODB_URL` in `.env`

---

## Production Considerations

For production deployment (beyond hackathon):
- Change `SECRET_KEY` to a strong random value
- Enable HTTPS
- Set `DEBUG=false`
- Use environment-specific MongoDB credentials
- Set up proper file storage (S3/Azure)
- Add rate limiting
- Enable CORS only for your domain
- Set up log aggregation
- Regular database backups
