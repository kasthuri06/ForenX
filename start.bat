@echo off
echo Starting ForensicAI...
echo.

:: Backend
cd backend
if not exist venv (
    echo Creating virtual environment...
    python -m venv venv
)
call venv\Scripts\activate
echo Installing backend dependencies...
pip install -r requirements.txt -q
echo Starting backend server...
start "ForensicAI Backend" cmd /k "call venv\Scripts\activate && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

cd ..\frontend
echo Installing frontend dependencies...
npm install
echo Starting frontend server...
start "ForensicAI Frontend" cmd /k "npm run dev"

cd ..
echo.
echo ForensicAI is starting up!
echo.
echo   Frontend:  http://localhost:3000
echo   Backend:   http://localhost:8000
echo   API Docs:  http://localhost:8000/api/docs
echo.
echo   Login: admin / Admin@12345
echo.
pause
