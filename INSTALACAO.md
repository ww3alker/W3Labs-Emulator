# W3Labs-EmulAI 3.0.0 "Edição Completa" — Instalação passo a passo

Guia completo de instalação no **Windows 10/11 (64 bits)**, em português.
Não precisa ser administrador, não precisa compilar nada e o instalador
**não baixa nada da internet** e **não apaga seus dados**.

> **BYOB (Bring Your Own BIOS — traga a sua):** o W3Labs-EmulAI **não inclui
> nem baixa** BIOS, firmware ou ROM de nenhum console. Você importa os
> arquivos extraídos do **seu próprio console** e dos **seus próprios jogos**;
> o programa só confere nome, tamanho, região e hashes (MD5/SHA-256) contra o
> manifesto. Veja [`exemplos/bios/README-BYOB.md`](exemplos/bios/README-BYOB.md).

---

## Passo 1 — Escolha qual arquivo baixar

| Arquivo | Para quem | O que tem dentro |
| --- | --- | --- |
| **`W3Labs-EmulAI-3.0.0-Completo.zip`** | **Quase todo mundo (recomendado)** | O programa (`.exe`), o instalador passo a passo, este guia, o guia do usuário, exemplos (cheats, shaders, perfis), scripts e o banco SQLite inicial vazio. É a "Edição Completa". |
| `W3Labs-EmulAI.exe` (solto) | Quem só quer abrir rápido, sem instalar | Executável único e portátil, recursos embutidos. Não cria pastas nem atalhos; os dados ficam salvos localmente pelo próprio app. |
| `W3Labs-EmulAI.html` (solto) | Quem quer testar no navegador, ou não usa Windows | A interface completa em um único HTML, offline, sem CDN. Abra com dois cliques em qualquer navegador moderno. |
| Código-fonte do projeto (zip do repositório) | Desenvolvedores | Monorepo completo: interface web, app mobile (fonte), core C++20, backend Python/FastAPI, CLI, schemas, docs e exemplos. |

Se ficou na dúvida, baixe o **Completo.zip**.

## Passo 2 — Extraia o zip

1. Clique com o botão direito no `W3Labs-EmulAI-3.0.0-Completo.zip`.
2. Escolha **Extrair tudo...** e confirme a pasta (por exemplo, a pasta
   Downloads ou a Área de Trabalho).
3. Abra a pasta extraída. **Não execute o programa de dentro do zip** sem
   extrair — o instalador precisa dos arquivos ao lado dele.

## Passo 3 — Instale (ou rode direto, você escolhe)

### Opção A — Com o instalador passo a passo (recomendado)

1. Na pasta extraída, dê dois cliques em **`Instalar-W3Labs-EmulAI.bat`**
   (ele também fica em `packaging/windows/` no código-fonte).
