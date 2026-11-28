// Cliente HTTP da API do Tulha. Faz login (e relogin automático num 401) e
// expõe uma função fetch() que já injeta o Authorization: Bearer.
const API_URL = (process.env.TULHA_API_URL ?? "https://api.tulha.scopev.com.br").replace(/\/+$/, "");
export class TulhaApiError extends Error {
    status;
    detail;
    constructor(status, message, detail) {
        super(message);
        this.status = status;
        this.detail = detail;
        this.name = "TulhaApiError";
    }
}
let token = null;
let loginPromise = null;
async function login() {
    const email = process.env.TULHA_EMAIL;
    const password = process.env.TULHA_PASSWORD;
    if (!email || !password) {
        throw new Error("TULHA_EMAIL e TULHA_PASSWORD precisam estar definidos no ambiente do servidor MCP.");
    }
    const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
    });
    const body = (await res.json().catch(() => null));
    if (!res.ok || !body?.success || !body.data?.token) {
        throw new TulhaApiError(res.status, body?.message ?? "Falha ao autenticar no Tulha", body?.detail);
    }
    return body.data.token;
}
async function getToken() {
    if (token)
        return token;
    if (!loginPromise)
        loginPromise = login().finally(() => (loginPromise = null));
    token = await loginPromise;
    return token;
}
/** fetch autenticado contra a API do Tulha. Relonga uma vez em 401 e repete a chamada. */
export async function tulhaFetch(method, path, body) {
    const call = async () => fetch(`${API_URL}${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${await getToken()}`,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    let res = await call();
    if (res.status === 401) {
        token = null; // token expirado ou revogado (ex: removido da tulha): força um login novo
        res = await call();
    }
    const envelope = (await res.json().catch(() => null));
    if (!res.ok || !envelope?.success) {
        throw new TulhaApiError(res.status, envelope?.message ?? `Erro ${res.status}`, envelope?.detail);
    }
    return envelope.data;
}
