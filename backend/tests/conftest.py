import pytest
import asyncio
from httpx import AsyncClient, ASGITransport
from motor.motor_asyncio import AsyncIOMotorClient
from app.main import app
from app.core.config import settings

TEST_DB_NAME = "forensic_ai_test"


@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest.fixture(scope="session")
async def test_db():
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[TEST_DB_NAME]
    yield db
    # Cleanup after all tests
    await client.drop_database(TEST_DB_NAME)
    client.close()


@pytest.fixture(scope="session")
async def async_client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client


@pytest.fixture(scope="session")
async def auth_headers(async_client: AsyncClient):
    """Get auth headers for an admin user."""
    # Register admin
    await async_client.post("/api/v1/auth/register", json={
        "username": "testadmin",
        "email": "testadmin@test.com",
        "full_name": "Test Admin",
        "password": "TestAdmin@123",
        "role": "administrator"
    })
    # Login
    response = await async_client.post("/api/v1/auth/login", json={
        "username": "testadmin",
        "password": "TestAdmin@123"
    })
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
