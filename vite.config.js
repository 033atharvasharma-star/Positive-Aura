import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Dev + preview proxy for the Anthropic API.
 * The browser calls POST /api/ai (no key in client code).
 * This middleware attaches your ANTHROPIC_API_KEY (from .env) server-side
 * and forwards the request to Anthropic — so the key never reaches the browser
 * and there are no CORS issues.
 */
function anthropicProxy(env) {
  const handler = async (req, res) => {
    if (req.method !== "POST") {
      res.statusCode = 405;
      return res.end("Method Not Allowed");
    }
    const key = env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY;
    res.setHeader("content-type", "application/json");
    if (!key) {
      res.statusCode = 500;
      return res.end(JSON.stringify({ error: "Missing ANTHROPIC_API_KEY. Copy .env.example to .env and add your key." }));
    }
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const payload = JSON.parse(body || "{}");
        payload.model = env.AI_MODEL || process.env.AI_MODEL || "claude-sonnet-5";
        const r = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": key,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify(payload),
        });
        const text = await r.text();
        res.statusCode = r.status;
        res.end(text);
      } catch (e) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: String(e) }));
      }
    });
  };
  return {
    name: "anthropic-proxy",
    configureServer(server) {
      server.middlewares.use("/api/ai", handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use("/api/ai", handler);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return { plugins: [react(), anthropicProxy(env)] };
});
