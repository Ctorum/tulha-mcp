import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { TulhaApiError } from "./client.js";
import { createHousehold, getConsumption, getHousehold, joinHousehold } from "./household.js";
import {
  addShoppingEntry,
  deleteItemByName,
  deleteShoppingEntry,
  discardItem,
  getPantryState,
  setShoppingChecked,
  upsertItem,
  useItem,
} from "./pantry.js";
import { PLACES, SECTIONS } from "./types.js";

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

const ok = (data: unknown): ToolResult => ({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
const fail = (err: unknown): ToolResult => {
  const message = err instanceof TulhaApiError ? `${err.message}${err.detail ? ` (${err.detail})` : ""}` : err instanceof Error ? err.message : String(err);
  return { content: [{ type: "text", text: message }], isError: true };
};

const sectionSchema = z.enum(SECTIONS);
const placeSchema = z.enum(PLACES);

export type RunWithAuth = <T>(extra: unknown, fn: (token: string) => Promise<T>) => Promise<T>;

export function registerTools(server: McpServer, runWithAuth: RunWithAuth) {
  server.registerTool(
    "get_pantry",
    {
      title: "Ver despensa",
      description: "Lista tudo que tem na despensa (itens com quantidade, unidade, onde guardado, validade) e a lista de compras atual.",
      inputSchema: {},
    },
    async (_args, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => getPantryState(token)));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    "add_stock",
    {
      title: "Registrar entrada de item",
      description:
        'Registra que uma quantidade de um item entrou em casa. Soma à quantidade já existente se o item já existir (por nome); cria o item se não existir. Use para "comprei mais 2kg de arroz", "chegou leite".',
      inputSchema: {
        name: z.string().min(1).describe("Nome do item, ex.: 'Arroz', 'Leite integral'"),
        qty: z.number().describe("Quantidade que entrou agora (vai ser somada ao estoque existente)"),
        unit: z.string().optional().describe("Unidade (ex.: kg, un, pct). Só é usada se o item ainda não existir ou você quiser trocar."),
        place: placeSchema.optional().describe("Onde guardar: armario, geladeira ou freezer"),
        section: sectionSchema.optional().describe("Seção do mercado"),
        min: z.number().optional().describe("Quantidade mínima antes de avisar que está acabando"),
        expires: z.string().optional().describe("Data de validade, formato YYYY-MM-DD"),
      },
    },
    async (args, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => upsertItem(token, { ...args, mode: "add" })));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    "set_item",
    {
      title: "Definir item da despensa",
      description:
        'Define a quantidade exata (não soma) de um item, criando-o se não existir. Use para corrigir um valor, ex.: "tenho exatamente 3 ovos".',
      inputSchema: {
        name: z.string().min(1),
        qty: z.number().describe("Quantidade exata que deve ficar registrada"),
        unit: z.string().optional(),
        place: placeSchema.optional(),
        section: sectionSchema.optional(),
        min: z.number().optional(),
        expires: z.string().optional().nullable(),
      },
    },
    async (args, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => upsertItem(token, { ...args, expires: args.expires ?? undefined, mode: "set" })));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    "use_item",
    {
      title: "Dar baixa (usei)",
      description:
        'Desconta uma quantidade usada de um item (não passa de zero), registra o consumo e, se o estoque ficar em falta, coloca o item na lista de compras automaticamente. Use para "usei 1 pacote de café", "acabou o leite".',
      inputSchema: {
        name: z.string().min(1),
        amount: z.number().positive().default(1).describe("Quantidade usada agora"),
      },
    },
    async ({ name, amount }, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => useItem(token, name, amount)));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    "discard_item",
    {
      title: "Jogar fora",
      description:
        'Descarta uma quantidade de um item (estragou, venceu). Sem "amount", descarta tudo que sobrou. Registra o descarte e, se ficar em falta, entra na lista de compras.',
      inputSchema: {
        name: z.string().min(1),
        amount: z.number().positive().optional().describe("Quantidade descartada; se omitido, descarta o estoque inteiro"),
      },
    },
    async ({ name, amount }, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => discardItem(token, name, amount)));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    "delete_item",
    {
      title: "Remover item da despensa",
      description: "Remove um item da despensa por completo (não é consumo nem descarte - use para apagar um cadastro feito por engano).",
      inputSchema: { name: z.string().min(1) },
    },
    async ({ name }, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => deleteItemByName(token, name)));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    "add_shopping_entry",
    {
      title: "Adicionar à lista de compras",
      description: 'Coloca um item na lista de compras diretamente (sem mexer no estoque da despensa). Use para "bota manteiga na lista".',
      inputSchema: {
        name: z.string().min(1),
        qty: z.number().optional(),
        section: sectionSchema.optional(),
      },
    },
    async (args, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => addShoppingEntry(token, args)));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    "check_shopping_entry",
    {
      title: "Marcar item da lista",
      description: 'Marca ou desmarca um item da lista de compras como comprado. Use "checked: true" para "já comprei X".',
      inputSchema: { name: z.string().min(1), checked: z.boolean().default(true) },
    },
    async ({ name, checked }, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => setShoppingChecked(token, name, checked)));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    "delete_shopping_entry",
    {
      title: "Remover da lista de compras",
      description: "Remove um item da lista de compras por completo.",
      inputSchema: { name: z.string().min(1) },
    },
    async ({ name }, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => deleteShoppingEntry(token, name)));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    "get_consumption",
    {
      title: "Ver consumo",
      description: "Estatísticas de consumo (usado/descartado) por semana ou mês: totais, destaques e histórico por período.",
      inputSchema: {
        period: z.enum(["week", "month"]).default("week"),
        count: z.number().int().positive().optional().describe("Quantos períodos olhar para trás"),
      },
    },
    async ({ period, count }, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => getConsumption(token, period, count)));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    "get_household",
    {
      title: "Ver a tulha (casa)",
      description: "Informações da tulha atual: nome, seus membros e, se você for o dono, o código de convite.",
      inputSchema: {},
    },
    async (_args, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => getHousehold(token)));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    "create_household",
    {
      title: "Criar uma tulha",
      description: "Cria uma nova tulha (casa) para a conta atual. Só funciona se a conta ainda não pertencer a nenhuma tulha.",
      inputSchema: { name: z.string().min(1) },
    },
    async ({ name }, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => createHousehold(token, name)));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    "join_household",
    {
      title: "Entrar numa tulha",
      description: "Entra numa tulha existente usando o código de convite do dono. Só funciona se a conta ainda não pertencer a nenhuma tulha.",
      inputSchema: { code: z.string().min(1) },
    },
    async ({ code }, extra) => {
      try {
        return ok(await runWithAuth(extra, (token) => joinHousehold(token, code)));
      } catch (e) {
        return fail(e);
      }
    },
  );
}
