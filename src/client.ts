const API_URL = (process.env.TULHA_API_URL || "https://api.tulha.scopev.com.br").replace(/\/+$/, "");

type Envelope<T> = { success: boolean; message: string; data?: T; detail?: string };

export class TulhaApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public detail?: string,
  ) {
    super(message);
    this.name = "TulhaApiError";
  }
}

export async function tulhaFetch<T>(token: string, method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const envelope = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!res.ok || !envelope?.success) {
    throw new TulhaApiError(res.status, envelope?.message ?? `Erro ${res.status}`, envelope?.detail);
  }
  return envelope.data as T;
}
