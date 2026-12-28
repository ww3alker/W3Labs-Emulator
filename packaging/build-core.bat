@echo off
rem ============================================================
rem  W3Labs-EmulAI 3.0.0 - Compilar o core C++20 (Windows) - W3 Labs
rem  Requer: CMake 3.20+ e compilador C++ (Visual Studio Build Tools).
rem  ASCII puro de proposito (compatibilidade do cmd.exe).
rem ============================================================
setlocal EnableExtensions
title Build do core W3Labs-EmulAI

set "ROOT=%~dp0.."
set "SRC=%ROOT%\core\emulation-engine"
set "BUILD=%ROOT%\build\w3core"

echo ============================================================
echo  W3Labs-EmulAI - build do core C++20
echo ============================================================
echo.
echo [1/4] Verificando o CMake ...
where cmake >nul 2>&1
if errorlevel 1 goto sem_cmake
cmake --version | findstr /B /C:"cmake version"
echo  OK: CMake encontrado.
goto cmake_ok
:sem_cmake
echo  ERRO: cmake nao encontrado no PATH.
echo  Instale o CMake 3.20 ou mais novo em https://cmake.org/download/
echo  marcando a opcao de adicionar ao PATH, e o Visual Studio Build
echo  Tools (carga de trabalho C++). Depois rode este script de novo.
pause
exit /b 1
:cmake_ok

echo.
echo [2/4] Configurando o projeto (Release) ...
echo  Fonte : %SRC%
echo  Build : %BUILD%
cmake -S "%SRC%" -B "%BUILD%" -DCMAKE_BUILD_TYPE=Release
if errorlevel 1 goto falhou

echo.
echo [3/4] Compilando a biblioteca w3core e os testes ...
cmake --build "%BUILD%" --config Release
if errorlevel 1 goto falhou

echo.
echo [4/4] Rodando os testes do core ...
set "TEST_EXE="
if exist "%BUILD%\Release\w3_core_tests.exe" set "TEST_EXE=%BUILD%\Release\w3_core_tests.exe"
if exist "%BUILD%\w3_core_tests.exe" set "TEST_EXE=%BUILD%\w3_core_tests.exe"
if defined TEST_EXE goto rodar_teste
echo  AVISO: w3_core_tests.exe nao encontrado; tentando via ctest ...
ctest --test-dir "%BUILD%" -C Release --output-on-failure
if errorlevel 1 goto falhou
goto sucesso
:rodar_teste
"%TEST_EXE%"
if errorlevel 1 goto falhou

:sucesso
echo.
echo ============================================================
echo  Build concluido com sucesso!
echo  Biblioteca e testes em: %BUILD%
echo  O core valida BIOS BYOB por hash e carrega cores Libretro
echo  externos; nenhuma BIOS/ROM acompanha o projeto.
echo ============================================================
echo.
pause
endlocal
exit /b 0

:falhou
echo.
echo  ERRO: uma etapa do build falhou (veja a mensagem acima).
echo  Causas comuns: sem compilador C++ instalado, CMake antigo
echo  demais (minimo 3.20) ou pasta build de outra configuracao
echo  (apague %BUILD% e rode de novo).
echo.
pause
endlocal
exit /b 1
