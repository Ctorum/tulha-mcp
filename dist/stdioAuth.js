import { TulhaApiError } from "./client.js";
const API_URL = (process.env.TULHA_API_URL || "https://api.tulha.scopev.com.br").replace(/\/+$/, "");
let cached = null;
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
        throw new TulhaApiError(res.status, body?.message ?? "Falha ao autenticar no Tulha");
    }
    return body.data.token;
}
async function getToken(forceRefresh = false) {
    if (cached && !forceRefresh)
        return cached;
    if (!loginPromise)
        loginPromise = login().finally(() => (loginPromise = null));
    cached = await loginPromise;
    return cached;
}
export async function withStdioToken(fn) {
    const token = await getToken();
    try {
        return await fn(token);
    }
    catch (e) {
        if (e instanceof TulhaApiError && e.status === 401) {
            cached = null;
            const fresh = await getToken(true);
            return await fn(fresh);
        }
        throw e;
    }
}
