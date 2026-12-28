# W3Labs-EmulAI — App desktop Electron (4.0.0 "Electron 3D")

App desktop oficial do **W3Labs-EmulAI** a partir da 4.0.0. O **Electron**
substitui o app mobile React Native das versões 2.0.0/3.0.0 (removido):
a mesma interface de `apps/desktop-web/` (Biblioteca, BIOS BYOB, Consoles
& Cores, Controles 3D/vetor, Saves & States, Ajustes, EmulAI, wizard de
instalação) roda numa janela própria no Windows/Linux/macOS, com acesso
nativo a pastas de dados, diálogos de arquivo e hash local.

> **BYOB continua valendo:** nenhuma BIOS/ROM proprietária é embutida ou
> linkada. O Electron só ajuda a importar e validar (MD5/SHA-256) os
> arquivos do próprio usuário.

## Emuladores oficiais (download automático)

A tela **Emuladores** baixa e instala, com um clique, os emuladores
oficiais de PS2 (**PCSX2**), PS3 (**RPCS3**) e Xbox 360 (**Xenia**)
direto das releases oficiais no GitHub (`src/ipc/emulators.js`): resolve
a versão mais recente pela API pública, baixa com progresso e
cancelamento, confere tamanho/SHA-256, extrai ZIP/7z com o `7za`
embutido (dependência `7zip-bin`, fora do asar via `asarUnpack`) e
instala em `<dados>/Emuladores/<nome>`, com registro em
`Emuladores/registry.json` e botões Abrir/Pasta/Atualizar/Remover.
Hosts em allowlist (api.github.com, github.com, objetos de release e
domínios oficiais). Nenhum BIOS/firmware/ROM/chave é baixado.

## Pré-requisitos

- **Node.js 20+** e npm (só para desenvolver/empacotar — o usuário final
  recebe o instalador/portable pronto).
- Windows: para gerar o instalador NSIS/portable, rode o empacotamento no
  Windows (ou com Wine no Linux — não é o caminho recomendado).

## Rodar em desenvolvimento

```bash
cd apps/electron
npm install
npm start          # abre o app (renderer: ../desktop-web/index.html)
npm run dev        # idem, com DevTools (--dev)
```

DevTools também abre com `ELECTRON_DEV=1 npm start`. Sem a flag, o app de
produção não expõe DevTools pelo menu.

## Empacotar (electron-builder)

```bash
cd apps/electron
npm run dist:win     # Windows x64: instalador NSIS + portable
npm run dist:linux   # Linux: AppImage + .deb
npm run dist         # alvo do sistema atual
npm run pack         # só a pasta do app empacotado (sem instalador)
```

Saída em `apps/electron/dist-electron/`:

| Arquivo | O que é |
| --- | --- |
| `W3Labs-EmulAI-4.0.0-Setup-x64.exe` | Instalador NSIS (escolhe a pasta, cria atalhos na Área de Trabalho e no Menu Iniciar, sem exigir administrador). |
| `W3Labs-EmulAI-4.0.0-Portable-x64.exe` | Portable: roda sem instalar. |
| `W3Labs-EmulAI-4.0.0-x64.AppImage` / `.deb` | Linux. |

O renderer (`../desktop-web/`) vai como **extraResources**
(`resources/desktop-web/`), fora do asar, para os caminhos relativos dos
assets (logos, controles) funcionarem iguais ao desenvolvimento; o
`src/` + `assets/` do Electron vão no asar. `appId`:
`br.com.w3labs.emulai`.

**Assinatura/SmartScreen:** os binários não têm assinatura digital (sem
certificado de code signing), então o Windows SmartScreen pode avisar na
primeira abertura — *Mais informações → Executar assim mesmo*. É o mesmo
aviso das versões anteriores.

## Estrutura

