import { tulhaFetch } from "./client.js";
import type { Household } from "./types.js";

export async function getHousehold(): Promise<Household> {
  return tulhaFetch<Household>("GET", "/households/me");
}

// A API devolve {household, token} - o token é só para o cliente web/app trocar a
// sessão; aqui o client.ts já cuida da autenticação sozinho, então nunca expomos
// esse token pra fora da ferramenta (ele é uma credencial, não um dado da tulha).

export async function createHousehold(name: string): Promise<{ household: Household }> {
  const data = await tulhaFetch<{ household: Household; token: string }>("POST", "/households", { name });
  return { household: data.household };
}

export async function joinHousehold(code: string): Promise<{ household: Household }> {
  const data = await tulhaFetch<{ household: Household; token: string }>("POST", "/households/join", { code });
  return { household: data.household };
}

export type ConsumptionBucket = { start: string; end: string; total: number; byKind: Record<string, number> };
export type ConsumptionOut = {
  period: "week" | "month";
  buckets: ConsumptionBucket[];
  top: { name: string; total: number }[];
  totals: Record<string, number>;
};

export async function getConsumption(period: "week" | "month", count?: number): Promise<ConsumptionOut> {
  const qs = new URLSearchParams({ period });
  if (count !== undefined) qs.set("count", String(count));
  return tulhaFetch<ConsumptionOut>("GET", `/consumption?${qs.toString()}`);
}
