from fastapi import APIRouter, Depends, Request, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.dependencies import get_db, get_current_user, require_investigator_or_above
from app.services.audit_service import AuditService
from bson import ObjectId
from datetime import datetime
from pydantic import BaseModel
from typing import Optional, List

router = APIRouter(prefix="/notes", tags=["Notes"])


class NoteCreate(BaseModel):
    content: str
    title: Optional[str] = None


class NoteUpdate(BaseModel):
    content: Optional[str] = None
    title: Optional[str] = None


class NoteResponse(BaseModel):
    id: str
    case_id: str
    title: Optional[str] = None
    content: str
    created_by: str
    created_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
        extra = "ignore"


async def _enrich_note(db: AsyncIOMotorDatabase, doc: dict) -> dict:
    doc = dict(doc)
    doc["id"] = str(doc.pop("_id"))
    user_id = doc.get("created_by")
    if user_id:
        try:
            user = await db.users.find_one({"_id": ObjectId(str(user_id))})
            doc["created_by_name"] = user["full_name"] if user else None
        except Exception:
            doc["created_by_name"] = None
    return doc


@router.post("/case/{case_id}", response_model=NoteResponse, status_code=201)
async def create_note(
    case_id: str,
    request: NoteCreate,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    if not request.content.strip():
        raise HTTPException(status_code=400, detail="Note content cannot be empty")

    doc = {
        "case_id": case_id,
        "title": request.title or None,
        "content": request.content.strip(),
        "created_by": str(current_user["_id"]),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    result = await db.case_notes.insert_one(doc)
    doc["_id"] = result.inserted_id

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="CREATE_NOTE",
        resource_type="note",
        resource_id=str(result.inserted_id),
        details=f"Note added to case {case_id}",
        ip_address=req.client.host if req.client else None
    )
    return NoteResponse(**(await _enrich_note(db, doc)))


@router.get("/case/{case_id}", response_model=List[NoteResponse])
async def list_notes(
    case_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cursor = db.case_notes.find({"case_id": case_id}).sort("created_at", -1)
    notes = []
    async for doc in cursor:
        notes.append(NoteResponse(**(await _enrich_note(db, doc))))
    return notes


@router.put("/{note_id}", response_model=NoteResponse)
async def update_note(
    note_id: str,
    request: NoteUpdate,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    try:
        doc = await db.case_notes.find_one({"_id": ObjectId(note_id)})
    except Exception:
        raise HTTPException(status_code=404, detail="Note not found")
    if not doc:
        raise HTTPException(status_code=404, detail="Note not found")

    # Only the author can edit
    if str(doc["created_by"]) != str(current_user["_id"]) and current_user.get("role") != "administrator":
        raise HTTPException(status_code=403, detail="You can only edit your own notes")

    update = {"updated_at": datetime.utcnow()}
    if request.content is not None:
        update["content"] = request.content.strip()
    if request.title is not None:
        update["title"] = request.title

    await db.case_notes.update_one({"_id": ObjectId(note_id)}, {"$set": update})
    updated = await db.case_notes.find_one({"_id": ObjectId(note_id)})
    return NoteResponse(**(await _enrich_note(db, updated)))


@router.delete("/{note_id}", status_code=204)
async def delete_note(
    note_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    try:
        doc = await db.case_notes.find_one({"_id": ObjectId(note_id)})
    except Exception:
        raise HTTPException(status_code=404, detail="Note not found")
    if not doc:
        raise HTTPException(status_code=404, detail="Note not found")

    if str(doc["created_by"]) != str(current_user["_id"]) and current_user.get("role") != "administrator":
        raise HTTPException(status_code=403, detail="You can only delete your own notes")

    await db.case_notes.delete_one({"_id": ObjectId(note_id)})
