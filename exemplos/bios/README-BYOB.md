# BYOB — Traga a sua BIOS (guia geral) — W3Labs-EmulAI 4.0.0

**BYOB = Bring Your Own BIOS (traga a sua BIOS).** O W3Labs-EmulAI **não
inclui, não baixa e não linka** BIOS, firmware ou chaves de nenhum console —
esse material é protegido pelos fabricantes (Microsoft, Sony, Nintendo,
SEGA...). O que o programa faz é **importar o arquivo que você extraiu do seu
próprio console** e conferir nome, tamanho, região e hashes (MD5/SHA-256)
contra o manifesto declarativo `schemas/bios_manifest.json`.

Este guia explica, **em termos gerais**, como a extração costuma funcionar e
quais nomes de arquivo o manifesto espera. **Não há links de download aqui** —
nem de BIOS, nem de ROM. Se um site oferece "BIOS pronta para baixar", não é
BYOB e o arquivo ainda pode vir adulterado (causa nº 1 de "BIOS corrompida").

## Como a extração funciona, em termos gerais

Cada console tem um método próprio, criado pela comunidade de preservação.
O padrão geral é sempre o mesmo:

1. **Você precisa do console físico** (o seu) e, na maioria dos casos, de um
   meio de rodar código caseiro (homebrew) nele: um cartucho flash, um disco
   de boot, um exploit de software ou um adaptador de leitura, conforme o
   sistema.
2. **Um programa de dump** roda **no próprio console** e copia o conteúdo da
   ROM de boot/BIOS (e arquivos auxiliares, quando existem) para um cartão de
   memória, pendrive, cartão SD ou pela rede para o seu PC.
3. **Você transfere o arquivo** para o PC e confere o resultado: tamanho
   esperado e hash. Se o tamanho não bate com a tabela abaixo, o dump saiu
   incompleto — repita a extração.
4. **Importe no EmulAI** (tela BIOS ou pasta
   `%USERPROFILE%\W3Labs-EmulAI\BIOS\`). O app calcula MD5 + SHA-256
   localmente e classifica: **Verificado**, **Compatível/Alternativo** ou
   **Corrompido/Desconhecido**.
5. **Guarde um backup** do seu dump junto aos documentos do console. Se
   trocar de PC, você leva o seu arquivo — não precisa extrair de novo nem
   procurar na internet.

Exemplos do padrão por família (sem passo a passo de exploit — procure a
documentação da comunidade do seu sistema e leia as regras dela):

- **PlayStation / PlayStation 2:** dump a partir do próprio console com
  ferramenta homebrew; o arquivo sai com o nome do modelo (ex.:
  `scph5501.bin`, `SCPH-70012.bin`).
- **Game Boy Advance / Nintendo DS:** cartucho flash ou adaptador lê a BIOS
  do portátil; no DS são três arquivos (`bios7.bin`, `bios9.bin` e o
  `firmware.bin` auxiliar).
- **Sega Saturn / Dreamcast:** dump pelo próprio console; no Dreamcast são
  dois arquivos (`dc_boot.bin` + `dc_flash.bin` auxiliar).
- **Nintendo GameCube:** o IPL é opcional — sem ele o boot é direto/HLE; com
  ele, você tem a animação de abertura original.
- **Xbox (clássico):** arquivos do seu console (`mcpx_1.0.bin`,
  `Complex_4627.bin`); sem fallback HLE confiável.
- **Nintendo Switch:** as chaves (`prod.keys`, `title.keys`) são **suas e
  intransferíveis** — extraídas do seu aparelho, nunca compartilhadas. São
  auxiliares no manifesto.
- **PSP / PlayStation 3 / Xbox 360:** sem arquivo de BIOS no manifesto desta
  versão; são sistemas de core externo/standalone, indicados na tela
  Consoles & Cores.

## Nomes esperados pelo manifesto

Fonte: `schemas/bios_manifest.json` (o mesmo manifesto lido pela interface,
core C++, backend e Electron). "Exige BIOS" = o sistema não roda direito sem o
arquivo; "HLE" = existe fallback sem BIOS, com compatibilidade menor.

| Sistema | Exige BIOS | Fallback HLE | Arquivo(s) esperado(s) |
| --- | --- | --- | --- |
| PlayStation (`ps1`) | Sim | Sim | `scph5501.bin` — 524288 bytes — NTSC-U, `scph5500.bin` — 524288 bytes — NTSC-J |
| PlayStation 2 (`ps2`) | Sim | Não | `SCPH-70012.bin` — 4194304 bytes |
| Game Boy Advance (`gba`) | Não (opcional) | Sim | `gba_bios.bin` — 16384 bytes |
| Sega Saturn (`saturn`) | Sim | Não | `sega_101.bin` — 524288 bytes |
| Sega Dreamcast (`dreamcast`) | Sim | Sim | `dc_boot.bin` — 2097152 bytes, `dc_flash.bin` (auxiliar) — 131072 bytes |
| Nintendo GameCube (`gamecube`) | Não (opcional) | Sim | `IPL.bin` |
| Xbox (`xbox`) | Sim | Não | `mcpx_1.0.bin`, `Complex_4627.bin` |
| Nintendo Switch (`switch`) | Não (opcional) | Não | `prod.keys` (auxiliar), `title.keys` (auxiliar) |
| Nintendo DS (`nds`) | Não (opcional) | Sim | `bios7.bin`, `bios9.bin`, `firmware.bin` (auxiliar) |
| PlayStation Portable (`psp`) | Não (opcional) | Sim | — (sem arquivo no manifesto; core externo/HLE) |
| PlayStation 3 (`ps3`) | Não (opcional) | Não | — (sem arquivo no manifesto; core externo/HLE) |
| Xbox 360 (`xbox360`) | Não (opcional) | Não | — (sem arquivo no manifesto; core externo/HLE) |

Observações:

- **Renomear não conserta hash.** Se o seu dump tem outro nome mas o conteúdo
  é o certo, o app reconhece pelo hash e marca como alternativo; se o
  conteúdo é de outra revisão/região, ele é classificado como tal — isso é
  informação, não erro do programa.
- **Região importa:** BIOS NTSC-J com jogo NTSC-U (ou vice-versa) pode
  travar ou mudar o idioma. Defina a BIOS **padrão por região** na tela BIOS.
- **Auditoria em lote:** `python tools\python-cli\w3_bios_audit.py <pasta>`
  lista tamanho/MD5/status de cada candidato da pasta, sem enviar nada para
  a rede.

## O que nunca fazer

- Baixar BIOS/ROM de sites de terceiros (material protegido + risco de
  arquivo adulterado/malware).
- Compartilhar suas chaves (`.keys`) ou dumps — são do seu aparelho.
- Colocar BIOS/ROM dentro da pasta do projeto/código-fonte ou em repositório
  público. O `.gitignore` do projeto bloqueia essas extensões de propósito;
  seus arquivos moram em `%USERPROFILE%\W3Labs-EmulAI\BIOS\` e `ROMs\`.

---

**W3 Labs** · W3Labs-EmulAI 4.0.0 · [Instalação](../../INSTALACAO.md) ·
[Guia do usuário](../../docs/GUIA-DO-USUARIO.md)
