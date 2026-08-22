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
  const server = createServer((req, res) => handle(req, res, parse(req.url, true)));

  const wss = new WebSocketServer({ noServer: true });
  const hub = createHub();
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
});
