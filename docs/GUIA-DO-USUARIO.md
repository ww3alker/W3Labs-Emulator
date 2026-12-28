# W3Labs-EmulAI 4.0.0 "Electron 3D" — Guia do Usuário

Guia de todas as telas do W3Labs-EmulAI, o hub de emulação da **W3 Labs**.
Instalação: veja [`../INSTALACAO.md`](../INSTALACAO.md). Histórico de
versões: [`CHANGELOG.md`](CHANGELOG.md).

> **BYOB (traga a sua BIOS):** nenhuma BIOS, firmware ou ROM é incluída,
> baixada ou linkada. Você importa arquivos do seu próprio console e dos seus
> próprios jogos; o app guarda só metadados e hashes (MD5/SHA-256).
>
> **Limite honesto:** nesta versão o EmulAI organiza biblioteca, BIOS,
> controles, saves e diagnóstico, mas **ainda não executa ROM/BIOS** — quem
> roda os jogos são os cores Libretro/standalone externos que você já usa. A
> "arena" é uma cena de teste local declarada.

## Visão geral

A partir da 4.0.0 o EmulAI é um **app desktop Electron** (Windows/Linux/
macOS) — o Electron substituiu o app mobile React Native das versões
anteriores. A interface usa **Liquid Glass** (painéis de vidro translúcidos,
animações suaves), ícones **Material Design**, tema claro/escuro, **controles
3D** interativos e funciona **offline**. A mesma interface também abre como
HTML standalone no navegador (sem os diálogos e pastas nativos do Electron).
À esquerda fica a navegação principal; no canto inferior direito, o botão
flutuante da **EmulAI**, a assistente local. As telas são:

1. Biblioteca
2. BIOS (gerenciador BYOB)
3. Consoles & Cores
4. Controles (modelos 3D interativos + desenhos 100% em vetor)
5. Saves & States
6. Ajustes / Diagnóstico
7. EmulAI (assistente local)
8. Assistente de instalação (wizard, primeira abertura)

## 1. Biblioteca

Onde seus jogos ficam organizados.

- **Importar jogos:** botão de importar (diálogo nativo do sistema no app
  Electron; menu **Arquivo → Importar ROMs…**) ou arrastar e soltar os
  arquivos dos seus dumps (cartucho/disco). O app registra título, sistema,
  região, tamanho e hashes; o arquivo continua onde você o colocou
  (recomendado: a pasta `ROMs` das pastas de dados — ver seção Electron).
- **Busca e filtros:** por título, sistema/console, região e favoritos.
- **Favoritos e recentes:** estrela para favoritar; a lista de recentes
  mostra o que você abriu por último, com tempo de jogo registrado.
- **Status da BIOS por jogo:** cada jogo indica se o sistema dele já tem BIOS
  verificada, se está em HLE ou se falta BIOS (atalho direto para a tela
  BIOS).
- **Configuração por jogo:** modo de boot (completo / fast boot / HLE),
  shader, cheats ligados, patch de tradução registrado (soft-patching: o
  patch é aplicado na carga pelo core externo, sem alterar seu arquivo
  original) e core preferido.
- **Capas e metadados:** título/ano/gênero editáveis; o match com catálogos
  (DAT No-Intro/Redump) é feito por hash, sem enviar o arquivo.
- Exemplo do formato de biblioteca exportável:
  [`../exemplos/biblioteca/exemplo-biblioteca.json`](../exemplos/biblioteca/exemplo-biblioteca.json).

## 2. BIOS — gerenciador BYOB

A tela mais importante para sistemas que exigem BIOS.

- **Importar:** escolha os arquivos extraídos do **seu** console pelo
  diálogo nativo (menu **Arquivo → Importar BIOS…**) ou arraste para a tela.
  Extensões aceitas incluem `.bin`, `.rom`, `.bios`, `.img`, `.fw` e `.keys`
  (auxiliares).
