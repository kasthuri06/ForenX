from fastapi import APIRouter
from app.api.v1.endpoints import auth, cases, evidence, autopsy, timeline, anomalies, risk, chat, reports, admin, notes

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router)
api_router.include_router(cases.router)
api_router.include_router(evidence.router)
api_router.include_router(autopsy.router)
api_router.include_router(timeline.router)
api_router.include_router(anomalies.router)
api_router.include_router(risk.router)
api_router.include_router(chat.router)
api_router.include_router(reports.router)
api_router.include_router(admin.router)
api_router.include_router(notes.router)
