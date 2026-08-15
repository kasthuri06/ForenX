"""
Migration 001: Create initial MongoDB indexes.
Run this after first deployment to optimize query performance.

Usage:
    cd backend
    python ../database/migrations/001_initial_indexes.py
"""

import asyncio
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../backend'))


async def run_migration():
    from motor.motor_asyncio import AsyncIOMotorClient
    from app.core.config import settings

    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]

    print("Running migration 001: Initial indexes...")

    # Users
    await db.users.create_index("email", unique=True)
    await db.users.create_index("username", unique=True)
    await db.users.create_index("role")
    await db.users.create_index("is_active")
    print("  ✅ users indexes")

    # Cases
    await db.cases.create_index("case_number", unique=True)
    await db.cases.create_index("assigned_investigator_id")
    await db.cases.create_index("status")
    await db.cases.create_index("priority")
    await db.cases.create_index("created_by")
    await db.cases.create_index([("created_at", -1)])
    await db.cases.create_index([("title", "text"), ("description", "text")])
    print("  ✅ cases indexes")

    # Evidence
    await db.evidence.create_index("case_id")
    await db.evidence.create_index("evidence_type")
    await db.evidence.create_index("uploaded_by")
    await db.evidence.create_index([("created_at", -1)])
    print("  ✅ evidence indexes")

    # Autopsy Reports
    await db.autopsy_reports.create_index("case_id")
    await db.autopsy_reports.create_index("status")
    await db.autopsy_reports.create_index([("created_at", -1)])
    print("  ✅ autopsy_reports indexes")

    # Timeline Events
    await db.timeline_events.create_index("case_id")
    await db.timeline_events.create_index("event_type")
    await db.timeline_events.create_index([("event_time", 1)])
    await db.timeline_events.create_index("is_anomaly")
    print("  ✅ timeline_events indexes")

    # Anomalies
    await db.anomalies.create_index("case_id")
    await db.anomalies.create_index("severity")
    await db.anomalies.create_index("is_resolved")
    await db.anomalies.create_index([("created_at", -1)])
    print("  ✅ anomalies indexes")

    # Risk Scores
    await db.risk_scores.create_index("case_id", unique=True)
    await db.risk_scores.create_index("risk_level")
    print("  ✅ risk_scores indexes")

    # AI Analysis
    await db.ai_analysis.create_index("case_id")
    await db.ai_analysis.create_index("analysis_type")
    await db.ai_analysis.create_index([("created_at", -1)])
    print("  ✅ ai_analysis indexes")

    # Chat History
    await db.chat_history.create_index("case_id")
    await db.chat_history.create_index("user_id")
    await db.chat_history.create_index("session_id")
    print("  ✅ chat_history indexes")

    # Reports
    await db.reports.create_index("case_id")
    await db.reports.create_index("status")
    await db.reports.create_index([("created_at", -1)])
    print("  ✅ reports indexes")

    # Audit Logs
    await db.audit_logs.create_index("user_id")
    await db.audit_logs.create_index("action")
    await db.audit_logs.create_index("resource_type")
    await db.audit_logs.create_index([("created_at", -1)])
    print("  ✅ audit_logs indexes")

    # Counters
    await db.counters.create_index("_id", unique=True)
    print("  ✅ counters indexes")

    print("\n✅ Migration 001 complete!")
    client.close()


if __name__ == "__main__":
    asyncio.run(run_migration())
