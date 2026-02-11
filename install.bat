@echo off
echo ========================================
echo Portfolio Intelligence Installation
echo ========================================

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo Python is required but not installed. Please install Python 3.8 or higher.
    pause
    exit /b 1
)

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo Node.js is required but not installed. Please install Node.js 14 or higher.
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if errorlevel 1 (
    echo npm is required but not installed. Please install npm.
    pause
    exit /b 1
)

echo ✓ Python, Node.js, and npm are installed

REM Create virtual environment for backend
echo Setting up Python virtual environment...
cd backend
python -m venv venv
call venv\Scripts\activate.bat

REM Install Python dependencies
echo Installing Python dependencies...
pip install --upgrade pip
pip install -r requirements.txt

REM Download NLTK data
echo Downloading NLTK data...
python -c "import nltk; nltk.download('punkt')"

REM Initialize database
echo Initializing database...
python -c "
from database import db
from app import app
with app.app_context():
    db.create_all()
    print('Database initialized')
"

deactivate
cd ..

REM Install frontend dependencies
echo Installing frontend dependencies...
cd frontend
npm install
cd ..

echo.
echo ========================================
echo Installation Complete!
echo ========================================
echo.
echo To start the application:
echo.
echo 1. Start the backend server:
echo    cd backend
echo    venv\Scripts\activate
echo    python run.py
echo.
echo 2. In a new Command Prompt, start the frontend:
echo    cd frontend
echo    npm start
echo.
echo 3. Open your browser and navigate to:
echo    http://localhost:3000
echo.
echo 4. For Docker deployment:
echo    docker-compose -f docker\docker-compose.yml up -d
echo.
pause