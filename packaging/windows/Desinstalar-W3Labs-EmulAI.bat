@echo off
rem ============================================================
rem  W3Labs-EmulAI 3.0.0 - Desinstalador (Windows) - W3 Labs
rem  - Remove os atalhos (Area de Trabalho e Menu Iniciar).
rem  - Pergunta antes de apagar o programa (.exe e guias).
rem  - PRESERVA BIOS, ROMs, Saves e States por padrao.
rem  - Apagar os dados so acontece digitando APAGAR DADOS.
rem  Texto em ASCII puro de proposito (compatibilidade do cmd.exe).
rem ============================================================
setlocal EnableExtensions
title Desinstalar W3Labs-EmulAI - W3 Labs

set "ROOT=%USERPROFILE%\W3Labs-EmulAI"

echo ============================================================
echo  W3Labs-EmulAI - Desinstalador
echo ============================================================
echo.
echo  Pasta do programa: %ROOT%
echo.
echo  Este desinstalador vai, nesta ordem:
echo    1. Remover os atalhos (Area de Trabalho e Menu Iniciar)
echo    2. Perguntar se apaga o programa (.exe e guias copiados)
echo    3. PRESERVAR suas BIOS, ROMs, Saves e States por padrao
echo.
echo  Apagar os dados e um passo separado, no final, e so acontece
echo  se voce digitar a confirmacao exata. Faca backup de Saves\
echo  antes se for apagar qualquer coisa.
echo.
choice /C SN /N /M "Continuar com a desinstalacao? [S/N] "
if errorlevel 2 goto cancelado

echo.
echo [1/3] Removendo atalhos ...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$desk = [Environment]::GetFolderPath('Desktop'); $menu = Join-Path ([Environment]::GetFolderPath('Programs')) 'W3 Labs'; Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $desk 'W3Labs-EmulAI.lnk'); Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $menu 'W3Labs-EmulAI.lnk'); if ((Test-Path $menu) -and -not (Get-ChildItem $menu)) { Remove-Item -Force -ErrorAction SilentlyContinue $menu }"
if errorlevel 1 goto atalho_warn
echo  OK: atalhos removidos.
goto atalho_done
:atalho_warn
echo  AVISO: nao consegui remover algum atalho automaticamente.
echo  Apague manualmente "W3Labs-EmulAI" da Area de Trabalho e do
echo  Menu Iniciar, pasta "W3 Labs", se ainda estiverem la.
:atalho_done

echo.
echo [2/3] Apagar o programa?
echo  Isso apaga somente:
echo    %ROOT%\W3Labs-EmulAI.exe
echo    %ROOT%\INSTALACAO.txt (se existir)
echo  Suas pastas BIOS, ROMs, Saves, States, Shaders, Cheats,
echo  Patches e Logs NAO sao tocadas neste passo.
echo  Feche o EmulAI antes, se ele estiver aberto.
echo.
choice /C SN /N /M "Apagar o programa agora? [S/N] "
if errorlevel 2 goto programa_mantido
if exist "%ROOT%\W3Labs-EmulAI.exe" del /F /Q "%ROOT%\W3Labs-EmulAI.exe"
if exist "%ROOT%\INSTALACAO.txt" del /F /Q "%ROOT%\INSTALACAO.txt"
if exist "%ROOT%\W3Labs-EmulAI.exe" goto programa_falhou
echo  OK: programa apagado. Seus dados foram preservados em:
echo    %ROOT%
goto dados
:programa_falhou
echo  AVISO: o .exe continua la - provavelmente o EmulAI esta aberto.
echo  Feche o EmulAI e rode este desinstalador de novo.
goto dados
:programa_mantido
echo  OK: programa mantido em %ROOT%\W3Labs-EmulAI.exe

:dados
echo.
echo [3/3] Apagar tambem os DADOS? (opcional e irreversivel)
echo  Isso apagaria a pasta inteira, incluindo BIOS, ROMs, Saves,
echo  States, Shaders, Cheats, Patches e Logs:
echo    %ROOT%
echo.
echo  O padrao e NAO apagar. Para preservar tudo, so aperte Enter.
echo  Para apagar de verdade, digite exatamente: APAGAR DADOS
echo.
set "CONF="
set /p "CONF=Digite APAGAR DADOS para apagar tudo, ou Enter para preservar: "
if /i "%CONF%"=="APAGAR DADOS" goto apagar_dados
echo.
echo  OK: dados preservados em %ROOT%
echo  Para reinstalar depois, rode Instalar-W3Labs-EmulAI.bat de novo;
echo  suas BIOS, ROMs e Saves serao reaproveitados.
goto fim

:apagar_dados
echo.
echo  Ultima chance: isso NAO tem volta.
choice /C SN /N /M "Tem certeza absoluta? Apagar %ROOT% inteiro? [S/N] "
if errorlevel 2 goto dados_preservados
rem Se este .bat estiver rodando de dentro da pasta apagada, o cmd
rem pode nao conseguir remover o proprio arquivo; o restante some.
rmdir /S /Q "%ROOT%"
if exist "%ROOT%" goto apagar_parcial
echo  OK: pasta %ROOT% apagada por completo.
goto fim
:apagar_parcial
echo  AVISO: sobrou algo em %ROOT% (arquivo aberto ou este .bat
echo  rodando de dentro dela). Feche os programas e apague a pasta
echo  manualmente se quiser remover o resto.
goto fim
:dados_preservados
echo  OK: nada foi apagado. Dados preservados em %ROOT%
goto fim

:cancelado
echo.
echo  Desinstalacao cancelada. Nada foi alterado.

:fim
echo.
echo  W3 Labs agradece. Ate a proxima!
echo.
pause
endlocal
exit /b 0
