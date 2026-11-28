#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { withStdioToken } from "./stdioAuth.js";
import { registerTools } from "./tools.js";

const server = new McpServer({ name: "tulha", version: "0.2.0" });
registerTools(server, (_extra, fn) => withStdioToken(fn));

const transport = new StdioServerTransport();
await server.connect(transport);
