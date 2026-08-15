from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.core.config import settings
import structlog

logger = structlog.get_logger()

client: AsyncIOMotorClient = None
database: AsyncIOMotorDatabase = None


async def connect_to_mongo():
    global client, database
    try:
        client = AsyncIOMotorClient(settings.MONGODB_URL)
        database = client[settings.DATABASE_NAME]
        await client.admin.command("ping")
        logger.info("Connected to MongoDB", database=settings.DATABASE_NAME)
        await create_indexes()
    except Exception as e:
        logger.error("Failed to connect to MongoDB", error=str(e))
        raise


async def close_mongo_connection():
    global client
    if client:
        client.close()
        logger.info("Disconnected from MongoDB")


async def get_database() -> AsyncIOMotorDatabase:
    return database


async def create_indexes():
    db = database

    # Users indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("username", unique=True)

    # Cases indexes
    await db.cases.create_index("case_number", unique=True)
    await db.cases.create_index("assigned_investigator_id")
    await db.cases.create_index("status")
    await db.cases.create_index("priority")
    await db.cases.create_index([("created_at", -1)])

    # Evidence indexes
    await db.evidence.create_index("case_id")
    await db.evidence.create_index("evidence_type")
    await db.evidence.create_index([("created_at", -1)])

    # Autopsy reports indexes
    await db.autopsy_reports.create_index("case_id")
    await db.autopsy_reports.create_index([("created_at", -1)])

    # AI Analysis indexes
    await db.ai_analysis.create_index("case_id")
    await db.ai_analysis.create_index("analysis_type")

    # Timeline events
    await db.timeline_events.create_index("case_id")
    await db.timeline_events.create_index([("event_time", 1)])

    # Risk scores
    await db.risk_scores.create_index("case_id")

    # Anomalies
    await db.anomalies.create_index("case_id")

    # Audit logs
    await db.audit_logs.create_index("user_id")
    await db.audit_logs.create_index("action")
    await db.audit_logs.create_index([("created_at", -1)])

    # Chat history
    await db.chat_history.create_index("case_id")
    await db.chat_history.create_index("user_id")

    # Reports
    await db.reports.create_index("case_id")

    logger.info("Database indexes created")