- **Validação por hash:** o app calcula **MD5 + SHA-256 localmente** (no
  Electron, no processo principal, em streaming — arquivo grande não trava a
  interface) e
  compara com o manifesto declarativo (`schemas/bios_manifest.json`, 12
  sistemas). Resultado por arquivo:
  - **Verificado** — hash e tamanho conferem (prioridade 1 do manifesto);
  - **Compatível/Alternativo** — outra região/revisão conhecida, ou só o
    tamanho confere quando o manifesto não tem hash de referência;
  - **Corrompido/Desconhecido** — hash não bate: extraia de novo do seu
    console (veja [`../exemplos/bios/README-BYOB.md`](../exemplos/bios/README-BYOB.md));
  - **Faltando** — sistema exige BIOS e nada foi importado ainda.
- **Região e padrão:** com mais de uma BIOS do mesmo sistema, defina a
  **padrão por região** (NTSC-U / NTSC-J / PAL).
- **Boot completo × fast boot × HLE:** boot completo mostra a animação do
  console; fast boot pula direto ao jogo; **HLE** (emulação de alto nível da
  BIOS) dispensa o arquivo nos sistemas que suportam, com aviso de que a
  compatibilidade pode cair. Sistemas sem HLE confiável (PlayStation 2, Sega
  Saturn, Xbox) exigem a sua BIOS.
- **Auxiliares:** arquivos como `dc_flash.bin` (Dreamcast) e
  `prod.keys`/`title.keys` (Switch) são marcados como auxiliares e não
  ocupam o lugar da BIOS principal.
- **Diagnóstico acionável:** erros têm código estável (`ERR_BIOS_MISSING`,
  `ERR_BIOS_CORRUPTED`, `ERR_BIOS_REGION_MISMATCH`...) e explicação do que
  fazer — **sem link de download**, por política BYOB.
- **Privacidade:** só nome, tamanho, região e hashes são guardados; o
  binário nunca é enviado ao backend nem sai do seu PC.

## 3. Consoles & Cores

Catálogo dos sistemas suportados, agrupados por fabricante, com os logos dos
consoles (veja a nota de marcas no fim deste guia).

- **Fabricantes:** **Xbox** (Microsoft), **PlayStation** (Sony),
  **Nintendo** e **SEGA**, além de arcade e outros clássicos. Cada console
  mostra logo, nome, se exige BIOS, status da sua BIOS e o core recomendado.
- **Cores por sistema:** mais de um core Libretro pode atender o mesmo
  sistema; você alterna o core preferido por console ou por jogo. Cores
  pesados (PlayStation 3, Xbox 360, Switch) são indicados como
  externos/standalone.
- **Recursos por core:** compactados/streaming, multi-CD, soft-patching e
  configuração por jogo aparecem como capacidades declaradas de cada core.
- **Arena de teste:** cena local declarada para testar controles, shaders e
  sessão (rewind, fast-forward, slow-motion, troca de disco) — não é um jogo
  rodando; é o palco de testes desta versão.

## 4. Controles — modelos 3D + desenhos em vetor

Na 4.0.0 cada controle aparece também como **modelo 3D interativo**:
arraste para girar, role/pince para zoom e veja botões, sticks e gatilhos
acenderem ao vivo com o controle físico conectado. Os 8 modelos seguem
disponíveis como **desenhos vetoriais interativos** (SVG), fiéis ao layout
real: Xbox Series (branco), Xbox 360, DualSense, DualShock 4, DualShock 2,
PlayStation 1 Original (sem analógicos), GameSir G8 e GameSir X2.

- **Ao vivo:** cada botão, stick, D-pad e gatilho do desenho **acende**
  quando você aperta no teclado ou no controle físico conectado (Gamepad
  API). Conecte por USB ou Bluetooth e aperte qualquer botão com a janela em
  foco.
- **Perfis 1–4 por controle:** quatro configurações completas por modelo
  (ex.: corrida, FPS, retro, luta), trocáveis na hora ou pela EmulAI
  ("perfil corrida").
- **Luzes:** presets de cor, brilho e velocidade do brilho ao redor do
  controle (verde, azul, rosa, âmbar, violeta, arco-íris, branco, vermelho).
- **Taxa de relatório:** 250 / 500 / 1000 Hz.
- **Movimento e gatilhos:** sensibilidade, curva e ponto de atuação dos
  gatilhos analógicos.
