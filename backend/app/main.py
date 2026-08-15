from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.exceptions import RequestValidationError
from contextlib import asynccontextmanager
from pathlib import Path
import structlog

from app.core.config import settings
from app.middleware.logging_middleware import RequestLoggingMiddleware
from app.core.exceptions import (
    ForensicAIException,
    forensic_ai_exception_handler,
    validation_exception_handler,
    generic_exception_handler
)
from app.db.database import connect_to_mongo, close_mongo_connection
from app.api.v1.router import api_router

logger = structlog.get_logger()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting ForensicAI application", version=settings.APP_VERSION)
    await connect_to_mongo()

    # Ensure upload directories exist
    for folder in ["evidence", "reports", "temp", "autopsy"]:
        Path(f"uploads/{folder}").mkdir(parents=True, exist_ok=True)

    # Create default admin user if no users exist
    from app.db.database import get_database
    from app.core.security import get_password_hash
    from datetime import datetime

    db = await get_database()
    user_count = await db.users.count_documents({})
    if user_count == 0:
        await db.users.insert_one({
            "username": "admin",
            "email": "admin@forensicai.local",
            "full_name": "System Administrator",
            "hashed_password": get_password_hash("Admin@12345"),
            "role": "administrator",
            "is_active": True,
            "department": "Administration",
            "badge_number": "ADM-001",
            "profile_image": None,
            "last_login": None,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        })
        logger.info("Default admin user created", username="admin", password="Admin@12345")

    yield

    logger.info("Shutting down ForensicAI application")
    await close_mongo_connection()


app = FastAPI(
    title="ForensicAI - AI-Powered Forensic Triage & Postmortem Intelligence System",
    description="""
## ForensicAI API Documentation

An AI-powered investigation assistance platform for forensic investigators.

### Key Features:
- **Authentication**: JWT-based auth with role-based access control
- **Case Management**: Full CRUD for forensic cases with priority and status tracking
- **Evidence Management**: Upload, categorize, and manage forensic evidence
- **AI Autopsy Analysis**: OCR + AI extraction from autopsy reports
- **Time of Death Estimation**: Multi-indicator PMI calculation
- **Digital Evidence Correlation**: Timeline generation from CCTV, GPS, call logs
- **Anomaly Detection**: AI-powered inconsistency detection
- **Risk Scoring**: Comprehensive case risk assessment
- **Investigation Assistant**: RAG-based chat using case evidence only
- **Report Generation**: Professional PDF report export

### Roles:
- **administrator**: Full access
- **investigator**: Case and evidence management
- **forensic_expert**: AI analysis and autopsy
- **readonly_reviewer**: Read-only access

### ⚠️ Disclaimer:
This system is an investigation SUPPORT tool only. All AI-generated findings must be
verified by licensed forensic experts before any official determination.
    """,
    version=settings.APP_VERSION,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan
)

# CORS — allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Request logging (inner)
app.add_middleware(RequestLoggingMiddleware)

# Exception handlers
app.add_exception_handler(ForensicAIException, forensic_ai_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, generic_exception_handler)

# Mount static files for uploads
uploads_path = Path("uploads")
uploads_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Include API router
app.include_router(api_router)


@app.get("/", tags=["Health"])
async def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "operational",
        "docs": "/api/docs"
    }


@app.get("/health", tags=["Health"])
async def health_check():
    from app.db.database import get_database
    try:
        db = await get_database()
        await db.command("ping")
        db_status = "connected"
    except Exception:
        db_status = "disconnected"

    return {
        "status": "healthy" if db_status == "connected" else "degraded",
        "database": db_status,
        "version": settings.APP_VERSION
    }
