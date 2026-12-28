# W3Labs-EmulAI 4.0.0 "W3Labs Gaming · Electron 3D" — W3 Labs

## Instalação (passo a passo)

1. Baixe **`W3Labs-EmulAI-Setup-4.0.0.exe`** aqui embaixo (Assets) —
   é o instalador para Windows 10/11 64 bits, recomendado.
   Sem instalar: **`W3Labs-EmulAI-Portatil-4.0.0.exe`** roda direto.
   Só testar no navegador: **`W3Labs-EmulAI.html`** (offline, um arquivo).
2. Dê dois cliques no Setup. Se o **SmartScreen** avisar (app sem
   assinatura digital): **Mais informações → Executar assim mesmo**.
3. Escolha a pasta (o padrão serve) e clique em **Instalar** — não pede
   administrador. Ele cria atalhos na Área de Trabalho e no Menu Iniciar.
4. Abra o **W3Labs-EmulAI**: a abertura limpa W3Labs Gaming aparece e o
   **assistente de instalação** guia a primeira abertura (tema, pastas de
   dados, importar BIOS, importar jogos, controle) — dá para pular e
   refazer depois em Ajustes.
5. Importe **sua BIOS** (extraída do seu console — BYOB, nenhuma BIOS
   acompanha o app) e **seus jogos** na Biblioteca. Na tela **Emuladores**,
   baixe PCSX2/RPCS3/Xenia das fontes oficiais com um clique. Para a IA
   online, cole sua chave da UnoRouter em **Ajustes → IA UnoRouter**
   (fica criptografada só no seu PC; nenhuma chave acompanha o release).

Guia completo: `INSTALACAO.md` (também nos Assets).

## Assets deste release

| Arquivo | O que é |
| --- | --- |
| `W3Labs-EmulAI-Setup-4.0.0.exe` | Instalador Windows (NSIS, x64) — recomendado |
| `W3Labs-EmulAI-Portatil-4.0.0.exe` | App portátil Windows (x64), sem instalar |
| `W3Labs-EmulAI.html` | Interface completa em um HTML offline |
| `W3Labs-EmulAI-Projeto-Completo.zip` | Projeto completo (monorepo, sem node_modules) |
| `INSTALACAO.md` | Guia de instalação passo a passo |
| `SHA256SUMS.txt` | Hashes SHA-256 de todos os assets acima |

Build gerado pelo workflow `.github/workflows/release-windows.yml`
(GitHub Actions, Windows): materializa os assets binários de
`assets-base64/`, compila com electron-builder (NSIS + portátil) e publica
este release.

## Novidades da 4.0.0

- **EmulAI online via UnoRouter (modelo `free-auto`):** comandos continuam
  executando localmente no app; perguntas livres vão para
  `https://api.unorouter.com/v1/chat/completions` com streaming, histórico
  e contexto do estado do app (tela, controle, BIOS prontas, emuladores
  instalados). **Nenhuma chave acompanha o projeto:** cole a sua em
  **Ajustes → IA UnoRouter** (no Electron fica criptografada neste PC com
  safeStorage e nunca é exibida de volta; no navegador fica só no
  localStorage do aparelho) ou defina a variável de ambiente
  `UNOROUTER_API_KEY` (veja `.env.example`; ela tem prioridade). Modelo
  configurável em Ajustes, padrão `free-auto`. Plano free pode oscilar
  (429/503): a EmulAI avisa e cai para os comandos locais.

- **Só para PC, tudo responsivo:** layout de celular removido (inclusive o
  editor de controle virtual touch). A interface é desktop e responsiva
  para janelas/monitores de PC — testada em 1024×640 (janela mínima do
  Electron), 1280×720, 1366×768, 1440×900, 1600×900, 1920×1080,
  2560×1440 e ultrawide 3440×1440, sem overflow horizontal; em janela
  estreita os painéis empilham de forma usável, com o rail à esquerda.
- **Download automático de emuladores (PS2/PS3/Xbox 360):** nova tela
  **Emuladores** com PCSX2, RPCS3 e Xenia. No app Electron, um clique
  resolve a release oficial mais recente (API pública do GitHub:
  `PCSX2/pcsx2`, `RPCS3/rpcs3-binaries-win`,
  `xenia-project/release-builds-windows`), baixa com progresso
  (bytes/%/velocidade, cancelável), confere tamanho + SHA-256, extrai
  ZIP/7z (7za embutido) e instala em `Emuladores/<nome>` na pasta de
  dados, com Abrir/Pasta/Atualizar/Remover e registro de versão/data.
  Allowlist de hosts oficiais; **nenhum BIOS/firmware/ROM/chave é
  baixado** (BIOS do PS2 e firmware do PS3 são do usuário — BYOB; Xenia
  não requer BIOS). No navegador/standalone, os cards mostram a versão
  oficial e abrem a página oficial. Consoles/Biblioteca de PS2/PS3/Xbox
  360 apontam para o emulador; a EmulAI entende “baixa o emulador de
  PS2/PS3/Xbox 360” e “atualiza emuladores”.
