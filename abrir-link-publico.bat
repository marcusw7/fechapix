@echo off
title FechaPix — Link Publico HTTPS (Cloudflare Tunnel)
cd /d "%~dp0"
echo =========================================================
echo   FechaPix — Iniciando servidor + Link Publico HTTPS
echo =========================================================
if not exist "dist" (
  call npm run build
)
start "FechaPix Server" /min cmd /c "node server/index.js"
timeout /t 2 /nobreak >nul
echo.
echo Gerando link publico HTTPS da Cloudflare...
echo Copie o link https://xxxx.trycloudflare.com abaixo e mande no WhatsApp!
echo (Deixe esta janela aberta enquanto o link estiver em uso)
echo.
"%ProgramFiles(x86)%\cloudflared\cloudflared.exe" tunnel --url http://localhost:3001
if errorlevel 1 (
  cloudflared tunnel --url http://localhost:3001
)
pause
