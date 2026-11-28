# tulha-mcp

Servidor [MCP](https://modelcontextprotocol.io) que expõe a API do [Tulha](https://tulha.scopev.com.br) (a despensa compartilhada da casa) como ferramentas: dar entrada/baixa em itens, mexer na lista de compras, ver consumo, ver/criar/entrar numa tulha. Também empacotado como um [plugin do Claude Code](https://code.claude.com/docs/en/plugins).

## Instalar como plugin do Claude Code

```
/plugin marketplace add Ctorum/tulha-mcp
/plugin install tulha@tulha-mcp
```

Na instalação ele pede o email e a senha da sua conta no Tulha (fica guardado de forma segura, nunca comitado em lugar nenhum). Se você roda sua própria instância do `tulha-api`, também dá para configurar a URL da API; por padrão usa `https://api.tulha.scopev.com.br`.

Depois de instalado, `/mcp` deve listar `plugin:tulha:tulha` com as ferramentas abaixo.

## Ferramentas

| Ferramenta | O que faz |
|---|---|
| `get_pantry` | Lista os itens da despensa e a lista de compras atual |
| `add_stock` | Soma uma quantidade a um item (cria se não existir) — "chegou mais 2kg de arroz" |
| `set_item` | Define a quantidade exata de um item (cria se não existir) |
| `use_item` | Dá baixa no uso; se ficar em falta, entra na lista de compras sozinho |
| `discard_item` | Registra descarte (estragou, venceu); mesma lógica de lista automática |
| `delete_item` | Remove um item cadastrado por engano |
| `add_shopping_entry` | Põe algo na lista de compras direto, sem mexer no estoque |
| `check_shopping_entry` | Marca/desmarca um item da lista como comprado |
| `delete_shopping_entry` | Remove um item da lista de compras |
| `get_consumption` | Estatísticas de consumo por semana/mês |
| `get_household` | Nome da tulha, membros e (se você for dono) o código de convite |
| `create_household` | Cria uma tulha nova para a conta |
| `join_household` | Entra numa tulha existente por código de convite |

Cada chamada busca o estado mais recente da API antes de agir — o servidor não guarda cache próprio entre chamadas.

## Usar remotamente (claude.ai, Gemini, qualquer cliente MCP via HTTP)

O modo local acima roda um processo na sua máquina; pra usar em clientes que só aceitam MCP remoto (conectores do claude.ai, Developer Mode do Gemini), use o servidor hospedado:

```
https://mcp.tulha.scopev.com.br/mcp
```

com o header `Authorization: Bearer <seu token>`, onde o token é um **token de API pessoal** — gere um em `tulha.scopev.com.br`, na tela da sua tulha ("Tokens de API"), não a senha da sua conta. Esse servidor remoto não guarda credencial nenhuma: cada chamada usa o token que você mandou, direto. Revogar o token na hora derruba o acesso imediatamente.

## Rodando fora do Claude Code (qualquer cliente MCP)

```bash
npm install
npm run build
TULHA_EMAIL=voce@example.com TULHA_PASSWORD=sua-senha npm start
```

Ou copie `.env.example` para `.env` e use `npm run dev` (roda direto do TypeScript via `tsx`, sem precisar buildar).

## Desenvolvimento do plugin

```bash
claude --plugin-dir /caminho/para/tulha-mcp
```

Depois de editar, `claude plugin validate /caminho/para/tulha-mcp` confere o manifesto, e `npm run build` precisa rodar de novo (o `.mcp.json` aponta pro JS compilado em `dist/`, não pro TypeScript em `src/`).
