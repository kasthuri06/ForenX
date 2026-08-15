"""Run this once to fix all autopsy reports that failed due to path bug."""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime


async def reanalyze():
    client = AsyncIOMotorClient('mongodb://localhost:27017')
    db = client.forensic_ai_db

    from app.services.ai.autopsy_analyzer import autopsy_analyzer
    from app.services.file_service import file_service

    cursor = db.autopsy_reports.find({"original_text": {"$in": ["", None]}})
    count = 0
    async for report in cursor:
        fp = report.get("file_path", "")
        if not fp:
            continue
        full_path = str(file_service.get_full_path(fp))
        print(f"Reanalyzing: {fp}")
        try:
            result = await autopsy_analyzer.analyze(text="", file_path=full_path)
            await db.autopsy_reports.update_one(
                {"_id": report["_id"]},
                {"$set": {
                    "status": "completed",
                    "original_text": result["original_text"],
                    "analysis": result["analysis"],
                    "ocr_applied": False,
                    "processing_time_seconds": result["processing_time_seconds"],
                    "updated_at": datetime.utcnow()
                }}
            )
            print(f"  Cause: {result['analysis'].get('cause_of_death')}")
            print(f"  Confidence: {result['analysis'].get('confidence_score')}")
            count += 1
        except Exception as e:
            print(f"  ERROR: {e}")

    print(f"\nDone. Reanalyzed {count} report(s).")

asyncio.run(reanalyze())
