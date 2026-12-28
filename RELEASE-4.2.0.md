# W3Labs-EmulAI 4.2.0 "PS5 Limpo + Wikipédia" — W3 Labs

## Instalação (passo a passo)

1. Baixe **`W3Labs-EmulAI-Setup-4.2.0.exe`** aqui embaixo (Assets) —
   é o instalador para Windows 10/11 64 bits, recomendado.
   Sem instalar: **`W3Labs-EmulAI-Portatil-4.2.0.exe`** roda direto.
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
| `W3Labs-EmulAI-Setup-4.2.0.exe` | Instalador Windows (NSIS, x64) — recomendado |
| `W3Labs-EmulAI-Portatil-4.2.0.exe` | App portátil Windows (x64), sem instalar |
| `W3Labs-EmulAI.html` | Interface completa em um HTML offline |
| `W3Labs-EmulAI-Projeto-Completo.zip` | Projeto completo (monorepo, sem node_modules) |
| `INSTALACAO.md` | Guia de instalação passo a passo |
| `SHA256SUMS.txt` | Hashes SHA-256 de todos os assets acima |

Build gerado pelo workflow `.github/workflows/release-windows.yml`
(GitHub Actions, Windows): materializa os assets binários de
`assets-base64/`, compila com electron-builder (NSIS + portátil) e publica
este release.

## Novidades da 4.2.0 "PS5 Limpo + Wikipédia"

- **O mais limpo possível:** cada tela só com o essencial PS5 — barra
  superior, tiles, título grande, 1–2 pílulas + `···`. Grades duplicadas,
  filtros, textos longos e cards redundantes saíram da vista inicial e
  vivem sob demanda (menu `···` e painéis discretos). Biblioteca vazia é
  um convite único para importar. Nenhuma função removida.
- **Wikipédia:** logos, imagens e descrições de jogos, consoles,
  controles e fabricantes buscados automaticamente na API pública da
  Wikipédia (sem chave, pt → en) ao selecionar o item — imagem no
  fundo/tile com degradê PS5, descrição curta e crédito+link da fonte.
  Busca manual no menu `···` aplica a imagem ao item. Cache local,
  fallback offline para a arte própria. Imagens/textos dos
  autores/Wikimedia, licenças próprias; nada embutido no release.

## Novidades da 4.1.0

- **Todas as telas iguais à interface do PS5**, de acordo com o CSS que o
  W3 anexou (export Figma 1920×1075: Discover splash, Moving Out, Home
  Page, Apex Page, Rocket League Page), com os valores reais do arquivo
  adaptados de forma fluida para PC (1024×640 → ultrawide, sem layout
  celular):
  - Fundo tela cheia dinâmico (arte em degradê própria por
    console/fabricante selecionado, sem imagem com copyright) + overlay
    `linear-gradient(66–68deg, rgba(0,0,0,.45–.49) → transparente)`.
  - Barra superior com abas grandes (36px semibold `#FBFBFB` / light
    `#BFBFBF`, letter-spacing .005em), busca, engrenagem, avatar circular
    53px com ponto verde `#1AFF84` e **relógio real ao vivo** (light 36px).
  - Fileira de **tiles 106×106** (gap 10, radius 16, `#000016` 70%) com o
    **selecionado crescendo para ~181×179** (radius 32, transição suave) e
    o nome ao lado.
  - Título light gigante (72px em 1920, letter-spacing -.045em) +
    subtítulo; **botões pílula** (altura 78, radius 61,
    `rgba(104,104,104,.5)` / `rgba(0,0,0,.14)`, texto semibold) + botão
    circular `···` 84×78.
  - Blocos inferiores **Must see 257×128** com
    `drop-shadow(0 4px 10px rgba(0,0,0,.25))` e cards de info
    `rgba(0,0,0,.75/.43)`.
- **Por tela:** Biblioteca = Home do PS5 (tiles dos jogos/consoles, pílula
  Jogar + `···`, Must see de favoritos/recentes); Consoles com tiles dos
  24 sistemas (Ver jogos / Baixar emulador / configurar controle);
  Emuladores com tiles PCSX2/RPCS3/Xenia + card de versão/tamanho/status;
  Controles com tiles dos 17 controles e palco 3D/dinâmico sobre o fundo
  PS5, painéis de configuração em cards escuros translúcidos; BIOS,
  Saves, Ajustes e o assistente de instalação no mesmo visual.
  Navegação entre tiles por **setas do teclado e D-pad/analógico do
  controle** (Gamepad API), com foco branco visível.
- **Fonte Open Sans** oficial embutida (SIL OFL, pesos 300/400/600/700,
  subset pt-BR, offline) em todos os elementos — troca declarada: o CSS
  do W3 manda Open Sans; até a 4.0.0 era a aproximação Nokia Pure
  Headline. Logo W3Labs Gaming (avatar/splash) e IA no canto inferior
  direito mantidas. O escuro é o padrão PS5; o tema claro vira variação
  clara do mesmo layout.
- **Nada removido:** Biblioteca, download automático de PCSX2/RPCS3/Xenia
  das fontes oficiais, Consoles & Cores, BIOS BYOB com validação por
  hash, Controles dinâmicos + 14 modelos 3D, Saves & States, Ajustes,
  wizard e EmulAI online via UnoRouter (`free-auto`, sua chave só no seu
  PC) seguem reais, como na 4.0.0.

## Limites honestos

- **Sem ROM/BIOS/core incluído (BYOB)** e ainda não executa ROM/BIOS; arena
  é cena de teste declarada, frame Libretro real é a fase seguinte.
- O visual PS5 usa **arte própria em degradê** (sem imagens de jogos com
  copyright); PlayStation é marca da Sony — interface inspirada, sem
  afiliação ou endosso. Marcas/logos dos fabricantes pertencem a eles.
- Modelos 3D são procedurais originais fiéis ao layout, não CAD dos
  fabricantes; controles dinâmicos são imagens animadas, não 3D 360°.
- Instalador Windows gerado pelo GitHub Actions a partir deste código,
  sem assinatura digital (SmartScreen pode avisar na primeira abertura).
- OCR é demonstração local rotulada; IA online depende da sua chave
  UnoRouter e da cota do plano free (429/503 possíveis, com fallback local).

**W3 Labs** · W3Labs-EmulAI 4.1.0 · PS5 · Electron + Three.js + controles dinâmicos