2. Uma janela preta (Prompt de Comando) abre e mostra cada etapa numerada:
   - **[1/7]** procura o `W3Labs-EmulAI.exe` ao lado do instalador;
   - **[2/7]** cria a pasta do programa em `%USERPROFILE%\W3Labs-EmulAI\`
     (normalmente `C:\Users\SeuNome\W3Labs-EmulAI\`);
   - **[3/7]** cria as subpastas `BIOS`, `ROMs`, `Saves`, `States`,
     `Shaders`, `Cheats`, `Patches` e `Logs`;
   - **[4/7]** copia o `.exe` (e o desinstalador/guias, se estiverem ao lado);
   - **[5/7]** cria atalhos na **Área de Trabalho** e no **Menu Iniciar**
     (pasta "W3 Labs");
   - **[6/7]** verifica se o **Microsoft Edge WebView2 Runtime** está
     presente (veja o Passo 4);
   - **[7/7]** pergunta se você quer abrir o EmulAI agora — responda `S`
     (sim) ou `N` (não).
3. Pressione qualquer tecla para fechar a janela quando ele pedir.

O instalador **não pede senha de administrador**, **não baixa nada**,
**não apaga dados** e pode ser rodado de novo por cima de uma instalação
existente (ele só recria pastas/atalhos e recopia o `.exe`; suas BIOS, ROMs
e saves ficam intactos).

### Opção B — Sem instalar (portátil)

Dê dois cliques direto no **`W3Labs-EmulAI.exe`** na pasta extraída. Ele é um
executável único com tudo embutido. Nesse modo não são criadas as pastas do
Passo 3 nem os atalhos; biblioteca, registro de BIOS (só hashes/metadados),
perfis e configurações ficam salvos localmente pelo app. Você pode copiar o
`.exe` para um pendrive e usar em outro PC com Windows 10/11.

## Passo 4 — Aviso do SmartScreen e requisito WebView2

**SmartScreen ("O Windows protegeu o seu PC"):** como o `.exe` não tem
assinatura digital de uma certificadora comercial, o Windows pode mostrar
esse aviso na **primeira** abertura. Se você baixou o arquivo da página
oficial do projeto, clique em **Mais informações** e depois em
**Executar assim mesmo**. Nas próximas aberturas o aviso não volta.

**WebView2:** a janela do EmulAI usa o **Microsoft Edge WebView2 Runtime**,
que **já vem instalado no Windows 10 e 11 atualizados** — na maioria dos PCs
não há nada a fazer. Se o instalador avisar que ele não foi encontrado (PC
antigo ou Windows desatualizado), baixe o instalador gratuito oficial da
Microsoft em <https://developer.microsoft.com/pt-br/microsoft-edge/webview2/>
(opção "Evergreen Bootstrapper"), instale e abra o EmulAI de novo.

## Passo 5 — Conheça as pastas criadas

Depois da Opção A, em `%USERPROFILE%\W3Labs-EmulAI\` ficam:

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

> Observação honesta: nesta versão a interface guarda biblioteca, registro de
> BIOS (só hashes/metadados), perfis e configurações **localmente no app**
> (armazenamento local da janela/navegador). As pastas acima são a organização
> recomendada dos **seus arquivos** e o destino dos cores externos; nenhum
> binário de BIOS/ROM é copiado para dentro do programa nem enviado a
> servidor algum.

## Passo 6 — Primeira abertura e assistente de instalação (wizard)

1. Abra o **W3Labs-EmulAI** pelo atalho da Área de Trabalho, pelo Menu
   Iniciar (pasta "W3 Labs") ou pelo `.exe` na pasta do programa.
2. Na primeira abertura aparece o **assistente de instalação** (wizard),
   etapa por etapa. Você pode avançar, voltar ou pular e refazer depois em
   Ajustes:
   1. **Boas-vindas** — o que é o EmulAI e o aviso BYOB (sem BIOS/ROM
      incluídas);
   2. **Tema e aparência** — claro/escuro e o visual Liquid Glass;
   3. **Pasta de dados** — confirma onde ficam BIOS/ROMs/Saves (a pasta do
      Passo 5);
   4. **Importar BIOS (opcional)** — escolha os arquivos do seu console; a
      validação por hash acontece na hora (Passo 7);
   5. **Importar jogos (opcional)** — aponte seus arquivos/pasta de ROMs
      (Passo 8);
   6. **Controle** — conecte o controle e teste os botões no desenho
      vetorial (Passo 9);
   7. **Concluir** — resumo do que foi detectado e botão para entrar na
      Biblioteca.
3. Se pular alguma etapa, nada quebra: tudo pode ser feito depois nas telas
   **BIOS**, **Biblioteca** e **Controles**. O guia de cada tela está em
   [`docs/GUIA-DO-USUARIO.md`](docs/GUIA-DO-USUARIO.md).

## Passo 7 — Importe sua BIOS (BYOB)

1. Extraia a BIOS do **seu próprio console** com as ferramentas da comunidade
   daquele sistema (guia geral, sem links de download, em
   [`exemplos/bios/README-BYOB.md`](exemplos/bios/README-BYOB.md)).
2. Copie o arquivo para a pasta `BIOS\` **ou** importe direto na tela
   **BIOS** do app (botão de importar / arrastar e soltar).
3. O app calcula **MD5 + SHA-256 localmente** e classifica:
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

1. Coloque os dumps dos **seus** cartuchos/discos na pasta `ROMs\` (pode
   separar por console) ou importe na tela **Biblioteca**.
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
   desenho vetorial. Se nada acender, clique uma vez dentro da janela do app
   (o navegador só entrega o controle depois de um gesto) e tente de novo.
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
python tools\python-cli\w3_bios_audit.py "%USERPROFILE%\W3Labs-EmulAI\BIOS"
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

**Banco SQLite inicial:** o pacote completo traz
`packaging/W3Labs-EmulAI-inicial.sqlite` — um banco **vazio e real** gerado
do schema `schemas/sqlite_local_v1.sql` (5 tabelas: `bios_registry`,
`games_library`, `save_records`, `controller_profiles`, `boot_diagnostics`;
modo WAL). Ele é um **binário**: entra no zip completo do release, mas **não
é versionado no repositório de código** (o `.gitignore` bloqueia `*.sqlite`);
para regenerar, aplique o `.sql` com qualquer ferramenta SQLite. Nenhum dado
pessoal ou proprietário vai dentro dele — só a estrutura vazia.

## Passo 11 — Desinstalar

1. Dê dois cliques em **`Desinstalar-W3Labs-EmulAI.bat`** (na pasta do
   programa ou em `packaging/windows/`).
2. Ele remove os **atalhos** (Área de Trabalho e Menu Iniciar) e pergunta
   antes de apagar o **programa** (`.exe` e arquivos copiados).
3. Por padrão ele **preserva** `BIOS\`, `ROMs\`, `Saves\`, `States\` e suas
   configurações. Apagar os dados também só acontece se você **digitar
   explicitamente** a confirmação pedida na tela — faça backup de `Saves\`
   antes, porque essa parte **não tem volta**.
4. Se você usou só o `.exe` portátil (Opção B), basta apagar o arquivo.

## Problemas comuns

**O `.exe` não abre / abre e fecha na hora**
- Confirme que extraiu o zip (não rode de dentro dele) e que o Windows é
  64 bits.
- Instale/atualize o WebView2 (Passo 4) e o Windows Update.
- Antivírus pode segurar executável sem assinatura na primeira vez: libere o
  `W3Labs-EmulAI.exe` na quarentena se você baixou da fonte oficial.
- Alternativa imediata: abra o `W3Labs-EmulAI.html` no navegador.

**SmartScreen bloqueou**
- **Mais informações → Executar assim mesmo** (Passo 4). Se o botão não
  aparecer, clique com o botão direito no `.exe` → **Propriedades** → marque
  **Desbloquear** → OK, e abra de novo.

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
- Arquivos seus: `%USERPROFILE%\W3Labs-EmulAI\` (BIOS/ROMs/Saves/States/
  Shaders/Cheats/Patches/Logs), se instalou pela Opção A.
- Estado do app (biblioteca registrada, hashes de BIOS, perfis, ajustes):
  armazenamento local da janela do EmulAI/navegador, neste PC, sem conta e
  sem nuvem. Apagar os dados do site/app zera esse estado — por isso o
  backup importante é o das pastas `Saves\` e `States\`.

**Precisa de internet?**
- Para usar o EmulAI, não: ele funciona offline. Internet só para baixar o
  pacote, o WebView2 (se faltar) e as dependências do backend Python
  opcional (primeira vez).

---

**W3 Labs** · W3Labs-EmulAI 3.0.0 "Edição Completa" · Windows 64 bits ·
Guia do usuário: [`docs/GUIA-DO-USUARIO.md`](docs/GUIA-DO-USUARIO.md) ·
Histórico de versões: [`docs/CHANGELOG.md`](docs/CHANGELOG.md)
