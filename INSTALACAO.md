# W3Labs-EmulAI 4.2.0 "PS5 Limpo + Wikipédia" — Instalação passo a passo

Guia completo de instalação no **Windows 10/11 (64 bits)**, em português.
A partir da 4.0.0 o programa é um **app Electron** (substitui o app mobile
React Native e o `.exe` via WebView2 das versões anteriores): instalador
NSIS ou versão portable, com **controles 3D** e pastas de dados reais.
Não precisa ser administrador, não precisa compilar nada e o instalador
**não baixa nada da internet** e **não apaga seus dados**.

> **BYOB (Bring Your Own BIOS — traga a sua):** o W3Labs-EmulAI **não inclui
> nem baixa** BIOS, firmware ou ROM de nenhum console. Você importa os
> arquivos extraídos do **seu próprio console** e dos **seus próprios jogos**;
> o programa só confere nome, tamanho, região e hashes (MD5/SHA-256) contra o
> manifesto. Veja [`exemplos/bios/README-BYOB.md`](exemplos/bios/README-BYOB.md).

---

## Emuladores (PCSX2 · RPCS3 · Xenia)

Depois de abrir o app, a tela **Emuladores** baixa e instala automaticamente os emuladores oficiais de PS2, PS3 e Xbox 360 direto das fontes oficiais, com progresso e um clique para abrir. BIOS do PS2 e firmware do PS3 continuam sendo arquivos seus (BYOB) — nada disso é baixado.

## Passo 1 — Escolha qual arquivo baixar

| Arquivo | Para quem | O que tem dentro |
| --- | --- | --- |
| **`W3Labs-EmulAI-Setup-4.2.0.exe`** | **Quase todo mundo (recomendado)** | Instalador Electron (NSIS): instala o programa, cria atalhos na Área de Trabalho e no Menu Iniciar, sem administrador. |
| `W3Labs-EmulAI-Portatil-4.2.0.exe` | Quem só quer abrir rápido, sem instalar | Versão portable do app Electron: roda direto, sem instalar e sem criar atalhos. |
| `W3Labs-EmulAI-Projeto-Completo.zip` | Desenvolvedores / quem quer o código | Projeto completo (monorepo): interface, Electron, core C++, backend, CLI, docs, exemplos e assets — sem node_modules. |
| `W3Labs-EmulAI.html` (solto) | Quem quer testar no navegador, ou não usa Windows | A interface completa em um único HTML, offline, sem CDN. Abra com dois cliques em qualquer navegador moderno. Sem os diálogos/pastas nativos do Electron. |
| Código-fonte do projeto (zip do repositório) | Desenvolvedores | Monorepo completo: interface web, app Electron (`apps/electron/`), core C++20, backend Python/FastAPI, CLI, schemas, docs e exemplos. |

Se ficou na dúvida, baixe o **Setup** (instalador). No Linux, use o
`.AppImage` ou o `.deb` da mesma versão.

## Passo 2 — Extraia o zip

Este passo só vale para o **Projeto-Completo.zip**: clique com o botão direito nele,
escolha **Extrair tudo...**, confirme a pasta (Downloads ou Área de
Trabalho) e abra a pasta extraída. **Não execute nada de dentro do zip**
sem extrair. Se baixou o **Setup** ou o **Portátil** soltos, pule direto
para o Passo 3.

## Passo 3 — Instale (ou rode direto, você escolhe)

### Opção A — Com o instalador Electron (NSIS, recomendado)

1. Dê dois cliques em **`W3Labs-EmulAI-Setup-4.2.0.exe`**.
2. Se o SmartScreen avisar, clique em **Mais informações → Executar assim
   mesmo** (veja o Passo 4).
3. Escolha a **pasta de instalação** (o padrão serve para quase todo mundo)
   e clique em **Instalar**. Não pede senha de administrador: a instalação
   é só para o seu usuário.
4. Ao concluir, deixe marcado para **criar atalhos** (Área de Trabalho e
   Menu Iniciar) e, se quiser, **abrir o W3Labs-EmulAI agora**.