```text
apps/electron/
  package.json        Scripts + configuração do electron-builder (build)
  src/
    main.js           Janela (1440×900, mín. 1024×640), instância única,
                      menu pt-BR, ciclo de vida, bloqueio de navegação
    preload.js        Ponte contextBridge: window.w3Electron
    ipc/
      index.js        Registro central dos handlers + allowlist de pastas
      paths.js        Pastas de dados (userData/data/…)
      dialogs.js      Diálogos nativos BIOS/ROMs/pasta (filtros do projeto)
      files.js        hashFile (MD5+SHA-256 streaming) e listFolder
      registry.js     Registry JSON atômico em userData
      shell.js        openDataFolder/openExternal validados
      emulators.js    Download oficial PCSX2/RPCS3/Xenia com progresso
      ai.js           EmulAI online UnoRouter (free-auto, streaming SSE);
  assets/
    icon.png/.ico     Ícone W3 verde-limão→azul (ver assets/README.md)
    make-icon.py      Regenera os ícones (Python + Pillow)
```

## Segurança

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`,
  `webSecurity` padrão (ligado); renderer carregado via `file://` local.
- O renderer **não** recebe `fs`, `shell` nem `ipcRenderer` crus — só a
  API mínima `window.w3Electron` do preload.
- Validações no processo principal: `openDataFolder` só aceita as
  subpastas conhecidas; `listFolder` só dentro das pastas de dados ou de
  pasta escolhida num diálogo nativo na sessão; `hashFile` só arquivo
  regular existente; `openExternal` só `http`/`https`; registry só objeto
  JSON até 5 MiB, gravado atomicamente (tmp + rename).
- **Chave da UnoRouter:** nunca está no código. Entra em Ajustes → IA
  UnoRouter e fica criptografada com `safeStorage` no userData (ou na
  variável `UNOROUTER_API_KEY`, com prioridade); o renderer só recebe
  status configurada/não e os chunks da resposta — nunca a chave. Base
  fixa `https://api.unorouter.com/v1`, modelo padrão `free-auto`.
- Links externos abrem no navegador padrão; navegação para fora do
  arquivo local é bloqueada. Instância única (segunda abertura foca a
  janela existente).

## Onde ficam os dados

Raiz: `<userData>/data/` — criada na primeira abertura:

- **Windows:** `%APPDATA%\W3Labs-EmulAI\data\`
  (ex.: `C:\Users\SeuNome\AppData\Roaming\W3Labs-EmulAI\data\`)
- **Linux:** `~/.config/W3Labs-EmulAI/data/`
- **macOS:** `~/Library/Application Support/W3Labs-EmulAI/data/`

Subpastas: `BIOS`, `ROMs`, `Saves`, `States`, `Shaders`, `Cheats`,
`Patches`, `Logs`. O registry de metadados fica em
`<userData>/registry.json`. Desinstalar pelo NSIS **não apaga** esses
dados (`deleteAppDataOnUninstall: false`) — BIOS/ROMs/saves do usuário
são preservados.

## Como o renderer detecta o Electron

```js
if (window.w3Electron?.isElectron) {
  const { versions, platform } = window.w3Electron; // electron/chrome/node/app
  const paths = await window.w3Electron.ensureDataFolders();
  const bios = await window.w3Electron.pickBiosFiles();      // diálogo nativo
  const info = await window.w3Electron.hashFile(bios[0]);    // { md5, sha256, size, name }
  const registry = await window.w3Electron.readRegistry();
  window.w3Electron.onMenuAction((action) => { /* importar-bios etc. */ });
}
```

API completa: `isElectron`, `versions`, `platform`, `getDataPaths()`,
`ensureDataFolders()`, `openDataFolder(sub)`, `pickBiosFiles()`,
`pickRomFiles()`, `pickFolder()`, `hashFile(path)`, `listFolder(path)`,
`readRegistry()`, `writeRegistry(obj)`, `openExternal(url)`,
`onMenuAction(cb)` (ações: `importar-bios`, `importar-roms`,
`abrir-pasta-dados`, `sobre`, `instalacao`).

Fora do Electron (HTML standalone no navegador), `window.w3Electron` não
existe e a interface usa os fallbacks web.

## Limites honestos

- Sem assinatura digital: SmartScreen pode avisar (acima).
- O app continua **não executando ROM/BIOS** nesta versão — organiza,
  valida e diagnostica; quem roda os jogos são os cores externos do
  usuário (ver guia do usuário).
- Empacotar para Windows a partir do Linux exige Wine; o caminho
  suportado é `npm run dist:win` numa máquina Windows.
