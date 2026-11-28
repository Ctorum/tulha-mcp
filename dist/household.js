import { tulhaFetch } from "./client.js";
export async function getHousehold(token) {
    return tulhaFetch(token, "GET", "/households/me");
}
export async function createHousehold(token, name) {
    const data = await tulhaFetch(token, "POST", "/households", { name });
    return { household: data.household };
}
export async function joinHousehold(token, code) {
    const data = await tulhaFetch(token, "POST", "/households/join", { code });
    return { household: data.household };
}
export async function getConsumption(token, period, count) {
    const qs = new URLSearchParams({ period });
    if (count !== undefined)
        qs.set("count", String(count));
    return tulhaFetch(token, "GET", `/consumption?${qs.toString()}`);
}
