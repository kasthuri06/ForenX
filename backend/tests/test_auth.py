import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register_user(async_client: AsyncClient):
    response = await async_client.post("/api/v1/auth/register", json={
        "username": "investigator1",
        "email": "inv1@test.com",
        "full_name": "Jane Investigator",
        "password": "Secure@Pass1",
        "role": "investigator"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["username"] == "investigator1"
    assert data["role"] == "investigator"
    assert "hashed_password" not in data


@pytest.mark.asyncio
async def test_register_duplicate_username(async_client: AsyncClient):
    # Register first time
    await async_client.post("/api/v1/auth/register", json={
        "username": "dupuser",
        "email": "dup1@test.com",
        "full_name": "Dup User",
        "password": "Secure@Pass1",
        "role": "investigator"
    })
    # Register again with same username
    response = await async_client.post("/api/v1/auth/register", json={
        "username": "dupuser",
        "email": "dup2@test.com",
        "full_name": "Dup User 2",
        "password": "Secure@Pass1",
        "role": "investigator"
    })
    assert response.status_code in (400, 422)


@pytest.mark.asyncio
async def test_login_success(async_client: AsyncClient):
    await async_client.post("/api/v1/auth/register", json={
        "username": "logintest",
        "email": "logintest@test.com",
        "full_name": "Login Test",
        "password": "Secure@Pass1",
        "role": "investigator"
    })
    response = await async_client.post("/api/v1/auth/login", json={
        "username": "logintest",
        "password": "Secure@Pass1"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"
    assert "user" in data


@pytest.mark.asyncio
async def test_login_wrong_password(async_client: AsyncClient):
    response = await async_client.post("/api/v1/auth/login", json={
        "username": "logintest",
        "password": "WrongPassword"
    })
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_get_current_user(async_client: AsyncClient, auth_headers: dict):
    response = await async_client.get("/api/v1/auth/me", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "username" in data
    assert "hashed_password" not in data


@pytest.mark.asyncio
async def test_refresh_token(async_client: AsyncClient):
    # Register and login
    await async_client.post("/api/v1/auth/register", json={
        "username": "refreshtest",
        "email": "refresh@test.com",
        "full_name": "Refresh Test",
        "password": "Secure@Pass1",
        "role": "investigator"
    })
    login = await async_client.post("/api/v1/auth/login", json={
        "username": "refreshtest",
        "password": "Secure@Pass1"
    })
    refresh_token = login.json()["refresh_token"]

    response = await async_client.post("/api/v1/auth/refresh", json={
        "refresh_token": refresh_token
    })
    assert response.status_code == 200
    assert "access_token" in response.json()


@pytest.mark.asyncio
async def test_protected_route_without_token(async_client: AsyncClient):
    response = await async_client.get("/api/v1/cases")
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_weak_password_rejected(async_client: AsyncClient):
    response = await async_client.post("/api/v1/auth/register", json={
        "username": "weakpassuser",
        "email": "weakpass@test.com",
        "full_name": "Weak Pass",
        "password": "weak",
        "role": "investigator"
    })
    assert response.status_code == 422
