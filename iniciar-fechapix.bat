@echo off
title FechaPix — Servidor Local
cd /d "%~dp0"
echo ===================================================
echo   FechaPix — Iniciando servidor em http://localhost:3001
echo ===================================================
if not exist "node_modules" (
  echo Instalando dependencias...
  call npm install
)
if not exist "dist" (
  echo Gerando build de producao...
  call npm run build
)
start "" http://localhost:3001
node server/index.js
pause
