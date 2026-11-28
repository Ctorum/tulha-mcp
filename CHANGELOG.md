# Changelog

## 2026-11-28

- Primeira versão: servidor MCP (stdio, TypeScript) sobre a API do Tulha, com 13 ferramentas (itens, lista de compras, consumo, tulha).
- Empacotado como plugin do Claude Code (`.claude-plugin/plugin.json` + `.mcp.json`), com marketplace própria no mesmo repositório.
- Modo remoto (Streamable HTTP, `src/http.ts`), hospedado em `mcp.tulha.scopev.com.br`: cada chamada repassa o Bearer token do próprio cliente direto pra API do Tulha — o servidor remoto nunca guarda email/senha de ninguém, ao contrário do modo stdio (que loga com `TULHA_EMAIL`/`TULHA_PASSWORD` do ambiente). Usa os tokens de API pessoais do `tulha-api` (`tulha_<hex>`, gerados em `/tulha` no app), não a sessão de login. `pantry.ts`/`household.ts`/`client.ts` passaram a receber o token explicitamente em vez de cachear um só globalmente, pra não misturar usuários diferentes num servidor compartilhado.
