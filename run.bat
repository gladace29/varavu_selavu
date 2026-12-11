@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   Varavu Selavu (LedgerFlow OS) - Launcher
echo ============================================

if not exist "node_modules" (
  echo [1/3] Installing dependencies...
  call npm install
  if errorlevel 1 goto :error
)

if not exist "prisma\dev.db" (
  echo [2/3] Setting up clean SQLite database...
  call npx prisma db push
  if errorlevel 1 goto :error
  call npx prisma generate
  if errorlevel 1 goto :error
) else (
  echo [2/3] Database found at prisma\dev.db
)

echo [3/3] Starting Next.js dev server on http://localhost:3000 ...
start "" http://localhost:3000
call npm run dev
goto :eof

:error
echo.
echo [ERROR] Startup failed. Check the output above.
pause
exit /b 1
