import { tulhaFetch } from "./client.js";
export async function getHousehold() {
    return tulhaFetch("GET", "/households/me");
}
export async function createHousehold(name) {
    const data = await tulhaFetch("POST", "/households", { name });
    return { household: data.household };
}
export async function joinHousehold(code) {
    const data = await tulhaFetch("POST", "/households/join", { code });
    return { household: data.household };
}
export async function getConsumption(period, count) {
    const qs = new URLSearchParams({ period });
    if (count !== undefined)
        qs.set("count", String(count));
    return tulhaFetch("GET", `/consumption?${qs.toString()}`);
}
