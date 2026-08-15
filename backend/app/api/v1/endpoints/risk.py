from fastapi import APIRouter, Depends, Request
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.dependencies import get_db, get_current_user, require_investigator_or_above
from app.services.ai.risk_scorer import RiskScorer
from app.services.audit_service import AuditService

router = APIRouter(prefix="/risk", tags=["Risk Scoring"])


@router.post("/case/{case_id}/calculate")
async def calculate_risk_score(
    case_id: str,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    scorer = RiskScorer(db)
    result = await scorer.calculate_risk_score(case_id, str(current_user["_id"]))

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="CALCULATE_RISK_SCORE",
        resource_type="risk_score",
        resource_id=case_id,
        details=f"Score: {result['overall_score']:.1f}/100 ({result['risk_level']})",
        ip_address=req.client.host if req.client else None
    )
    return result


@router.get("/case/{case_id}")
async def get_risk_score(
    case_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    from fastapi import HTTPException
    scorer = RiskScorer(db)
    result = await scorer.get_risk_score(case_id)
    if not result:
        raise HTTPException(status_code=404, detail="No risk score calculated yet")
    return result