Na primeira abertura o app cria sozinho as **pastas de dados reais** em
`%APPDATA%\W3Labs-EmulAI\data\` (`BIOS`, `ROMs`, `Saves`, `States`,
`Shaders`, `Cheats`, `Patches`, `Logs` — Passo 5) e mostra o assistente de
instalação (Passo 6). Reinstalar por cima de uma versão anterior preserva
BIOS, ROMs, saves e configurações.

### Opção B — Sem instalar (portable)

Dê dois cliques direto no **`W3Labs-EmulAI-Portatil-4.2.0.exe`**. Ele
roda sem instalar e sem criar atalhos; as pastas de dados são criadas no
mesmo lugar da Opção A (`%APPDATA%\W3Labs-EmulAI\data\`), então biblioteca,
registro de BIOS (só hashes/metadados), perfis e configurações persistem
entre aberturas. Você pode copiar o portable para um pendrive e usar em
outro PC com Windows 10/11 (os dados ficam no PC onde ele rodar).

> **Vindo da 3.0.0 ou anterior?** O instalador `.bat` e o `.exe` via
> WebView2 foram aposentados. Seus arquivos em
> `%USERPROFILE%\W3Labs-EmulAI\` continuam onde estão: copie/mova o
> conteúdo de `BIOS\`, `ROMs\`, `Saves\` etc. para as pastas novas do
> Passo 5 (ou importe de novo pela interface — os hashes são recalculados
> na hora).

## Passo 4 — Aviso do SmartScreen (sem WebView2 desde a 4.0.0)

**SmartScreen ("O Windows protegeu o seu PC"):** como o instalador/portable
não tem assinatura digital de uma certificadora comercial, o Windows pode
mostrar esse aviso na **primeira** abertura. Se você baixou o arquivo da
página oficial do projeto, clique em **Mais informações** e depois em
**Executar assim mesmo**. Nas próximas aberturas o aviso não volta.

**Sem requisito extra:** o Electron embute o próprio Chromium, então a
4.0.0 **não precisa do Microsoft Edge WebView2 Runtime** (exigido até a
3.0.0) nem de navegador instalado.

## Passo 5 — Conheça as pastas criadas

Na primeira abertura (instalado ou portable), o app cria em
`%APPDATA%\W3Labs-EmulAI\data\` (normalmente
`C:\Users\SeuNome\AppData\Roaming\W3Labs-EmulAI\data\`):

| Pasta | Para quê |
| --- | --- |
| `BIOS\` | Coloque aqui as BIOS extraídas do **seu** console (BYOB). O app valida por hash; arquivo com hash diferente é marcado como corrompido/desconhecido. |
| `ROMs\` | Seus jogos (dumps dos seus cartuchos/discos). Pode organizar em subpastas por console. |
| `Saves\` | Saves de bateria/SRAM e memory cards. **Faça backup desta pasta.** |
| `States\` | Save states (slots manuais + autosave). |
| `Shaders\` | Presets de shader (`.glslp`/`.slangp`). O pacote traz exemplos em `exemplos/shaders/`. |
| `Cheats\` | Arquivos de cheat `.cht`. Exemplo em `exemplos/cheats/exemplo.cht`. |
| `Patches\` | Patches de tradução/mod (`.ips`/`.bps`) para soft-patching. Veja `exemplos/patches/README.md`. |
| `Logs\` | Registros de diagnóstico do instalador/app, úteis se algo der errado. |

> Como abrir rápido: menu **Arquivo → Abrir pasta de dados** dentro do app.
> O registro de metadados (biblioteca, hashes de BIOS, perfis) fica em
> `%APPDATA%\W3Labs-EmulAI\registry.json`, ao lado da pasta `data\`.
> Nenhum binário de BIOS/ROM é copiado para dentro do programa nem enviado
> a servidor algum — os arquivos continuam sendo seus, nas pastas acima.
> No Linux as pastas ficam em `~/.config/W3Labs-EmulAI/data/` e no macOS em
> `~/Library/Application Support/W3Labs-EmulAI/data/`.

## Passo 6 — Primeira abertura e assistente de instalação (wizard)

1. Abra o **W3Labs-EmulAI** pelo atalho da Área de Trabalho, pelo Menu
   Iniciar ou pelo portable.
2. Na primeira abertura aparece o **assistente de instalação** (wizard),
   etapa por etapa. Você pode avançar, voltar ou pular e refazer depois em
   Ajustes:
   1. **Boas-vindas** — o que é o EmulAI e o aviso BYOB (sem BIOS/ROM
      incluídas);
   2. **Tema e aparência** — claro/escuro e o visual Liquid Glass;
   3. **Pasta de dados** — confirma onde ficam BIOS/ROMs/Saves (as pastas
      reais do Passo 5, criadas pelo Electron);
   4. **Importar BIOS (opcional)** — diálogo nativo do Windows para escolher
      os arquivos do seu console; a validação por hash acontece na hora
      (Passo 7);
   5. **Importar jogos (opcional)** — diálogo nativo para apontar seus
      arquivos/pasta de ROMs (Passo 8);
   6. **Controle** — conecte o controle e teste os botões no modelo 3D e no
      desenho vetorial (Passo 9);
   7. **Concluir** — resumo do que foi detectado e botão para entrar na
      Biblioteca.
3. Se pular alguma etapa, nada quebra: tudo pode ser feito depois nas telas
   **BIOS**, **Biblioteca** e **Controles**. O guia de cada tela está em
   [`docs/GUIA-DO-USUARIO.md`](docs/GUIA-DO-USUARIO.md).

## Passo 7 — Importe sua BIOS (BYOB)

1. Extraia a BIOS do **seu próprio console** com as ferramentas da comunidade
   daquele sistema (guia geral, sem links de download, em
   [`exemplos/bios/README-BYOB.md`](exemplos/bios/README-BYOB.md)).
2. Copie o arquivo para a pasta `BIOS\` do Passo 5 **ou** importe direto na
   tela **BIOS** do app (botão de importar abre o diálogo nativo do Windows;
   arrastar e soltar também funciona). O menu **Arquivo → Importar BIOS…**
   faz o mesmo.
3. O app calcula **MD5 + SHA-256 localmente** (no processo principal do
   Electron, sem enviar o arquivo a lugar nenhum) e classifica:
   **Verificado** (hash confere com o manifesto), **Compatível/Alternativo**
   (outra região/revisão conhecida, ou só o tamanho confere) ou
   **Corrompido/Desconhecido** (hash não bate — extraia de novo).
4. Defina a BIOS **padrão por região** se tiver mais de uma. Sistemas com
   fallback **HLE** funcionam sem BIOS com aviso de compatibilidade menor;
   sistemas sem HLE confiável (ex.: PlayStation 2, Sega Saturn, Xbox)
   precisam da sua BIOS original.
5. Arquivos auxiliares (ex.: `dc_flash.bin` do Dreamcast, `prod.keys`/
   `title.keys` do Switch) são importados do mesmo jeito e marcados como
   auxiliares.

**Nunca** baixe BIOS de sites de terceiros: além de ser material protegido
dos fabricantes, arquivo adulterado é a causa nº 1 de "BIOS corrompida".

## Passo 8 — Importe seus jogos

1. Coloque os dumps dos **seus** cartuchos/discos na pasta `ROMs\` do
   Passo 5 (pode separar por console) ou importe na tela **Biblioteca**
   (diálogo nativo; menu **Arquivo → Importar ROMs…** também).
2. O app registra título, sistema, região e hashes — o arquivo continua onde
   você o colocou; nada é enviado para a internet.
3. Marque **favoritos**, veja **recentes**, confira o status da BIOS de cada
   sistema e ajuste a **configuração por jogo** (boot completo/fast/HLE,
   shader, cheats, patch de tradução registrado).
4. **Limite honesto desta versão:** o EmulAI organiza biblioteca, BIOS,
   controles, saves e diagnóstico, mas **ainda não executa ROM/BIOS** — quem
   roda os jogos são os **cores Libretro/standalone externos** que você já
   usa, e a "arena" do app é uma cena de teste local declarada. A ligação dos
   callbacks de vídeo/áudio/entrada do core é a fase seguinte (veja o
   [`README.md`](README.md), seção "Limites honestos").

## Passo 9 — Conecte um controle

1. **USB:** conecte o cabo; o Windows reconhece controles Xbox e a maioria
   dos controles modernos sem instalar nada.
2. **Bluetooth:** em **Configurações → Bluetooth e dispositivos → Adicionar
   dispositivo**, coloque o controle em modo de pareamento (ex.: segurar o
   botão de sincronizar no Xbox; Share + PS no DualSense/DualShock 4) e
   selecione-o na lista.
3. Abra a tela **Controles** do EmulAI e **aperte qualquer botão** — o app
   detecta o controle pela Gamepad API e acende o botão correspondente no
   **modelo 3D** (arraste para girar, role para zoom) e no desenho vetorial.
   Se nada acender, clique uma vez dentro da janela do app (o Chromium só
   entrega o controle depois de um gesto) e tente de novo.
4. Ajuste **perfil (1–4)**, luzes, zona morta dos sticks, gatilhos, taxa de
   relatório (250/500/1000 Hz) e remapeamento — ou peça à **EmulAI** no
   canto inferior direito: "perfil corrida", "zona morta 8", "taxa 1000".

## Passo 10 — (Opcional, desenvolvedores) Backend Python e CLI

Nada disto é necessário para usar o EmulAI. É para quem baixou o código-fonte
e quer a API local e as ferramentas de linha de comando. Requer **Python
3.12+** instalado (https://www.python.org/downloads/ — marque "Add python.exe
to PATH").

**Backend FastAPI** (manifesto/validação de BIOS só por hash, match de
biblioteca, sync de saves, diagnóstico):

```bat
packaging\run-backend.bat
```

O script cria o ambiente virtual em `services\python-backend\.venv`, instala
as dependências de `requirements.txt` (só na primeira vez; precisa de
internet nessa etapa) e sobe o servidor em `http://127.0.0.1:8000`
(teste `http://127.0.0.1:8000/health`). Feche com `Ctrl+C`.

