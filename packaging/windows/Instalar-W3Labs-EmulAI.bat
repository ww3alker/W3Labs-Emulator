@echo off
rem ============================================================
rem  W3Labs-EmulAI 3.0.0 "Edicao Completa" - Instalador (Windows)
rem  W3 Labs - instalacao passo a passo, sem administrador.
rem  - Nao baixa nada da internet.
rem  - Nao apaga dados: BIOS, ROMs e Saves existentes ficam intactos.
rem  - Pode ser executado de novo por cima de uma instalacao atual.
rem  Texto em ASCII puro de proposito (compatibilidade do cmd.exe).
rem ============================================================
setlocal EnableExtensions
title Instalar W3Labs-EmulAI 3.0.0 - W3 Labs

set "SRC=%~dp0"
set "ROOT=%USERPROFILE%\W3Labs-EmulAI"
set "EXE_NAME=W3Labs-EmulAI.exe"
set "EXE_SRC="

echo ============================================================
echo  W3Labs-EmulAI 3.0.0 - Edicao Completa
echo  Instalador passo a passo da W3 Labs
echo ============================================================
echo.
echo  Este instalador vai:
echo    1. Procurar o %EXE_NAME% ao lado dele
echo    2. Criar a pasta %ROOT%
echo    3. Criar as pastas BIOS, ROMs, Saves, States, Shaders,
echo       Cheats, Patches e Logs
echo    4. Copiar o programa para essa pasta
echo    5. Criar atalhos na Area de Trabalho e no Menu Iniciar
echo    6. Verificar o Microsoft Edge WebView2 Runtime
echo    7. Perguntar se voce quer abrir o EmulAI agora
echo.
echo  Sem senha de administrador, sem baixar nada, sem apagar dados.
echo.
pause

echo.
echo [1/7] Procurando o %EXE_NAME% ...
if exist "%SRC%%EXE_NAME%" set "EXE_SRC=%SRC%%EXE_NAME%"
if not defined EXE_SRC if exist "%SRC%..\%EXE_NAME%" set "EXE_SRC=%SRC%..\%EXE_NAME%"
if not defined EXE_SRC if exist "%SRC%..\..\%EXE_NAME%" set "EXE_SRC=%SRC%..\..\%EXE_NAME%"
if defined EXE_SRC goto exe_ok
echo.
echo  ERRO: %EXE_NAME% nao encontrado ao lado do instalador.
echo  Extraia o zip completo primeiro e rode o instalador de dentro
echo  da pasta extraida, com o %EXE_NAME% na mesma pasta.
echo  Nada foi alterado no seu PC.
echo.
pause
exit /b 1
:exe_ok
echo  OK: encontrado em "%EXE_SRC%"

echo.
echo [2/7] Criando a pasta do programa ...
if not exist "%ROOT%" mkdir "%ROOT%"
if exist "%ROOT%" goto root_ok
echo  ERRO: nao consegui criar "%ROOT%".
echo  Verifique se o seu usuario tem permissao na pasta pessoal.
pause
exit /b 1
:root_ok
echo  OK: %ROOT%

echo.
echo [3/7] Criando as pastas de dados ...
for %%D in (BIOS ROMs Saves States Shaders Cheats Patches Logs) do (
    if not exist "%ROOT%\%%D" mkdir "%ROOT%\%%D"
    echo    - %%D
)
echo  OK: pastas prontas. Pastas que ja existiam foram mantidas.

echo.
echo [4/7] Copiando o programa ...
copy /Y "%EXE_SRC%" "%ROOT%\%EXE_NAME%" >nul
if errorlevel 1 goto copy_fail
echo  OK: %ROOT%\%EXE_NAME%
if exist "%SRC%Desinstalar-W3Labs-EmulAI.bat" copy /Y "%SRC%Desinstalar-W3Labs-EmulAI.bat" "%ROOT%\Desinstalar-W3Labs-EmulAI.bat" >nul
if exist "%SRC%INSTALACAO.txt" copy /Y "%SRC%INSTALACAO.txt" "%ROOT%\INSTALACAO.txt" >nul
if exist "%SRC%..\INSTALACAO.txt" copy /Y "%SRC%..\INSTALACAO.txt" "%ROOT%\INSTALACAO.txt" >nul
if exist "%SRC%..\..\INSTALACAO.txt" copy /Y "%SRC%..\..\INSTALACAO.txt" "%ROOT%\INSTALACAO.txt" >nul
echo  OK: desinstalador e guia copiados quando presentes ao lado.
goto copy_done
:copy_fail
echo  ERRO ao copiar o programa. Feche o EmulAI se ele estiver aberto
echo  e rode o instalador de novo. Seus dados nao foram tocados.
pause
exit /b 1
:copy_done

