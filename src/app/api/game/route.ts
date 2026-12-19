import { db } from "@/db";
import { escapes } from "@/db/schema";
import { eq } from "drizzle-orm";
import { randomBytes, scryptSync, createHash } from "node:crypto";
import { Game, Options, mapFor } from "@/game/data";
import { act, notify, fresh, tick, build } from "@/game/engine";
type Player = {
  id: string;
  name: string;
  seen: number;
  pos: number[];
  ready: boolean;
  color: number;
};
type Room = {
  code: string;
  g: Game;
  players: Record<string, Player>;
  host: string;
  pass: string;
  locked: boolean;
  live: boolean;
  last: number;
  chat: string[];
  banned: string[];
  saved: number;
};
const rooms = new Map<string, Room>(),
  limits = new Map<string, number[]>(),
  loading = new Map<string, Promise<Room | undefined>>();
const error = (error: string) => Response.json({ error });
const hash = (pass: string, code: string) =>
  pass ? scryptSync(pass, code, 32).toString("hex") : "";
const colors = [0xfa8749, 0x47c8cf, 0xeddb71, 0xb99cff, 0x67da92, 0xff8080];
let writes = Promise.resolve();
async function load(code: string) {
  if (rooms.has(code)) return rooms.get(code);
  if (!loading.has(code))
    loading.set(
      code,
      (async () => {
        try {
          const row = (
            await db.select().from(escapes).where(eq(escapes.code, code))
          )[0];
          if (row) {
            const r = row.state as Room;
            r.last = Date.now();
            rooms.set(code, r);
            return r;
          }
        } finally {
          loading.delete(code);
        }
      })(),
    );
  return loading.get(code);
}
export async function POST(req: Request) {
  try {
    const raw = await req.text();
    if (raw.length > 4000) return error("Message too long");
    const a = JSON.parse(raw),
      now = Date.now(),
      type = a.type;
    if (!/^[a-f0-9-]{36}$/.test(a.token)) return error("Missing identity");
    const id = createHash("sha256").update(a.token).digest("hex").slice(0, 24);
    const rate = limits.get(id) || [0, 0];
    if (now - rate[0] > 1000) {
      rate[0] = now;
      rate[1] = 0;
    }
    limits.set(id, rate);
    if ((rate[1] += type === "create" || type === "join" ? 10 : 1) > 50)
      return error("Please wait a moment");
    let code = String(a.code),
      password = String(a.password || "").slice(0, 80),
      name =
        String(a.name || "Guest")
          .trim()
          .slice(0, 20) || "Guest";
    const o: Options = a.options;
    if (type === "create") {
      if (
        !o ||
        ![o.c, o.d, o.cap, o.delay].every(Number.isInteger) ||
        o.c < 0 ||
        o.c > 7 ||
        o.d < 0 ||
        o.d > 3 ||
        o.cap < 1 ||
        o.cap > 12 ||
        o.delay < 0 ||
        o.delay > 10
      )
        return error("Invalid room settings");
      do {
        code = Array.from(
          randomBytes(6),
          (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32],
        ).join("");
      } while (await load(code));
      rooms.set(code, {
        code,
        g: fresh({
          c: o.c,
          d: o.d,
          cap: o.cap,
          delay: o.delay,
          late: !!o.late,
          timer: !!o.timer,
          collision: !!o.collision,
          title: String(o.title).slice(0, 32),
        }),
        players: {},
        host: id,
        pass: hash(password, code),
        locked: false,
        live: false,
        last: now,
        chat: [],
        banned: [],
        saved: 0,
      });
    }
    if (!/^[A-Z2-9]{6}$/.test(code))
      return error("Enter a six-character room code");
    const r = await load(code);
    if (!r) return error("Room not found");
    const s = r.g.s,
      players = r.players,
      online = () => Object.values(players).filter((x) => now - x.seen < 12000);
    if (r.banned.includes(id)) return error("Removed by host");
    let me = players[id];
    if (!me) {
      if (!["create", "join"].includes(type))
        return error("Join this room again");
      if (r.locked || (r.live && !s.late)) return error("Room is locked");
      if (r.pass && hash(password, code) !== r.pass)
        return error("Incorrect password");
      if (online().length >= s.cap) return error("Room full");
      me = players[id] = {
        id,
        name,
        pos: [0, 1.6, 2, 0],
        ready: false,
        seen: now,
        color: colors[online().length % colors.length],
      };
    }
    if (now - me.seen >= 12000 && online().length >= s.cap)
      return error("Room full");
    me.seen = now;
    if (!players[r.host] || now - players[r.host].seen > 25000)
      r.host = online()[0]?.id || id;
    const host = r.host === id;
    let panel;
    const chat = (msg: string) => {
      r.chat = [...r.chat.slice(-39), me.name + ": " + msg];
      notify(s, r.chat.at(-1)!);
    };
    if (r.live) tick(r.g, Math.max(0, Math.min(2, (now - r.last) / 1000)));
    r.last = now;
    const { w, h, points } = mapFor(s.c, s.l);
    if (
      a.l === s.l &&
      Array.isArray(a.pos) &&
      a.pos.length === 4 &&
      a.pos.every(Number.isFinite) &&
      Math.abs(a.pos[0]) < w &&
      Math.abs(a.pos[2]) < h + 2 &&
      a.pos[1] >= 0.5 &&
      a.pos[1] < 3
    )
      me.pos = a.pos;
    if (
      ["start", "lobby", "kick", "transfer", "lock", "late", "save"].includes(
        type,
      ) &&
      !host
    )
      return error("Host only");
    if (type === "start") {
      if (!r.live && !s.total && !s.l) {
        s.count = online().length;
        r.g = build(s, r.g.seed);
      }
      r.live = true;
    }
    if (type === "lobby") r.live = false;
    if (type === "lock") r.locked = !r.locked;
    if (type === "late") s.late = !s.late;
    if (type === "ready") me.ready = !me.ready;
    if (type === "leave") me.seen = 0;
    if (
      type === "kick" &&
      players[a.target] &&
      a.target !== id &&
      Object.hasOwn(players, a.target)
    ) {
      delete players[a.target];
      r.banned.push(a.target);
    }
    if (type === "transfer" && online().some((x) => x.id === a.target))
      r.host = a.target;
    if (type === "chat") chat(String(a.value).slice(0, 180));
    if (type === "save") notify(s, "Checkpoint saved");
    if (r.live && a.l === s.l) {
      if (type === "hint" && !host) chat("Requesting a team hint");
      else if (["use", "solve", "hint", "note", "next"].includes(type)) {
        if (type === "use" || type === "solve" || type === "next") {
          const point =
            points[
              type === "next" || ["aux", "phase", "echo"].includes(a.id)
                ? "exit"
                : a.id
            ];
          if (
            !Array.isArray(point) ||
            Math.hypot(point[0] - me.pos[0], point[1] - me.pos[2]) >
              (type === "next" ? 1.25 : 3.45)
          )
            return error("Move closer");
        }
        panel = act(r.g, a);
        if (type === "next" && s.l !== a.l)
          Object.values(players).forEach((p) => (p.pos = [0, 1.6, 2, 0]));
      }
    }
    if (type !== "sync" || now - r.saved > 12000) {
      r.saved = now;
      const state = structuredClone(r);
      writes = writes
        .catch(() => {})
        .then(async () => {
          await db
            .insert(escapes)
            .values({ code, state })
            .onConflictDoUpdate({ target: escapes.code, set: { state } });
        });
      await writes;
    }
    return Response.json({
      code,
      me: id,
      host: r.host,
      players: online(),
      live: r.live,
      locked: r.locked,
      chat: r.chat,
      s,
      panel,
    });
  } catch (err) {
    console.error(err);
    return error(
      "Room service unavailable. Check database setup or play solo.",
    );
  }
}
