"""Root conftest — adds backend to sys.path for all tests."""
import sys
import os

# Add backend to path so imports work
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../backend'))
