# Patches e soft-patching — W3Labs-EmulAI 3.0.0

Patches são arquivos pequenos (`.ips`, `.bps`) com **traduções, correções ou
mods** feitos pela comunidade. Eles **não contêm o jogo**: só as diferenças
em relação ao seu arquivo original. Por isso o patch pode circular livremente,
mas o jogo continua sendo o **seu dump, do seu cartucho/disco**.

## Soft-patching (o jeito recomendado)

No **soft-patching**, o core externo aplica o patch **na memória, ao carregar
o jogo**, sem alterar seu arquivo original:

1. Coloque o patch na pasta `%USERPROFILE%\W3Labs-EmulAI\Patches\` (ou ao lado
   do jogo, conforme o core).
2. **Mesmo nome do jogo**, trocando só a extensão: se o jogo é
   `MeuJogo.sfc`, o patch deve ser `MeuJogo.ips` (ou `MeuJogo.bps`).
3. No EmulAI, registre o patch na **configuração por jogo** da Biblioteca
   para ele ficar associado àquele título.
4. Ao abrir no core externo, a tradução/mod entra em vigor; apagando ou
   renomeando o patch, o jogo volta ao original intacto.

Vantagens: seu dump continua puro (hash confere com catálogos No-Intro/
Redump), dá para trocar de tradução sem redump e um patch errado não estraga
nada — no máximo o jogo não abre, e basta remover o patch.

## Hard-patching (gerar um arquivo novo) com a CLI do projeto

Quando você quer um arquivo já modificado (ex.: para outro aparelho), a CLI
do W3Labs-EmulAI aplica o patch gerando um **arquivo novo**, sem tocar no
original:

```bat
python tools\python-cli\w3_patcher.py jogo.rom traducao.ips jogo-pt.rom
python tools\python-cli\w3_patcher.py jogo.rom mod.bps jogo-mod.rom
```

- **IPS:** suportado por completo (registros normais, RLE e truncamento).
- **BPS:** suportado no básico, com verificação de CRC da origem e do
  destino — se o CRC da origem não bate, o patch é de outra revisão/região
  do jogo e a ferramenta recusa em vez de gerar arquivo quebrado.
- **UPS/xDelta:** detectados e recusados honestamente (código de saída 3);
  use uma ferramenta dedicada para esses formatos.

Veja um exemplo funcionando (dados sintéticos, nenhum jogo real) rodando
`packaging\run-cli-exemplos.bat` (ou `.sh`).

## Problemas comuns

- **Jogo abre sem tradução:** nome do patch diferente do nome do jogo, ou
  patch na pasta errada. Confira o Passo 2 do soft-patching.
- **Jogo não abre com o patch:** patch feito para outra região/revisão
  (ex.: patch da versão japonesa aplicado no dump americano). Use o dump da
  revisão que o autor do patch indica.
- **CRC não bate no BPS:** mesmo caso acima — a ferramenta está protegendo
  você de gerar um arquivo corrompido.
- **Onde guardar:** `Patches\` para os `.ips`/`.bps`; anote no nome a versão
  do patch (ex.: `MeuJogo-ptbr-v1.2.ips`) e associe na Biblioteca.

---

**W3 Labs** · W3Labs-EmulAI 3.0.0 · [Instalação](../../INSTALACAO.md) ·
[Guia do usuário](../../docs/GUIA-DO-USUARIO.md)
