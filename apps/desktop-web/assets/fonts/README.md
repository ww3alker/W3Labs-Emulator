# Fonte da interface — "Nokia Pure Headline" (aproximação embutida)

A interface inteira usa a pilha **"Nokia Pure Headline"** (títulos, botões,
menus, painéis, inputs, IA, wizard, toasts), com letter-spacing de headline
nos títulos.

Declaração honesta: a **Nokia Pure Headline oficial é proprietária da
Nokia** e não acompanha o projeto. Os arquivos
`nokia-pure-headline-aprox-{400,600,700,800}.woff2` são a aproximação livre
mais fiel disponível — **Fira Sans** (humanista, pesos 400/600/700/800,
subset latin/pt-BR), licenciada sob a SIL Open Font License 1.1
(`LICENSE-FiraSans-OFL.txt`) — nomeada na pilha CSS como
"Nokia Pure Headline". Não é a fonte oficial exata.

Embutida localmente (sem CDN): no standalone os `.woff2` viram data URI
(`make-standalone.py`); no Electron vão em `extraResources`. Funciona
offline nos dois.
