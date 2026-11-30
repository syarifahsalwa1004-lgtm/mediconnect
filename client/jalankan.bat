@echo off
title MediConnect Launcher

set "ROOT=C:\Users\syarifah salwa\Downloads\mediconnect (1)\mediconnect"

echo Menjalankan server (backend)...
start "MediConnect Server" cmd /k "cd /d "%ROOT%\server" && npm run dev"

echo Menjalankan client (frontend)...
start "MediConnect Client" cmd /k "cd /d "%ROOT%\client" && npm run dev"

echo Menunggu server siap...
timeout /t 8 /nobreak >nul

start http://localhost:5173
exit