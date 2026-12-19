import type { Config, Peer } from "./world";
import type { State, Panel } from "./data";
export const initial: Config = {
  volume: 55,
  effects: 60,
  ambient: 35,
  mute: false,
  sensitivity: 5,
  invert: false,
  fov: 72,
  brightness: 110,
  quality: 2,
  bob: true,
  hud: true,
  crosshair: true,
  motion: true,
};
export function read<T>(k: string, f: T): T {
  try {
    return JSON.parse(localStorage.getItem("ep." + k) || "null") ?? f;
  } catch {
    return f;
  }
}
export function store(k: string, v: unknown) {
  try {
    localStorage.setItem("ep." + k, JSON.stringify(v));
  } catch {}
}
let audio: AudioContext, master: GainNode, hum: GainNode, fx: GainNode;
export function sound(cfg: Config) {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.connect(audio.destination);
    hum = audio.createGain();
    hum.connect(master);
    fx = audio.createGain();
    fx.connect(master);
    for (const f of [46, 69, 92.4, 138.2]) {
      const o = audio.createOscillator();
      o.frequency.value = f;
      o.connect(hum);
      o.start();
    }
  }
  if (audio.state === "suspended") void audio.resume();
  master.gain.value = cfg.mute ? 0 : cfg.volume / 100;
  hum.gain.value = cfg.ambient * 0.00042;
  fx.gain.value = cfg.effects / 100;
}
export function tone(f: number, t = 0.09, delay = 0) {
  if (!audio) return;
  const o = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime + delay;
  o.type = f < 150 ? "triangle" : "sine";
  o.frequency.setValueAtTime(f, now);
  if (f < 150) o.frequency.exponentialRampToValueAtTime(30, now + t);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.17, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + t);
  o.connect(gain);
  gain.connect(fx);
  o.start(now);
  o.stop(now + t + 0.01);
}
export type Session = {
  s: State;
  players: Peer[];
  host: string;
  me: string;
  code: string;
  chat: string[];
  locked: boolean;
  live: boolean;
  panel?: Panel;
  error?: string;
};
let ws: WebSocket | undefined,
  failed = false;
export async function rpc(data: object): Promise<Session> {
  let token = read("token", "");
  if (!token) {
    token =
      crypto.randomUUID?.() ||
      Array.from(crypto.getRandomValues(new Uint8Array(18)), (n) =>
        n.toString(16).padStart(2, "0"),
      ).join("");
    store("token", token);
  }
  const body = JSON.stringify({ ...data, token });
  if (!failed && !ws && typeof WebSocket !== "undefined") {
    try {
      ws = new WebSocket(
        (location.protocol === "https:" ? "wss" : "ws") +
          "://" +
          location.host +
          "/play",
      );
      ws.onclose = () => {
        failed = true;
      };
      ws.onerror = () => {
        failed = true;
      };
    } catch {
      failed = true;
    }
  }
  if (ws?.readyState === 1 && !failed) {
    const socket = ws;
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        socket.close();
        failed = true;
        reject(new Error());
      }, 4000);
      socket.onmessage = (e) => {
        clearTimeout(t);
        resolve(JSON.parse(e.data));
      };
      socket.send(body);
    });
  }
  const res = await fetch("/api/game", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(6500),
  });
  return res.json();
}
