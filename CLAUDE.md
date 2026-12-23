# tulha-mcp

Servidor MCP (stdio, TypeScript, `@modelcontextprotocol/sdk`) que expõe a API do Tulha (`tulha-api`, repo irmão) como ferramentas, e plugin do Claude Code que empacota esse servidor.

## Dois modos, mesmo código de domínio

- `src/client.ts`, `src/pantry.ts`, `src/household.ts`, `src/recipes.ts`: puros — toda função recebe o `token` (Bearer) explicitamente como primeiro parâmetro, nunca cacheado globalmente. Isso é o que permite o mesmo código servir tanto um processo stdio (um usuário só) quanto um servidor HTTP compartilhado (vários usuários, um token por request) sem vazar sessão de um pro outro.
- `src/tools.ts`: registra as 18 ferramentas num `McpServer`, recebendo de fora uma função `runWithAuth(extra, fn)` que resolve QUAL token usar — é o único ponto que diferencia os dois modos.
- `src/recipes.ts` reusa `findItem`/`ensureListed`/`logEvent` de `src/pantry.ts` (exportados de lá) em vez de duplicar o casamento ingrediente↔item da despensa ou a lógica de "entrou na lista sozinho": `cook_recipe` dá baixa em cada ingrediente que tem item correspondente e manda pra lista de compras tanto o que ficou em falta quanto o que não existe na despensa (sem item casado).
- `src/stdioAuth.ts` + `src/index.ts` (modo stdio, `StdioServerTransport`): loga com `TULHA_EMAIL`/`TULHA_PASSWORD` do ambiente, cacheia o token, relonga uma vez em 401. `runWithAuth` aqui ignora o `extra` e sempre usa esse token cacheado — serve UMA conta/tulha fixa, configurada na instalação do plugin.
- `src/http.ts` (modo remoto, Streamable HTTP, hospedado em `mcp.tulha.scopev.com.br`): **não guarda credencial nenhuma**. Cada request chega com `Authorization: Bearer <token>` (um [token de API pessoal](../tulha-api) gerado em `/tulha` no app, não a sessão de login), e `runWithAuth` só repassa esse valor pra `tulhaFetch`. Sem cache, sem login, sem 401-retry (não tem pra onde relogar — se o token do chamador for inválido ou tiver sido revogado, o erro sobe direto). Cria um `McpServer`+`StreamableHTTPServerTransport` novo por request, em modo stateless (`sessionIdGenerator: undefined`) — testado que REUSAR um transport entre requests sequenciais quebra a notificação `initialized` do handshake MCP; um par novo por request não tem esse problema e é descartável mesmo (nenhum estado precisa sobreviver entre chamadas).

## Convenção de código

Sem comentários — o código deve ser autoexplicativo (nomes de função/variável carregam o significado). Não reintroduzir comentários explicativos; se algo precisar de nota, é sinal de que o nome ou a estrutura deveriam mudar.

## Build e plugin

- `npm run build` compila `src/` para `dist/` — **o `dist/` é commitado** (`.mcp.json` aponta pra `dist/index.js`, não roda TypeScript direto).
- Depois de qualquer mudança em `src/`, rodar `npm run build` antes de commitar.
- `claude plugin validate .` confere o manifesto antes de publicar.
- IDs de item/lista/evento usam TypeID (`typeid-js`), mesmo formato que `tulha-api`/`tulha-web` (prefixo + 26 chars base32, sem `0/O/1/I/l/u`); um ID gerado fora desse formato é rejeitado pela API.

## Deploy do modo remoto

`Dockerfile` builda `dist/` e roda `node dist/http.js` (porta 8080). Hospedado no mesmo Dokploy/VM do `tulha-api`, projeto próprio, domínio `mcp.tulha.scopev.com.br` (DNS na Hostinger, CNAME pra `vps.scopev.com.br`, mesmo padrão do `api.tulha`). Sem `TULHA_EMAIL`/`TULHA_PASSWORD` nesse deploy — não precisa, o modo HTTP não loga em lugar nenhum. `MCP_ALLOWED_HOSTS` deve conter esse domínio (proteção de DNS rebinding do SDK do MCP).

## Repos irmãos

- `tulha-api`: a API REST que este servidor consome.
- `tulha-web`: o app web (Next.js) que implementa a mesma lógica de despensa no navegador — é a referência pra qualquer comportamento que pareça ambíguo aqui (ex.: quando um item entra na lista de compras sozinho).
