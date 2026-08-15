"""Unit tests for security utilities."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../backend'))

import pytest
from app.core.security import (
    get_password_hash, verify_password,
    create_access_token, create_refresh_token,
    verify_access_token, verify_refresh_token
)
from datetime import timedelta


class TestPasswordHashing:
    def test_hash_password(self):
        hashed = get_password_hash("TestPass@123")
        assert hashed != "TestPass@123"
        assert len(hashed) > 30

    def test_verify_correct_password(self):
        hashed = get_password_hash("MySecret@1")
        assert verify_password("MySecret@1", hashed) is True

    def test_verify_wrong_password(self):
        hashed = get_password_hash("MySecret@1")
        assert verify_password("WrongPass@1", hashed) is False

    def test_same_password_different_hashes(self):
        h1 = get_password_hash("SamePass@1")
        h2 = get_password_hash("SamePass@1")
        assert h1 != h2  # bcrypt uses different salts


class TestJWT:
    def test_create_access_token(self):
        token = create_access_token({"sub": "user123", "role": "investigator"})
        assert token
        assert isinstance(token, str)
        assert len(token) > 50

    def test_verify_valid_access_token(self):
        token = create_access_token({"sub": "user123"})
        payload = verify_access_token(token)
        assert payload is not None
        assert payload["sub"] == "user123"
        assert payload["type"] == "access"

    def test_verify_refresh_token(self):
        token = create_refresh_token({"sub": "user456"})
        payload = verify_refresh_token(token)
        assert payload is not None
        assert payload["sub"] == "user456"
        assert payload["type"] == "refresh"

    def test_access_token_rejected_as_refresh(self):
        token = create_access_token({"sub": "user123"})
        result = verify_refresh_token(token)
        assert result is None

    def test_refresh_token_rejected_as_access(self):
        token = create_refresh_token({"sub": "user123"})
        result = verify_access_token(token)
        assert result is None

    def test_expired_token(self):
        token = create_access_token(
            {"sub": "user123"},
            expires_delta=timedelta(seconds=-1)
        )
        result = verify_access_token(token)
        assert result is None

    def test_invalid_token_string(self):
        result = verify_access_token("not.a.valid.token")
        assert result is None

    def test_empty_token(self):
        result = verify_access_token("")
        assert result is None
