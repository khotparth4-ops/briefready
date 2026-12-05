@echo off
title BriefReady Launcher
echo ========================================
echo   Starting BriefReady...
echo ========================================
echo.

if not exist "server\.env" (
  copy "server\.env.example" "server\.env" >nul
)

if not exist "server\node_modules" (
  echo Installing backend dependencies...
  call npm --prefix server install
)

if not exist "client\node_modules" (
  echo Installing frontend dependencies...
  call npm --prefix client install
)

echo Launching backend and frontend servers...
start "BriefReady Backend" cmd /k "npm --prefix server run dev"
start "BriefReady Frontend" cmd /k "npm --prefix client run dev"

timeout /t 3 /nobreak >nul
start http://localhost:5173

echo.
echo BriefReady is running at http://localhost:5173
echo (Optional: add GEMINI_API_KEY in server\.env for AI mode; offline rules mode works out of the box!)
pause
