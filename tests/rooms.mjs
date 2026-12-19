import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import WebSocket from "ws";
const url = process.env.ORIGIN || "http://localhost:3000";
let code;
const peers = [randomUUID(), randomUUID(), randomUUID()],
  ws = process.env.SOCKET
    ? new WebSocket(url.replace("http", "ws") + "/play", { origin: url })
    : null;
if (ws) await new Promise((r) => ws.once("open", r));
async function send(i, type, params = {}) {
  const body = JSON.stringify({ type, code, l: 0, token: peers[i], ...params });
  if (ws) {
    return new Promise((resolve) => {
      ws.once("message", (data) => resolve(JSON.parse(data)));
      ws.send(body);
    });
  }
  return (await fetch(url + "/api/game", { method: "POST", body })).json();
}
const password = "test-only",
  options = {
    c: 0,
    d: 1,
    cap: 2,
    title: "Test",
    late: true,
    timer: true,
    delay: 7,
  };
const a = await send(0, "create", { options, password });
assert(!a.error, a.error);
code = a.code;
assert.equal(code.length, 6);
assert.equal((await send(1, "join")).error, "Incorrect password");
const b = await send(1, "join", { password });
assert.equal(b.players.length, 2);
assert.equal((await send(2, "join", { password })).error, "Room full");
assert.equal((await send(1, "start")).error, "Host only");
assert((await send(0, "start")).live);
await send(1, "use", { id: "a", pos: [-3, 1.6, -3, 1] });
const shared = await send(0, "sync");
assert.equal(shared.players[1].pos[0], -3);
assert.equal(shared.s.items.length, 1);
await send(1, "use", { id: "b", pos: [3, 1.6, 0, 0] });
const sheet = (await send(0, "sync")).s.journal.join("\n");
const tag = sheet.match(/(\d+-B)   \/   O/)[1],
  answer = sheet
    .match(new RegExp(tag + "   \\w+    (\\d{2})/(\\d{2})"))
    .slice(1)
    .join("");
await send(0, "solve", { id: "p0", value: "wrong", pos: [-3, 1.6, -3, 0] });
assert.equal((await send(1, "sync")).s.bad, 1);
await send(0, "solve", { id: "p0", value: answer });
assert((await send(1, "sync")).s.done.includes("p0"));
await send(1, "hint");
assert.equal((await send(0, "sync")).s.hints, 0);
await send(0, "hint");
assert.equal((await send(1, "sync")).s.hints, 1);
await send(0, "transfer", { target: b.me });
assert.equal((await send(1, "sync")).host, b.me);
console.log(
  "Two clients: password, capacity, host rights, positions, discoveries, puzzle validation, hints and host transfer passed",
);
ws?.close();