echo.
echo [5/7] Criando atalhos na Area de Trabalho e no Menu Iniciar ...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $exe = Join-Path $env:USERPROFILE 'W3Labs-EmulAI\W3Labs-EmulAI.exe'; $dir = Join-Path $env:USERPROFILE 'W3Labs-EmulAI'; $desk = [Environment]::GetFolderPath('Desktop'); $menu = Join-Path ([Environment]::GetFolderPath('Programs')) 'W3 Labs'; New-Item -ItemType Directory -Force -Path $menu | Out-Null; foreach ($p in @((Join-Path $desk 'W3Labs-EmulAI.lnk'), (Join-Path $menu 'W3Labs-EmulAI.lnk'))) { $s = $ws.CreateShortcut($p); $s.TargetPath = $exe; $s.WorkingDirectory = $dir; $s.Description = 'W3Labs-EmulAI 3.0.0 - W3 Labs'; $s.IconLocation = $exe + ',0'; $s.Save() }"
if errorlevel 1 goto shortcut_warn
echo  OK: atalho na Area de Trabalho criado.
echo  OK: atalho no Menu Iniciar, pasta "W3 Labs", criado.
goto shortcut_done
:shortcut_warn
echo  AVISO: nao consegui criar os atalhos automaticamente.
echo  Voce ainda pode abrir o programa direto em:
echo    %ROOT%\%EXE_NAME%
:shortcut_done

echo.
echo [6/7] Verificando o Microsoft Edge WebView2 Runtime ...
set "WEBVIEW2="
reg query "HKLM\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" /v pv >nul 2>&1
if not errorlevel 1 set "WEBVIEW2=registro HKLM"
reg query "HKCU\SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" /v pv >nul 2>&1
if not errorlevel 1 set "WEBVIEW2=registro HKCU"
if exist "%ProgramFiles(x86)%\Microsoft\EdgeWebView\Application" set "WEBVIEW2=pasta EdgeWebView"
if exist "%ProgramFiles%\Microsoft\EdgeWebView\Application" set "WEBVIEW2=pasta EdgeWebView"
if defined WEBVIEW2 goto webview_ok
echo  AVISO: WebView2 nao foi detectado neste PC.
echo  Ele ja vem no Windows 10/11 atualizados. Se a janela do EmulAI
echo  nao abrir, baixe gratis o instalador oficial da Microsoft:
echo    https://developer.microsoft.com/pt-br/microsoft-edge/webview2/
echo  Opcao recomendada: "Evergreen Bootstrapper". Depois abra o EmulAI.
echo.
choice /C SN /N /M "Abrir a pagina oficial do WebView2 agora? [S/N] "
if errorlevel 2 goto webview_done
start "" "https://developer.microsoft.com/pt-br/microsoft-edge/webview2/"
goto webview_done
:webview_ok
echo  OK: WebView2 detectado (%WEBVIEW2%).
:webview_done

echo.
echo ============================================================
echo  Instalacao concluida!
echo ============================================================
echo  Programa : %ROOT%\%EXE_NAME%
echo  Seus dados ficam em: %ROOT%
echo    BIOS\     - BIOS extraidas do SEU console (BYOB)
echo    ROMs\     - seus jogos
echo    Saves\    - saves e memory cards (faca backup!)
echo    States\   - save states
echo    Shaders\  - presets .glslp/.slangp
echo    Cheats\   - arquivos .cht
echo    Patches\  - patches .ips/.bps de traducao/mod
echo    Logs\     - registros de diagnostico
echo.
echo  Na primeira abertura o assistente de instalacao guia voce:
echo  tema, pasta de dados, BIOS, jogos e controle.
echo  Se o Windows mostrar o aviso SmartScreen, clique em
echo  "Mais informacoes" e depois "Executar assim mesmo".
echo.
echo [7/7] Abrir o W3Labs-EmulAI agora?
choice /C SN /N /M "Abrir agora? [S/N] "
if errorlevel 2 goto fim
start "" "%ROOT%\%EXE_NAME%"
echo  EmulAI aberto. Bom jogo!
:fim
echo.
pause
endlocal
exit /b 0
