import { tulhaFetch } from "./client.js";
export async function getHousehold() {
    return tulhaFetch("GET", "/households/me");
}
// A API devolve {household, token} - o token é só para o cliente web/app trocar a
// sessão; aqui o client.ts já cuida da autenticação sozinho, então nunca expomos
// esse token pra fora da ferramenta (ele é uma credencial, não um dado da tulha).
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
