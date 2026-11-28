const API_URL = (process.env.TULHA_API_URL || "https://api.tulha.scopev.com.br").replace(/\/+$/, "");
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
export async function tulhaFetch(token, method, path, body) {
    const res = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    const envelope = (await res.json().catch(() => null));
    if (!res.ok || !envelope?.success) {
        throw new TulhaApiError(res.status, envelope?.message ?? `Erro ${res.status}`, envelope?.detail);
    }
    return envelope.data;
}
