from fastapi import APIRouter, Depends, Query
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.dependencies import get_db, get_current_user
from app.services.ai.investigation_assistant import InvestigationAssistant
from app.schemas.chat import ChatMessageRequest, ChatMessageResponse, ChatHistoryResponse

router = APIRouter(prefix="/chat", tags=["AI Investigation Assistant"])


@router.post("/case/{case_id}", response_model=ChatMessageResponse)
async def send_message(
    case_id: str,
    request: ChatMessageRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    assistant = InvestigationAssistant(db)
    result = await assistant.chat(
        case_id=case_id,
        user_id=str(current_user["_id"]),
        message=request.message,
        session_id=request.session_id
    )
    return ChatMessageResponse(**result)


@router.get("/case/{case_id}/history", response_model=ChatHistoryResponse)
async def get_chat_history(
    case_id: str,
    session_id: str = Query(...),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    assistant = InvestigationAssistant(db)
    history = await assistant.get_history(
        case_id=case_id,
        user_id=str(current_user["_id"]),
        session_id=session_id
    )
    return ChatHistoryResponse(**history)
