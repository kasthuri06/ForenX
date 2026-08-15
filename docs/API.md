# ForensicAI API Documentation

Base URL: `http://localhost:8000/api/v1`

Interactive Docs: `http://localhost:8000/api/docs` (Swagger UI)

---

## Authentication

All protected endpoints require a `Bearer` token in the `Authorization` header.

```
Authorization: Bearer <access_token>
```

### Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/auth/register` | Register new user | ❌ |
| POST | `/auth/login` | Login and get tokens | ❌ |
| POST | `/auth/logout` | Logout | ✅ |
| POST | `/auth/refresh` | Refresh access token | ❌ |
| GET | `/auth/me` | Get current user info | ✅ |
| PUT | `/auth/change-password` | Change password | ✅ |

**Register Request:**
```json
{
  "username": "detective_smith",
  "email": "smith@agency.gov",
  "full_name": "Sarah Smith",
  "password": "Secure@Pass1",
  "role": "investigator",
  "department": "Homicide Division",
  "badge_number": "HD-442"
}
```

**Login Response:**
```json
{
  "access_token": "eyJ...",
  "refresh_token": "eyJ...",
  "token_type": "bearer",
  "expires_in": 1800,
  "user": {
    "id": "64abc...",
    "username": "detective_smith",
    "role": "investigator"
  }
}
```

---

## Cases

| Method | Path | Description | Role Required |
|--------|------|-------------|---------------|
| GET | `/cases` | List cases (paginated) | Any |
| POST | `/cases` | Create case | Investigator+ |
| GET | `/cases/{id}` | Get case details | Any |
| PUT | `/cases/{id}` | Update case | Investigator+ |
| DELETE | `/cases/{id}` | Delete case | Investigator+ |
| GET | `/cases/dashboard/stats` | Dashboard statistics | Any |

**Query Parameters for GET /cases:**
- `page` (int, default: 1)
- `page_size` (int, default: 20, max: 100)
- `search` (string) — searches title, case_number, description
- `status` (string) — open, active, pending_review, closed, archived
- `priority` (string) — low, medium, high, critical
- `assigned_to` (string) — investigator user ID

---

## Evidence

| Method | Path | Description | Role Required |
|--------|------|-------------|---------------|
| POST | `/evidence/case/{case_id}` | Upload evidence file | Investigator+ |
| GET | `/evidence/case/{case_id}` | List evidence for case | Any |
| GET | `/evidence/{id}` | Get evidence details | Any |
| GET | `/evidence/{id}/download` | Download evidence file | Any |
| DELETE | `/evidence/{id}` | Delete evidence | Investigator+ |

**Upload Evidence (multipart/form-data):**
- `file` — File (PDF, PNG, JPG, TXT, CSV)
- `title` — string (required)
- `description` — string (optional)
- `tags` — JSON string array (e.g., `["forensic","scene"]`)

---

## Autopsy Analysis

| Method | Path | Description | Role Required |
|--------|------|-------------|---------------|
| POST | `/autopsy/case/{case_id}/upload` | Upload autopsy report | Investigator+ |
| GET | `/autopsy/case/{case_id}` | List autopsy reports | Any |
| GET | `/autopsy/{id}` | Get analysis results | Any |
| POST | `/autopsy/time-of-death` | Estimate PMI | Any |

**Upload (multipart/form-data):**
- `file` — PDF or image file (optional)
- `text_content` — plain text content (optional)
- At least one of file or text_content is required

**Analysis runs asynchronously. Poll `GET /autopsy/{id}` until `status == "completed"`.**

**Time of Death Request:**
```json
{
  "case_id": "64abc...",
  "body_temperature_celsius": 29.5,
  "ambient_temperature_celsius": 20.0,
  "rigor_mortis_stage": "full",
  "livor_mortis_stage": "fixed",
  "environment_type": "air_still",
  "body_weight_kg": 75.0
}
```

---

## Timeline

| Method | Path | Description | Role Required |
|--------|------|-------------|---------------|
| POST | `/timeline/case/{case_id}/events` | Create timeline event | Investigator+ |
| GET | `/timeline/case/{case_id}/events` | List events | Any |
| DELETE | `/timeline/case/{case_id}/events/{id}` | Delete event | Investigator+ |
| POST | `/timeline/case/{case_id}/correlate` | Correlate digital evidence | Investigator+ |

---

## Anomalies

| Method | Path | Description | Role Required |
|--------|------|-------------|---------------|
| POST | `/anomalies/case/{case_id}/detect` | Run anomaly detection | Investigator+ |
| GET | `/anomalies/case/{case_id}` | List anomalies | Any |
| PUT | `/anomalies/{id}/resolve` | Resolve anomaly | Investigator+ |

---

## Risk Scoring

| Method | Path | Description | Role Required |
|--------|------|-------------|---------------|
| POST | `/risk/case/{case_id}/calculate` | Calculate risk score | Investigator+ |
| GET | `/risk/case/{case_id}` | Get risk score | Any |

---

## AI Assistant

| Method | Path | Description | Role Required |
|--------|------|-------------|---------------|
| POST | `/chat/case/{case_id}` | Send message | Any |
| GET | `/chat/case/{case_id}/history` | Get chat history | Any |

**Chat Request:**
```json
{
  "message": "What is the estimated time of death?",
  "session_id": "uuid-optional"
}
```

---

## Reports

| Method | Path | Description | Role Required |
|--------|------|-------------|---------------|
| POST | `/reports/case/{case_id}/generate` | Generate report (async) | Investigator+ |
| POST | `/reports/case/{case_id}/generate-sync` | Generate report (sync) | Investigator+ |
| GET | `/reports/case/{case_id}` | List reports | Any |
| GET | `/reports/{id}/download` | Download PDF | Any |

---

## Admin

| Method | Path | Description | Role Required |
|--------|------|-------------|---------------|
| GET | `/admin/users` | List all users | Administrator |
| PUT | `/admin/users/{id}` | Update user | Administrator |
| DELETE | `/admin/users/{id}` | Deactivate user | Administrator |
| GET | `/admin/audit-logs` | View audit logs | Administrator |
| GET | `/admin/stats` | System statistics | Administrator |

---

## Error Responses

All errors return:
```json
{
  "error": "ERROR_CODE",
  "detail": "Human readable message",
  "path": "/api/v1/..."
}
```

**Common Error Codes:**
- `VALIDATION_ERROR` — 422
- `UNAUTHORIZED` — 401
- `FORBIDDEN` — 403
- `NOT_FOUND` — 404
- `AI_PROCESSING_ERROR` — 500
