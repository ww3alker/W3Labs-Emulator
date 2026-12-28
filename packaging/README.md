# Empacotamento — W3Labs-EmulAI 4.0.0 "Electron 3D"

## Oficial na 4.0.0: Electron (electron-builder)

O app desktop oficial é o **Electron** em [`../apps/electron/`](../apps/electron/)
(o Electron substituiu o React Native e o `.exe` via WebView2 das versões
anteriores). Para gerar instalador/portable:

```bash
cd apps/electron
npm install
npm run dist:win     # Windows x64: NSIS (Setup) + Portable -> dist-electron/
npm run dist:linux   # Linux: AppImage + .deb
```

Pré-requisitos, estrutura, segurança da ponte IPC e onde ficam os dados:
[`../apps/electron/README.md`](../apps/electron/README.md). Empacotar para
Windows a partir do Linux exige Wine — o caminho suportado é rodar
`dist:win` numa máquina Windows. Sem assinatura digital, o SmartScreen pode
avisar na primeira abertura.

## Scripts desta pasta (continuam valendo)

- `build-core.bat`/`.sh` — compila o core C++20 via CMake.
- `run-backend.bat`/`.sh` — sobe o backend Python/FastAPI local.
- `run-cli-exemplos.bat`/`.sh` — roda os exemplos da CLI Python.
- `W3Labs-EmulAI-inicial.sqlite` — banco inicial vazio do pacote completo
  (binário do release, fora do repositório de código).
- `make-icon.py` — gera o ícone W3 (PNG/ICO); a cópia do Electron fica em
  `apps/electron/assets/make-icon.py`.
- `README.txt` — texto puro que acompanha o pacote completo/portable.

## Legado (≤3.0.0): Neutralinojs + instalador .bat

`neutralino.config.json` e `windows/Instalar-W3Labs-EmulAI.bat` /
`Desinstalar-W3Labs-EmulAI.bat` são o empacotamento antigo (`.exe` único via
WebView2 + pastas em `%USERPROFILE%\W3Labs-EmulAI\`), mantidos apenas como
referência histórica. Na 4.0.0 quem instala é o NSIS do Electron e as
pastas de dados ficam em `%APPDATA%\W3Labs-EmulAI\data\` — veja
[`../INSTALACAO.md`](../INSTALACAO.md).

Binários (instalador, portable, zip) não ficam no repositório — só nos
assets do release.
