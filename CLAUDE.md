# tulha-mcp

Servidor MCP (stdio, TypeScript, `@modelcontextprotocol/sdk`) que expõe a API do Tulha (`tulha-api`, repo irmão) como ferramentas, e plugin do Claude Code que empacota esse servidor.

## Arquitetura

- `src/client.ts`: login (`TULHA_EMAIL`/`TULHA_PASSWORD`) e `tulhaFetch()`, que relonga uma vez em 401 e repete a chamada. Não há cache de estado entre chamadas de ferramenta — cada uma busca `/state` antes de agir.
- `src/pantry.ts`: itens, lista de compras e eventos de consumo. `useItem`/`discardItem` replicam a lógica do `tulha-web` (desconta estoque, loga evento, entra na lista automaticamente se ficar em falta).
- `src/household.ts`: tulha (household) — info, criar, entrar. O endpoint de criar/entrar devolve `{household, token}`; o `token` nunca é repassado pra fora da ferramenta (é credencial, não dado da tulha).
- `src/index.ts`: registra as 13 ferramentas no `McpServer` e sobe via `StdioServerTransport`.

## Convenção de código

Sem comentários — o código deve ser autoexplicativo (nomes de função/variável carregam o significado). Não reintroduzir comentários explicativos; se algo precisar de nota, é sinal de que o nome ou a estrutura deveriam mudar.

## Build e plugin

- `npm run build` compila `src/` para `dist/` — **o `dist/` é commitado** (`.mcp.json` aponta pra `dist/index.js`, não roda TypeScript direto).
- Depois de qualquer mudança em `src/`, rodar `npm run build` antes de commitar.
- `claude plugin validate .` confere o manifesto antes de publicar.
- IDs de item/lista/evento usam TypeID (`typeid-js`), mesmo formato que `tulha-api`/`tulha-web` (prefixo + 26 chars base32, sem `0/O/1/I/l/u`); um ID gerado fora desse formato é rejeitado pela API.

## Repos irmãos

- `tulha-api`: a API REST que este servidor consome.
- `tulha-web`: o app web (Next.js) que implementa a mesma lógica de despensa no navegador — é a referência pra qualquer comportamento que pareça ambíguo aqui (ex.: quando um item entra na lista de compras sozinho).
