#!/bin/bash
# ForensicAI — Quick Start Script
# Run this from the project root

set -e

echo "🚀 Starting ForensicAI..."
echo ""

# ── Backend ──────────────────────────────────────────
echo "📦 Setting up backend..."
cd backend

if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

source venv/bin/activate 2>/dev/null || source venv/Scripts/activate 2>/dev/null

echo "Installing dependencies..."
pip install -r requirements.txt -q

echo "✅ Backend ready. Starting server..."
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

cd ..

# ── Frontend ─────────────────────────────────────────
echo ""
echo "📦 Setting up frontend..."
cd frontend

if [ ! -d "node_modules" ]; then
    echo "Installing npm packages..."
    npm install
fi

echo "✅ Frontend ready. Starting dev server..."
npm run dev &
FRONTEND_PID=$!

cd ..

# ── Done ──────────────────────────────────────────────
echo ""
echo "✅ ForensicAI is running!"
echo ""
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:8000"
echo "   API Docs: http://localhost:8000/api/docs"
echo ""
echo "   Default login: admin / Admin@12345"
echo ""
echo "Press Ctrl+C to stop all servers"

wait $BACKEND_PID $FRONTEND_PID
