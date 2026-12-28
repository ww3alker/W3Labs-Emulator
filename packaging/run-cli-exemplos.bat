@echo off
rem ============================================================
rem  W3Labs-EmulAI 3.0.0 - Exemplos da CLI Python (Windows) - W3 Labs
rem  Roda, com dados de exemplo/sinteticos (nada proprietario):
rem    1. QA headless (valida o manifesto de BIOS)
rem    2. Auditoria de BIOS na pasta de exemplos (BYOB)
rem    3. Patcher IPS num arquivinho sintetico criado na hora
rem  Requer apenas Python 3.12+ (a CLI usa so a biblioteca padrao).
rem  ASCII puro de proposito (compatibilidade do cmd.exe).
rem ============================================================
setlocal EnableExtensions
title Exemplos da CLI W3Labs-EmulAI

set "ROOT=%~dp0.."
set "CLI=%ROOT%\tools\python-cli"
set "PY="

echo ============================================================
echo  W3Labs-EmulAI - exemplos da CLI (audit / patcher / QA)
echo ============================================================
echo.
echo [0/3] Verificando o Python ...
where py >nul 2>&1
if not errorlevel 1 set "PY=py -3"
if defined PY goto py_ok
where python >nul 2>&1
if not errorlevel 1 set "PY=python"
if defined PY goto py_ok
echo  ERRO: Python nao encontrado no PATH.
echo  Instale o Python 3.12+ em https://www.python.org/downloads/
echo  marcando "Add python.exe to PATH", e rode de novo.
pause
exit /b 1
:py_ok
%PY% --version
echo  OK: usando "%PY%". Nada sera baixado; a CLI e so stdlib.

echo.
echo [1/3] QA headless: valida schemas\bios_manifest.json ...
%PY% "%CLI%\w3_headless_qa.py"
if errorlevel 1 goto qa_falhou
echo  OK: manifesto valido.
goto qa_done
:qa_falhou
echo  AVISO: o QA retornou erro (veja acima). O manifesto pode ter
echo  sido editado; confira schemas\bios_manifest.json.
:qa_done

echo.
echo [2/3] Auditoria de BIOS (BYOB) na pasta de exemplos ...
echo  Comando equivalente para a SUA pasta de BIOS:
echo    %PY% tools\python-cli\w3_bios_audit.py "%USERPROFILE%\W3Labs-EmulAI\BIOS"
echo  Aqui rodamos em exemplos\bios, que so tem o guia BYOB (nenhuma
echo  BIOS de verdade acompanha o pacote), entao o resultado esperado
echo  e "no BIOS candidates found" com codigo de saida 1. Isso e o
echo  comportamento correto, nao um erro da ferramenta.
echo.
%PY% "%CLI%\w3_bios_audit.py" "%ROOT%\exemplos\bios"
echo  (codigo de saida da auditoria: %ERRORLEVEL% - esperado 1 aqui)

echo.
echo [3/3] Patcher IPS com dados sinteticos (nenhum jogo real) ...
set "DEMO=%TEMP%\w3labs-emulai-cli-exemplo"
if not exist "%DEMO%" mkdir "%DEMO%"
echo  Criando jogo-exemplo.rom e traducao-exemplo.ips em %DEMO% ...
%PY% -c "open(r'%DEMO%\jogo-exemplo.rom','wb').write(b'W3LABS-EXEMPLO-0000000000'); open(r'%DEMO%\traducao-exemplo.ips','wb').write(b'PATCH'+bytes([0,0,15,0,2])+b'PT'+b'EOF')"
if errorlevel 1 goto demo_falhou
echo  Original : 
type "%DEMO%\jogo-exemplo.rom"
echo.
echo  Aplicando o patch (troca os zeros iniciais por PT) ...
%PY% "%CLI%\w3_patcher.py" "%DEMO%\jogo-exemplo.rom" "%DEMO%\traducao-exemplo.ips" "%DEMO%\jogo-exemplo-pt.rom"
if errorlevel 1 goto demo_falhou
echo  Resultado: 
type "%DEMO%\jogo-exemplo-pt.rom"
echo.
echo  OK: soft/hard-patching explicado em exemplos\patches\README.md
echo  Para o seu jogo: %PY% tools\python-cli\w3_patcher.py jogo.rom traducao.ips jogo-pt.rom
goto fim
:demo_falhou
echo  ERRO no exemplo do patcher (veja acima).

:fim
echo.
echo ============================================================
echo  Exemplos concluidos. Ferramentas em tools\python-cli\:
echo    w3_bios_audit.py   - audita sua pasta de BIOS por hash
echo    w3_patcher.py      - aplica patch IPS/BPS gerando arquivo novo
echo    w3_disc_compress.py- comprime disco via chdman externo
echo    w3_headless_qa.py  - valida o manifesto de BIOS
echo ============================================================
echo.
pause
endlocal
exit /b 0