**CLI** (auditoria de BIOS, patcher IPS/BPS, QA headless — só biblioteca
padrão do Python, sem instalar nada):

```bat
packaging\run-cli-exemplos.bat
python tools\python-cli\w3_bios_audit.py "%APPDATA%\W3Labs-EmulAI\data\BIOS"
python tools\python-cli\w3_patcher.py jogo.rom traducao.ips jogo-pt.rom
python tools\python-cli\w3_headless_qa.py
```

**Core C++20** (requer CMake 3.20+ e compilador C++ — Visual Studio Build
Tools no Windows):

```bat
packaging\build-core.bat
```

Em Linux/macOS existem os equivalentes `.sh` (`build-core.sh`,
`run-backend.sh`, `run-cli-exemplos.sh`).

**Rodar/empacotar o Electron (desenvolvedores, Node.js 20+):**

```bat
cd apps\electron
npm install
npm start
npm run dist:win
```

`dist:win` gera o instalador NSIS e o portable em
`apps\electron\dist-electron\`. Detalhes em
[`apps/electron/README.md`](apps/electron/README.md).

**Banco SQLite inicial:** o pacote completo traz
`packaging/W3Labs-EmulAI-inicial.sqlite` — um banco **vazio e real** gerado
do schema `schemas/sqlite_local_v1.sql` (5 tabelas: `bios_registry`,
`games_library`, `save_records`, `controller_profiles`, `boot_diagnostics`;
modo WAL). Ele é um **binário**: entra no zip completo do release, mas **não
é versionado no repositório de código** (o `.gitignore` bloqueia `*.sqlite`);
para regenerar, aplique o `.sql` com qualquer ferramenta SQLite. Nenhum dado
pessoal ou proprietário vai dentro dele — só a estrutura vazia.

## Passo 11 — Desinstalar

1. **Configurações → Aplicativos → Aplicativos instalados →
   W3Labs-EmulAI → Desinstalar** (ou o desinstalador no Menu Iniciar).
2. Ele remove o **programa** e os **atalhos** (Área de Trabalho e Menu
   Iniciar).
3. As **pastas de dados são preservadas**: `%APPDATA%\W3Labs-EmulAI\`
   (BIOS, ROMs, Saves, States e o registry) continua no PC para uma
   reinstalação futura. Para apagar tudo, delete essa pasta manualmente —
   faça backup de `data\Saves\` antes, porque essa parte **não tem volta**.
4. Se você usou só o portable (Opção B), basta apagar o arquivo (e a pasta
   de dados acima, se quiser).

## Problemas comuns

**O programa não abre / abre e fecha na hora**
- Confirme que o Windows é 64 bits e que baixou o Setup/Portable `x64`.
- Antivírus pode segurar executável sem assinatura na primeira vez: libere o
  instalador/portable na quarentena se você baixou da fonte oficial.
- Já existe uma janela aberta? O app é de instância única: abrir de novo só
  foca a janela existente (veja a barra de tarefas).
- Alternativa imediata: abra o `W3Labs-EmulAI.html` no navegador.

**SmartScreen bloqueou**
- **Mais informações → Executar assim mesmo** (Passo 4). Se o botão não
  aparecer, clique com o botão direito no instalador/portable →
  **Propriedades** → marque **Desbloquear** → OK, e abra de novo.

**Controle não detectado**
- Aperte um botão com a janela do EmulAI em foco (a Gamepad API exige um
  gesto); teste o controle em `joy.cpl` (Win+R → `joy.cpl`).
- Bluetooth: remova o pareamento e pareie de novo; prefira USB para testar.
- Controle genérico em modo DirectInput pode não aparecer — use o modo
  XInput se ele tiver chave seletora.

**BIOS marcada como corrompida/desconhecida**
- O hash não bate com o manifesto: arquivo de outra revisão/região, dump
  incompleto ou arquivo renomeado de outro sistema. Extraia de novo do seu
  console e confira o nome esperado em
  [`exemplos/bios/README-BYOB.md`](exemplos/bios/README-BYOB.md).
- Rode a auditoria: `python tools\python-cli\w3_bios_audit.py <pasta-da-BIOS>`
  para ver tamanho/MD5 de cada arquivo.
- Se o sistema tiver HLE, você pode seguir sem BIOS com compatibilidade
  menor; sem HLE, não há atalho — é BYOB mesmo.

**Onde ficam meus dados?**
- Arquivos seus e estado do app: `%APPDATA%\W3Labs-EmulAI\` — pastas
  `data\BIOS`, `data\ROMs`, `data\Saves`, `data\States`, `data\Shaders`,
  `data\Cheats`, `data\Patches`, `data\Logs` e o `registry.json` com
  biblioteca registrada, hashes de BIOS e perfis. Tudo neste PC, sem conta
  e sem nuvem. Menu **Arquivo → Abrir pasta de dados** abre a pasta certa.
- O backup importante é o de `data\Saves\` e `data\States\` (e das suas
  BIOS/ROMs, que são arquivos seus).

**Precisa de internet?**
- Para usar o EmulAI, não: ele funciona offline. Internet só para baixar o
  instalador/pacote e as dependências do backend Python opcional (primeira
  vez).

---

**W3 Labs** · W3Labs-EmulAI 4.2.0 "PS5 Limpo + Wikipédia" · Windows 64 bits ·
Guia do usuário: [`docs/GUIA-DO-USUARIO.md`](docs/GUIA-DO-USUARIO.md) ·
Histórico de versões: [`docs/CHANGELOG.md`](docs/CHANGELOG.md)

## EmulAI online (UnoRouter) — opcional

Os comandos da EmulAI (diagnóstico, perfis, luz, baixar emulador) funcionam
offline. Para ela responder **perguntas livres**, configure sua chave da
UnoRouter (modelo `free-auto`):

1. Abra **Ajustes → IA UnoRouter**.
2. Cole sua chave e toque em **Salvar chave** — no app Electron ela fica
   **criptografada neste PC** e nunca é exibida de volta; no navegador fica
   só no localStorage deste aparelho.
3. Toque em **Testar conexão** e pergunte algo à EmulAI (canto inferior
   direito).

Alternativa para quem prefere ambiente: defina `UNOROUTER_API_KEY` (e, se
quiser, `UNOROUTER_MODEL=free-auto`) — veja o `.env.example` do projeto.
Essa variável tem prioridade sobre a chave salva. **Nunca** coloque a chave
em código, HTML ou GitHub. O plano free pode limitar/oscilar (429/503);
nesse caso a EmulAI avisa e os comandos locais continuam funcionando.
