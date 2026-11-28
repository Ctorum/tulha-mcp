#!/usr/bin/env node
import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import type { RunWithAuth } from "./tools.js";
import { registerTools } from "./tools.js";

const PORT = Number(process.env.PORT || 8080);
const ALLOWED_HOSTS = (process.env.MCP_ALLOWED_HOSTS || "mcp.tulha.scopev.com.br")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean);

const runWithAuth: RunWithAuth = async (extra, fn) => {
  const token = (extra as { authInfo?: { token?: string } } | undefined)?.authInfo?.token;
  if (!token) {
    throw new Error("Autorização necessária: mande 'Authorization: Bearer <seu token do Tulha>'. Gere um em tulha.scopev.com.br, na tela da sua tulha.");
  }
  return fn(token);
};

const app = createMcpExpressApp({ host: "0.0.0.0", allowedHosts: ALLOWED_HOSTS });
app.use(express.json());

app.use("/mcp", (req, _res, next) => {
  const header = req.headers.authorization;
  const match = /^Bearer\s+(.+)$/i.exec(header ?? "");
  if (match) (req as express.Request & { auth?: { token: string; clientId: string; scopes: string[] } }).auth = { token: match[1], clientId: "tulha-mcp-remote", scopes: [] };
  next();
});

app.post("/mcp", async (req, res) => {
  try {
    const server = new McpServer({ name: "tulha-remote", version: "0.2.0" });
    registerTools(server, runWithAuth);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => void transport.close());
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error("erro no /mcp:", err);
    if (!res.headersSent) res.status(500).json({ jsonrpc: "2.0", error: { code: -32000, message: String(err) }, id: null });
  }
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, "0.0.0.0", () => {
  console.error(`tulha-mcp remoto escutando na porta ${PORT}`);
});
