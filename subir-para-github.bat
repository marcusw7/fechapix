@echo off
title FechaPix — Publicar no GitHub + Render (24h Online)
cd /d "%~dp0"
set "GH=%ProgramFiles%\GitHub CLI\gh.exe"
if not exist "%GH%" set "GH=gh"

echo ==============================================================
echo   FechaPix — Publicacao Automatica no GitHub + Render 24h
echo ==============================================================
echo.
"%GH%" auth status >nul 2>&1
if errorlevel 1 (
  echo [1/3] Fazendo login na sua conta GitHub pelo navegador...
  echo Copie o codigo de 8 digitos que aparecer abaixo e cole no site do GitHub.
  echo.
  "%GH%" auth login --web --git-protocol https --hostname github.com
  if errorlevel 1 (
    echo Falha no login do GitHub. Tente novamente.
    pause
    exit /b 1
  )
)

echo.
echo [2/3] Criando repositorio "fechapix" e enviando o codigo...
git remote get-url origin >nul 2>&1
if errorlevel 1 (
  "%GH%" repo create fechapix --public --source=. --remote=origin --push
) else (
  git push -u origin main
)

echo.
echo [3/3] Abrindo o Render para publicar 24h online...
echo No Render: clique em "New +" -> "Blueprint" -> escolha o repositorio "fechapix" -> "Apply"!
start "" https://dashboard.render.com/blueprints
echo.
echo Tudo pronto!
pause
