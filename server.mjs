import next from "next";
import http from "node:http";
import { WebSocketServer } from "ws";
const port = Number(process.env.PORT || 3000),
  app = next({ dev: process.argv.includes("--dev") });
await app.prepare();
const handle = app.getRequestHandler(),
  upgrade = app.getUpgradeHandler(),
  server = http.createServer((req, res) => handle(req, res)),
  ws = new WebSocketServer({ noServer: true, maxPayload: 4096 });
server.on("upgrade", (req, socket, head) => {
  if (req.url != "/play") return upgrade(req, socket, head);
  if (
    !req.headers.origin ||
    new URL(req.headers.origin).host !==
      (process.env.PUBLIC_HOST || req.headers.host)
  )
    return socket.destroy();
  ws.handleUpgrade(req, socket, head, (client) => {
    let busy = 0;
    client.on("message", async (data) => {
      if (++busy > 4) return client.close();
      try {
        const res = await fetch(`http://127.0.0.1:${port}/api/game`, {
          method: "POST",
          body: data.toString(),
        });
        client.send(await res.text());
      } catch {
        client.close();
      } finally {
        busy--;
      }
    });
  });
});
server.listen(port, "0.0.0.0", () =>
  console.log("Escape Protocol on port", port),
);
