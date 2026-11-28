import { tulhaFetch } from "./client.js";
import type { Household } from "./types.js";

export async function getHousehold(token: string): Promise<Household> {
  return tulhaFetch<Household>(token, "GET", "/households/me");
}

export async function createHousehold(token: string, name: string): Promise<{ household: Household }> {
  const data = await tulhaFetch<{ household: Household; token: string }>(token, "POST", "/households", { name });
  return { household: data.household };
}

export async function joinHousehold(token: string, code: string): Promise<{ household: Household }> {
  const data = await tulhaFetch<{ household: Household; token: string }>(token, "POST", "/households/join", { code });
  return { household: data.household };
}

export type ConsumptionBucket = { start: string; end: string; total: number; byKind: Record<string, number> };
export type ConsumptionOut = {
  period: "week" | "month";
  buckets: ConsumptionBucket[];
  top: { name: string; total: number }[];
  totals: Record<string, number>;
};

export async function getConsumption(token: string, period: "week" | "month", count?: number): Promise<ConsumptionOut> {
  const qs = new URLSearchParams({ period });
  if (count !== undefined) qs.set("count", String(count));
  return tulhaFetch<ConsumptionOut>(token, "GET", `/consumption?${qs.toString()}`);
}
