"""
Database seed script for ForensicAI.
Creates demo data for hackathon presentation.

Usage:
    cd backend
    python ../database/seeds/seed_data.py
"""

import asyncio
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../backend'))

from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timedelta
from passlib.context import CryptContext
import random

MONGO_URL = "mongodb://localhost:27017"
DB_NAME = "forensic_ai_db"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


async def seed():
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]

    print("🌱 Starting database seed...")

    # Clear existing data
    for col in ["users", "cases", "evidence", "autopsy_reports",
                "timeline_events", "anomalies", "risk_scores",
                "audit_logs", "chat_history", "reports", "counters"]:
        await db[col].drop()
    print("✅ Cleared existing data")

    # ── Users ──────────────────────────────────────────
    users = [
        {"username": "admin", "email": "admin@forensicai.local", "full_name": "System Administrator",
         "hashed_password": pwd_context.hash("Admin@12345"), "role": "administrator",
         "department": "Administration", "badge_number": "ADM-001", "is_active": True},
        {"username": "det_smith", "email": "smith@pd.gov", "full_name": "Detective Sarah Smith",
         "hashed_password": pwd_context.hash("Detective@123"), "role": "investigator",
         "department": "Homicide Division", "badge_number": "HD-442", "is_active": True},
        {"username": "dr_chen", "email": "chen@me.gov", "full_name": "Dr. Michael Chen",
         "hashed_password": pwd_context.hash("Doctor@1234"), "role": "forensic_expert",
         "department": "Medical Examiner Office", "badge_number": "ME-019", "is_active": True},
        {"username": "reviewer_jones", "email": "jones@da.gov", "full_name": "Robert Jones",
         "hashed_password": pwd_context.hash("Reviewer@123"), "role": "readonly_reviewer",
         "department": "District Attorney Office", "badge_number": "DA-077", "is_active": True},
    ]

    now = datetime.utcnow()
    for u in users:
        u["last_login"] = None
        u["profile_image"] = None
        u["created_at"] = now
        u["updated_at"] = now

    user_result = await db.users.insert_many(users)
    user_ids = {users[i]["username"]: user_result.inserted_ids[i] for i in range(len(users))}
    print(f"✅ Created {len(users)} users")

    # ── Counters ────────────────────────────────────────
    await db.counters.insert_one({"_id": "case_number", "seq": 3})

    # ── Cases ───────────────────────────────────────────
    cases = [
        {
            "case_number": "CASE-2024-00001",
            "title": "Suspicious Death at Harbor View Apartments",
            "description": "Male victim found unresponsive in apartment 4B. Neighbor reported foul play. Multiple contusions observed on arrival.",
            "status": "active",
            "priority": "critical",
            "victim_info": {"full_name": "Marcus R. Thompson", "age": 42, "gender": "male",
                            "nationality": "American", "id_number": "DL-TX-8823411"},
            "incident_location": {"address": "1221 Harbor View Drive, Apt 4B", "city": "Houston",
                                  "state": "Texas", "country": "USA",
                                  "scene_description": "Urban apartment, 4th floor. Signs of struggle observed."},
            "incident_date": now - timedelta(days=5),
            "assigned_investigator_id": str(user_ids["det_smith"]),
            "created_by": str(user_ids["admin"]),
            "tags": ["homicide", "blunt-force", "apartment"],
            "risk_score": 82.5,
            "ai_analysis_count": 2,
            "evidence_count": 4,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(hours=2),
            "closed_at": None
        },
        {
            "case_number": "CASE-2024-00002",
            "title": "Unidentified Female — Riverside Park",
            "description": "Unidentified female victim discovered by jogger at 06:15. Advanced decomposition. No ID found at scene.",
            "status": "open",
            "priority": "high",
            "victim_info": {"full_name": "Jane Doe", "age": None, "gender": "female",
                            "physical_description": "5'4\", brown hair, approximately 25-35 years"},
            "incident_location": {"address": "Riverside Park, North Entrance", "city": "Houston",
                                  "state": "Texas", "country": "USA"},
            "incident_date": now - timedelta(days=12),
            "assigned_investigator_id": str(user_ids["det_smith"]),
            "created_by": str(user_ids["det_smith"]),
            "tags": ["unidentified", "outdoor", "decomposed"],
            "risk_score": 65.0,
            "ai_analysis_count": 1,
            "evidence_count": 3,
            "created_at": now - timedelta(days=12),
            "updated_at": now - timedelta(days=1),
            "closed_at": None
        },
        {
            "case_number": "CASE-2024-00003",
            "title": "Industrial Accident — Chemical Plant Worker",
            "description": "Worker collapsed during shift at chemical processing facility. Initial report suggests toxic exposure. Coworkers report unusual smell.",
            "status": "pending_review",
            "priority": "medium",
            "victim_info": {"full_name": "David K. Rivera", "age": 29, "gender": "male",
                            "nationality": "American"},
            "incident_location": {"address": "TechChem Industries, Unit 7", "city": "Pasadena",
                                  "state": "Texas", "country": "USA"},
            "incident_date": now - timedelta(days=3),
            "assigned_investigator_id": str(user_ids["det_smith"]),
            "created_by": str(user_ids["det_smith"]),
            "tags": ["workplace", "toxic-exposure", "chemical"],
            "risk_score": 44.0,
            "ai_analysis_count": 1,
            "evidence_count": 2,
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(hours=6),
            "closed_at": None
        },
    ]

    case_result = await db.cases.insert_many(cases)
    case_ids = [case_result.inserted_ids[i] for i in range(len(cases))]
    print(f"✅ Created {len(cases)} cases")

    # ── Timeline Events ─────────────────────────────────
    timeline_events = [
        {
            "case_id": str(case_ids[0]),
            "event_type": "investigation_action",
            "title": "Initial Scene Response",
            "description": "Officers arrived at scene. Victim found on kitchen floor. No signs of forced entry.",
            "event_time": now - timedelta(days=5, hours=2),
            "source": "Officer Patrol Report",
            "evidence_ids": [],
            "location": "1221 Harbor View Drive",
            "is_anomaly": False,
            "confidence": 1.0,
            "metadata": {},
            "created_by": str(user_ids["det_smith"]),
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=5),
        },
        {
            "case_id": str(case_ids[0]),
            "event_type": "autopsy_finding",
            "title": "Autopsy: Subdural Hematoma Identified",
            "description": "ME determined cause of death as subdural hematoma from blunt force trauma. Multiple impact sites.",
            "event_time": now - timedelta(days=4),
            "source": "Medical Examiner Report",
            "evidence_ids": [],
            "location": "ME Office",
            "is_anomaly": False,
            "confidence": 0.92,
            "metadata": {"pathologist": "Dr. Michael Chen"},
            "created_by": str(user_ids["dr_chen"]),
            "created_at": now - timedelta(days=4),
            "updated_at": now - timedelta(days=4),
        },
        {
            "case_id": str(case_ids[0]),
            "event_type": "cctv_footage",
            "title": "CCTV: Unidentified Person Enters Building",
            "description": "Lobby CCTV shows unidentified male entering building at 22:34. Did not use key fob — let in by resident.",
            "event_time": now - timedelta(days=5, hours=3, minutes=26),
            "source": "Building Security Camera #2",
            "evidence_ids": [],
            "location": "Building Lobby",
            "is_anomaly": False,
            "confidence": 0.85,
            "metadata": {"camera_id": "CAM-02", "resolution": "720p"},
            "created_by": str(user_ids["det_smith"]),
            "created_at": now - timedelta(days=4),
            "updated_at": now - timedelta(days=4),
        },
        {
            "case_id": str(case_ids[0]),
            "event_type": "anomaly",
            "title": "ANOMALY: Phone Activity After Estimated TOD",
            "description": "Victim's phone shows active GPS and app usage 2 hours after estimated time of death.",
            "event_time": now - timedelta(days=5),
            "source": "Digital Forensics",
            "evidence_ids": [],
            "location": None,
            "is_anomaly": True,
            "confidence": 0.78,
            "metadata": {"anomaly_type": "conflicting_timestamp"},
            "created_by": str(user_ids["det_smith"]),
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(days=3),
        },
    ]

    await db.timeline_events.insert_many(timeline_events)
    print(f"✅ Created {len(timeline_events)} timeline events")

    # ── Anomalies ────────────────────────────────────────
    anomalies = [
        {
            "case_id": str(case_ids[0]),
            "anomaly_type": "conflicting_timestamp",
            "severity": "high",
            "title": "Phone Activity After Estimated Time of Death",
            "description": "Victim's phone shows activity 2h after estimated TOD",
            "explanation": "Digital forensics extracted phone logs showing GPS tracking and app activity approximately 2 hours after the estimated time of death based on autopsy findings. This inconsistency requires investigation — possible phone use by perpetrator, incorrect TOD estimation, or device syncing after death.",
            "affected_evidence_ids": [],
            "detected_by": str(user_ids["det_smith"]),
            "is_resolved": False,
            "resolution_notes": None,
            "metadata": {"time_discrepancy_hours": 2.1},
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(days=3),
        },
        {
            "case_id": str(case_ids[0]),
            "anomaly_type": "medical_inconsistency",
            "severity": "medium",
            "title": "Injury Pattern Inconsistency",
            "description": "Number of impact sites (4) inconsistent with single attacker hypothesis",
            "explanation": "The autopsy identified four distinct impact sites at varying angles. The trajectory and force vectors suggest either multiple assailants or repositioning of the victim during the assault. This is inconsistent with the single-assailant theory currently being pursued.",
            "affected_evidence_ids": [],
            "detected_by": str(user_ids["dr_chen"]),
            "is_resolved": False,
            "resolution_notes": None,
            "metadata": {},
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=2),
        },
    ]

    await db.anomalies.insert_many(anomalies)
    print(f"✅ Created {len(anomalies)} anomalies")

    # ── Risk Scores ──────────────────────────────────────
    risk_scores = [
        {
            "case_id": str(case_ids[0]),
            "overall_score": 82.5,
            "risk_level": "critical",
            "factors": [
                {"factor": "Case Priority", "contribution": 25.0,
                 "explanation": "Case is marked as 'critical' priority.", "evidence_refs": []},
                {"factor": "Manner of Death", "contribution": 30.0,
                 "explanation": "Manner of death classified as homicide.", "evidence_refs": []},
                {"factor": "Unresolved Anomalies", "contribution": 14.0,
                 "explanation": "2 unresolved anomalies detected.", "evidence_refs": []},
                {"factor": "Evidence Volume", "contribution": 8.0,
                 "explanation": "4 evidence items uploaded.", "evidence_refs": []},
            ],
            "summary": "Case risk level: CRITICAL. Score: 82.5/100. Based on 4 contributing factors.",
            "recommendations": [
                "Escalate to senior investigator immediately",
                "Secure all digital evidence — phone data is critical",
                "Resolve the timestamp anomaly before proceeding",
                "Cross-reference with criminal database",
                "Interview all building residents"
            ],
            "calculated_by": str(user_ids["det_smith"]),
            "confidence": 0.85,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=2),
        },
    ]

    await db.risk_scores.insert_many(risk_scores)
    print(f"✅ Created {len(risk_scores)} risk scores")

    # ── Audit Logs ───────────────────────────────────────
    audit_logs = [
        {"user_id": str(user_ids["admin"]), "username": "admin", "action": "LOGIN",
         "resource_type": "auth", "status": "success", "ip_address": "127.0.0.1",
         "created_at": now - timedelta(hours=1), "metadata": {}},
        {"user_id": str(user_ids["det_smith"]), "username": "det_smith", "action": "CREATE_CASE",
         "resource_type": "case", "resource_id": str(case_ids[0]),
         "details": "Created case: CASE-2024-00001", "status": "success",
         "created_at": now - timedelta(days=5), "metadata": {}},
        {"user_id": str(user_ids["dr_chen"]), "username": "dr_chen", "action": "UPLOAD_AUTOPSY_REPORT",
         "resource_type": "autopsy_report", "status": "success",
         "created_at": now - timedelta(days=4), "metadata": {}},
        {"user_id": str(user_ids["det_smith"]), "username": "det_smith", "action": "DETECT_ANOMALIES",
         "resource_type": "anomaly", "resource_id": str(case_ids[0]),
         "details": "Detected 2 anomalies", "status": "success",
         "created_at": now - timedelta(days=3), "metadata": {}},
        {"user_id": str(user_ids["det_smith"]), "username": "det_smith", "action": "CALCULATE_RISK_SCORE",
         "resource_type": "risk_score", "resource_id": str(case_ids[0]),
         "details": "Score: 82.5/100 (critical)", "status": "success",
         "created_at": now - timedelta(days=2), "metadata": {}},
    ]

    await db.audit_logs.insert_many(audit_logs)
    print(f"✅ Created {len(audit_logs)} audit log entries")

    print("\n🎉 Seed complete! Summary:")
    print(f"   • {len(users)} users created")
    print(f"   • {len(cases)} cases created")
    print(f"   • {len(timeline_events)} timeline events")
    print(f"   • {len(anomalies)} anomalies")
    print(f"   • {len(risk_scores)} risk scores")
    print(f"\n🔑 Login credentials:")
    print(f"   Admin:           admin / Admin@12345")
    print(f"   Investigator:    det_smith / Detective@123")
    print(f"   Forensic Expert: dr_chen / Doctor@1234")
    print(f"   Reviewer:        reviewer_jones / Reviewer@123")

    client.close()


if __name__ == "__main__":
    asyncio.run(seed())