- **Sticks:** zona morta, anti-zona-morta e **gráfico Entrada/Saída ao vivo**
  (curva de resposta desenhada em canvas enquanto você move o stick).
- **Botões:** remapeamento completo com **camada Shift** (segurar um botão
  muda a função dos outros).
- **Controle virtual touch:** editor do controle na tela para celular/tablet
  (posição, tamanho e transparência dos botões).
- **Calibração e vibração:** teste de vibração e calibração guiada dos
  sticks/gatilhos (ou peça "vibra" / "calibra" à EmulAI).
- Formato de perfil exportável:
  [`../exemplos/perfis-controle/perfil-exemplo.json`](../exemplos/perfis-controle/perfil-exemplo.json).

## 5. Saves & States

- **Save states:** 10 slots manuais + **autosave**, com miniatura, data/hora
  e jogo de origem. Guarde estados antes de chefes em slots alternados —
  autosave não substitui slot manual.
- **Saves de bateria/SRAM e memory cards:** listados por jogo/sistema, com
  tamanho e hash; ficam na pasta `Saves\` (faça backup dela).
- **Cheats:** arquivos `.cht` por jogo, ligar/desligar por código. Exemplo
  comentado em [`../exemplos/cheats/exemplo.cht`](../exemplos/cheats/exemplo.cht).
- **Shaders:** presets **CRT, Scanlines, LCD e xBRZ** com prévia ao vivo.
  Presets de exemplo comentados em
  [`../exemplos/shaders/`](../exemplos/shaders/) (`.glslp`/`.slangp` +
  passes `.glsl`).
- **Sessão:** rewind, fast-forward e slow-motion na arena de teste; troca de
  disco (multi-CD) registrada por jogo.
- **Sync (backend opcional):** com o backend Python rodando, saves podem ser
  sincronizados com controle de conflito (ETag/409) — nunca sobrescreve sem
  avisar.

## 6. Ajustes / Diagnóstico

- **Aparência:** tema claro/escuro, intensidade do Liquid Glass, animações
  (respeita "reduzir movimento" do sistema).
- **Pastas e dados:** onde ficam BIOS/ROMs/Saves/States/Shaders/Cheats/
  Patches/Logs e como fazer backup (veja o Passo 5 da instalação).
- **Diagnóstico:** estado real do app — jogos na biblioteca, BIOS faltando
  por sistema, controle atual/perfil/taxa/zona morta, shader e cheats
  ligados — e o **log de eventos** (`INFO_*`, `ERR_BIOS_*`) para entender
  qualquer falha de boot.
- **Refazer o assistente:** reabre o wizard da primeira abertura.
- **Sobre:** versão (4.0.0), política BYOB, limites honestos e créditos.

## 7. EmulAI — assistente local

Botão flutuante no **canto inferior direito**. É uma IA **local, de comandos
e regras em pt-BR, offline** — não é um modelo online e não envia nada para
a internet. Ela **executa de verdade no app** e responde a partir do seu
estado real. Exemplos de comandos:

| Você digita | O que acontece |
| --- | --- |
| `diagnóstico` / `status` | Resumo real: biblioteca, BIOS faltando, controle/perfil/taxa, shader, cheats — e o próximo passo sugerido. |
| `otimiza` | Ajusta zona morta, anti-zona-morta, taxa (1000 Hz) e gatilho do perfil atual. |
| `perfil corrida` / `perfil FPS` / `perfil retro` / `perfil luta` | Aplica o perfil ideal daquele gênero no controle atual. |
| `luz arco-íris` (ou verde, azul, rosa, âmbar, violeta, branco, vermelho) | Muda as luzes do controle. |
| `zona morta 8` | Define a zona morta dos sticks para 8%. |
| `taxa 250` / `taxa 500` / `taxa 1000` | Define a taxa de relatório. |
| `vibra` | Testa a vibração do controle conectado. |
| `calibra` | Inicia a calibração guiada. |
| `controle dualsense` / `controle xbox` / `console ps2` | Troca o modelo de controle exibido / abre o console citado. |
| `qual controle no PS2` | Recomenda o controle certo para aquele sistema. |
| `organiza minha biblioteca` | Favorita recentes e sugere organização. |
| `BIOS faltando` | Lista os sistemas da sua biblioteca ainda sem BIOS. |
| `captura a arena` / `analisa a cena` | Captura a cena de teste e analisa cores/brilho localmente. |
| `guia tático` | Dicas gerais por gênero (plataforma, luta, RPG, corrida). |
| `ajuda` | Lista os comandos que ela executa. |

**OCR/tradução:** é uma **demonstração local rotulada** nesta versão — ela
analisa a cena capturada (cores/brilho), mas **não faz OCR de verdade** e diz
isso na resposta, em vez de fingir leitura de texto.

## 8. Assistente de instalação (wizard)

Na **primeira abertura** (e depois, em Ajustes → Refazer o assistente), o
wizard guia você etapa por etapa — pode avançar, voltar ou pular:

1. **Boas-vindas** — o que é o EmulAI e o aviso BYOB;
2. **Tema e aparência** — claro/escuro e Liquid Glass;
3. **Pasta de dados** — confirma BIOS/ROMs/Saves/States/Shaders/Cheats/
   Patches/Logs;
4. **Importar BIOS (opcional)** — validação por hash na hora;
5. **Importar jogos (opcional)** — seus dumps entram na Biblioteca;
6. **Controle** — conectar (USB/Bluetooth) e testar no modelo 3D/vetor;
7. **Concluir** — resumo do detectado e entrada na Biblioteca.

Pular etapas não quebra nada: BIOS, Biblioteca e Controles fazem o mesmo
depois, a qualquer momento.

## App Electron e pastas de dados (4.0.0)

No app desktop, o menu nativo **Arquivo** traz **Importar BIOS…**,
**Importar ROMs…**, **Abrir pasta de dados** e **Sair**; **Exibir** traz
recarregar, zoom e tela cheia (F11); **Ajuda** traz o guia de instalação e
o Sobre. Importar usa o **diálogo nativo** do sistema operacional e o hash
MD5/SHA-256 é calculado localmente pelo Electron.

As pastas de dados são reais e criadas na primeira abertura:

- **Windows:** `%APPDATA%\W3Labs-EmulAI\data\` com `BIOS`, `ROMs`, `Saves`,
  `States`, `Shaders`, `Cheats`, `Patches` e `Logs`; o registro de
  metadados fica em `%APPDATA%\W3Labs-EmulAI\registry.json`.
- **Linux:** `~/.config/W3Labs-EmulAI/data/` · **macOS:**
  `~/Library/Application Support/W3Labs-EmulAI/data/`.

Desinstalar o programa **não apaga** essas pastas. Faça backup de
`Saves`/`States`. Instalação passo a passo (NSIS/portable, SmartScreen):
[`../INSTALACAO.md`](../INSTALACAO.md). Para desenvolvedores (rodar e
empacotar): [`../apps/electron/README.md`](../apps/electron/README.md).

## Nota sobre marcas e logos

**Xbox** é marca da Microsoft; **PlayStation**, DualSense e DualShock são
marcas da Sony Interactive Entertainment; **Nintendo**, Game Boy, Nintendo
DS/3DS, GameCube, Wii e Switch são marcas da Nintendo; **SEGA**, Mega Drive,
Saturn e Dreamcast são marcas da SEGA; **GameSir** é marca da GameSir. Os
logos dos fabricantes/consoles exibidos no pacote completo são usados apenas
para **identificar** os sistemas e controles compatíveis (uso nominativo),
sem afiliação, patrocínio ou endosso dos fabricantes. O W3Labs-EmulAI é um
produto da **W3 Labs**, sem vínculo com essas empresas. Os controles são
ilustrações vetoriais originais fiéis ao layout real. Nenhuma BIOS, firmware
ou ROM dos fabricantes acompanha o produto (política BYOB).

---

**W3 Labs** · W3Labs-EmulAI 4.0.0 "Electron 3D" ·
[Instalação](../INSTALACAO.md) · [Changelog](CHANGELOG.md) ·
[README](../README.md)