- **Animação de entrada limpa:** abertura W3Labs Gaming de ~1,7 s, sem
  picuinhas — fundo roxo discreto, só a logo do W3 no centro entrando
  com fade + escala leve e "W3Labs-EmulAI" em fade suave abaixo, com
  fade-out limpo para a Biblioteca. Pulável com clique/tecla, respeita
  `prefers-reduced-motion`, tem liga/desliga e "Rever animação de
  entrada" em Ajustes.

- **Identidade W3Labs Gaming:** a logo roxa **W3LABS Gaming** (imagem exata
  do W3) vira a cara do app — splash de abertura, rail, topbar com selo
  GAMING, assistente de instalação, Ajustes/Sobre, favicon e ícone do
  Electron (PNG 16–512 + `.ico` multi-tamanho gerados dela); aurora/vidro
  ganham o roxo/violeta da logo.
- **Controles dinâmicos (suas imagens como dinâmicas):** Xbox Preto,
  DualSense e GameSir Laranja — imagens estáticas do W3 recortadas do fundo
  e animadas: inclinação 3D seguindo o mouse (perspectiva + parallax +
  brilho especular), flutuação suave, sombra dinâmica, hotspots sobre os
  botões reais da imagem que acendem e "apertam" com clique, teclado e
  Gamepad API ao vivo, analógicos com indicador de movimento, gatilhos/
  bumpers como selos clicáveis no topo e glow pelos presets de Luzes.
  Seção **Dinâmicos** no seletor (ao lado dos 14 modelos 3D), etapa de
  controle do wizard e vitrine girando na Biblioteca (pausa no hover).
- **Fonte Nokia Pure Headline em todos os elementos** (títulos, botões,
  menus, painéis, inputs, IA, wizard, toasts), embutida localmente para
  funcionar offline no standalone/Electron. Declaração honesta: a Nokia
  Pure Headline oficial é proprietária da Nokia; os arquivos embutidos são
  a aproximação livre mais fiel disponível (Fira Sans humanista, SIL OFL,
  pesos 400/600/700/800), nomeada na pilha como "Nokia Pure Headline" —
  não é a fonte oficial exata.

- **Electron substitui o React Native:** app desktop oficial em
  `apps/electron/` (main/preload/IPC seguros, instância única, menu pt-BR,
  diálogos nativos de importar BIOS/ROMs, pastas reais de dados, hash
  MD5/SHA-256 no processo principal). Empacotamento configurado com
  electron-builder: **NSIS + portable** no Windows, AppImage/.deb no Linux.
  O app mobile React Native (`apps/mobile/`) foi removido do monorepo.
- **Controles totalmente 3D:** 14 modelos procedurais Three.js interativos —
  GameSir Cyclone branco/dourado (anéis vermelhos, D-pad dourado, luz
  verde-limão), GameSir G8/X2 telescópicos com celular 3D, Xbox Series/360,
  DualSense, DualShock 4/2, PS1 Original sem analógicos, Nintendo Pro,
  SNES Pad, Joy-Con (par), SEGA Genesis 6 botões e Dreamcast com VMU.
  Arraste gira (inércia), scroll zoom, clique aperta o botão 3D, analógicos
  inclinam, gatilhos afundam, luzes/presets mudam o emissivo, rotação
  automática e vista frontal. Teclado e controle real (Gamepad API) movem o
  modelo ao vivo. Seletor agrupado por fabricante com as logos.
- Assistente de instalação com etapa de controle em 3D e pastas reais no
  Electron; Biblioteca, BIOS BYOB, Consoles & Cores, Saves e EmulAI local
  seguem como na 3.0.0.

## Como rodar (desenvolvimento)

```bash
cd apps/electron
npm install
npm start          # abre o app desktop
npm run dist:win   # gera instalador NSIS + portable (Windows)
npm run dist:linux # gera AppImage/.deb (Linux)
```

Sem Electron, o `W3Labs-EmulAI.html` standalone abre a mesma interface no
navegador (Three.js embutido, offline).

## Limites honestos

- **Sem ROM/BIOS/core incluído (BYOB)** e ainda não executa ROM/BIOS; arena
  é cena de teste declarada, frame Libretro real é a fase seguinte.
- Modelos 3D são procedurais originais fiéis ao layout, não CAD dos
  fabricantes; marcas/logos pertencem aos fabricantes.
- Instalador Windows gerado pelo GitHub Actions a partir deste código,
  sem assinatura digital (SmartScreen pode avisar na primeira abertura);
  Electron validado rodando no Linux (v31.7.7).
- OCR é demonstração local rotulada; IA online depende da sua chave
  UnoRouter e da cota do plano free (429/503 possíveis, com fallback local).

**W3 Labs** · W3Labs-EmulAI 4.0.0 · W3Labs Gaming · Electron + Three.js + controles dinâmicos
