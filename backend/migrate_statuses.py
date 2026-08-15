"""Migrate old case statuses to new values."""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

STATUS_MAP = {
    "open": "pending",
    "pending_review": "under_review",
}

async def migrate():
    client = AsyncIOMotorClient("mongodb://localhost:27017")
    db = client.forensic_ai_db

    total = 0
    for old_status, new_status in STATUS_MAP.items():
        result = await db.cases.update_many(
            {"status": old_status},
            {"$set": {"status": new_status}}
        )
        print(f"  '{old_status}' → '{new_status}': {result.modified_count} cases updated")
        total += result.modified_count

    print(f"\nDone. {total} cases migrated.")

asyncio.run(migrate())
