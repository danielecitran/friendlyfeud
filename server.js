// Custom server: Next.js (HTTP + HMR) and the game WebSocket (`/ws`) share one port.
// Runs in dev and prod identically. Not compiled by Next — keep it CommonJS.

const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const { WebSocketServer } = require("ws");
const { createHub } = require("./server/hub");

// Default to production on deplo.io (NODE_ENV often unset at runtime).
const dev = process.env.NODE_ENV === "development";
const port = parseInt(process.env.PORT || "8080", 10);
const hostname = "0.0.0.0";

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const hub = createHub();
  const server = createServer((req, res) => {
    const { pathname, query } = parse(req.url, true);

    if (pathname === "/api/rooms" && req.method === "POST") {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
      });
      req.on("end", () => {
        try {
          const payload = JSON.parse(body || "{}");
          const result = hub.createRoom(payload.code);
          res.setHeader("Content-Type", "application/json");
          res.statusCode = result.ok ? 201 : 409;
          res.end(JSON.stringify(result));
        } catch {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, message: "Ungültige Anfrage." }));
        }
      });
      return;
    }

    if (pathname === "/api/rooms" && req.method === "GET") {
      const code = typeof query.code === "string" ? query.code : "";
      res.setHeader("Content-Type", "application/json");
      res.statusCode = 200;
      res.end(JSON.stringify({ exists: hub.roomExists(code) }));
      return;
    }

    handle(req, res, parse(req.url, true));
  });

  const wss = new WebSocketServer({ noServer: true });
  wss.on("connection", (ws) => hub.handleConnection(ws));

  // We own the upgrade event: /ws -> game socket, everything else -> Next (HMR).
  const nextUpgrade = app.getUpgradeHandler();
  server.on("upgrade", (req, socket, head) => {
    const { pathname } = parse(req.url);
    if (pathname === "/ws") {
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
    } else {
      nextUpgrade(req, socket, head);
    }
  });

  server.listen(port, hostname, () => {
    console.log(`> Friendly Feud ready on http://${hostname}:${port} (${dev ? "dev" : "prod"})`);
  });
}).catch((err) => {
  console.error("Failed to start Friendly Feud:", err);
  process.exit(1);
});
