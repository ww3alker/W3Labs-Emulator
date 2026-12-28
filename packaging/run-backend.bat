@echo off
rem ============================================================
rem  W3Labs-EmulAI 3.0.0 - Backend Python/FastAPI (Windows) - W3 Labs
rem  Opcional: a interface funciona sem o backend. Ele oferece a API
rem  local (manifesto/validacao de BIOS so por hash, biblioteca,
rem  sync de saves, diagnostico). Requer Python 3.12+.
rem  Na PRIMEIRA vez ele baixa as dependencias (precisa de internet).
rem  ASCII puro de proposito (compatibilidade do cmd.exe).
rem ============================================================
setlocal EnableExtensions
title Backend W3Labs-EmulAI (FastAPI)

set "ROOT=%~dp0.."
set "BACKEND=%ROOT%\services\python-backend"
set "VENV=%BACKEND%\.venv"
set "PY="

echo ============================================================
echo  W3Labs-EmulAI - backend Python/FastAPI (opcional)
echo ============================================================
echo.
echo [1/4] Verificando o Python ...
where py >nul 2>&1
if not errorlevel 1 set "PY=py -3"
if defined PY goto py_ok
where python >nul 2>&1
if not errorlevel 1 set "PY=python"
if defined PY goto py_ok
echo  ERRO: Python nao encontrado no PATH.
echo  Instale o Python 3.12 ou mais novo em
echo  https://www.python.org/downloads/ marcando a opcao
echo  "Add python.exe to PATH", e rode este script de novo.
pause
exit /b 1
:py_ok
%PY% --version
echo  OK: usando "%PY%".

echo.
echo [2/4] Preparando o ambiente virtual ...
if exist "%VENV%\Scripts\python.exe" goto venv_ok
%PY% -m venv "%VENV%"
if errorlevel 1 goto falhou
echo  OK: ambiente criado em %VENV%
goto venv_done
:venv_ok
echo  OK: ambiente ja existe em %VENV%
:venv_done

echo.
echo [3/4] Instalando/atualizando as dependencias ...
echo  (primeira vez: baixa FastAPI/uvicorn/pydantic; precisa de internet)
"%VENV%\Scripts\python.exe" -m pip install --upgrade pip
if errorlevel 1 goto falhou
"%VENV%\Scripts\python.exe" -m pip install -r "%BACKEND%\requirements.txt"
if errorlevel 1 goto falhou
echo  OK: dependencias prontas.

echo.
echo [4/4] Subindo o servidor em http://127.0.0.1:8000 ...
echo  Teste no navegador: http://127.0.0.1:8000/health
echo  Endpoints: /api/v1/bios/manifest, /api/v1/bios/validate,
echo  /api/v1/library/match, /api/v1/sync/saves, /api/v1/ai/diagnose
echo  BYOB: a API so recebe hashes/metadados, nunca binario de BIOS.
echo  Para parar: Ctrl+C nesta janela.
echo.
pushd "%BACKEND%"
"%VENV%\Scripts\python.exe" -m uvicorn app.main:app --host 127.0.0.1 --port 8000
set "RC=%ERRORLEVEL%"
popd
echo.
echo  Servidor encerrado (codigo %RC%).
pause
endlocal
exit /b %RC%

:falhou
echo.
echo  ERRO: uma etapa falhou (veja a mensagem acima).
echo  Causas comuns: sem internet na primeira instalacao, Python
echo  antigo demais (minimo 3.12) ou antivirus segurando o venv.
echo.
pause
endlocal
exit /b 1
