"use client";
import { useEffect, useRef, useState } from "react";
import {
  UserRound,
  UsersRound,
  LogIn,
  Settings,
  Info,
  Maximize,
  Volume2,
  VolumeX,
  ChevronsRight,
  ArrowLeft,
  Play,
  Copy,
  Link2,
  Share2,
  Crown,
  Check,
  Lock,
  Notebook,
  Briefcase,
  Lightbulb,
  Trophy,
  Pause,
  Send,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import {
  names,
  stories,
  levels,
  Game,
  Act,
  Panel,
  defaults,
  time,
  modes,
  delays,
  badges,
} from "@/game/data";
import { act, fresh, tick } from "@/game/engine";
import { read, store, sound, tone, rpc, initial, Session } from "@/game/client";
import type { Link, Config } from "@/game/world";
import Inspect from "@/game/Inspect";
const github = "https://github.com/brodante";
function Credit() {
  return (
    <a
      className="credit"
      href={github}
      target="_blank"
      rel="noopener noreferrer"
    >
      <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor">
        <path d="M12 1A11 11 0 0 0 8.52 22.44c.55.1.75-.24.75-.53v-2.06c-3.06.67-3.7-1.3-3.7-1.3-.5-1.27-1.22-1.61-1.22-1.61-1-.68.08-.67.08-.67 1.1.08 1.68 1.14 1.68 1.14.98 1.68 2.57 1.19 3.2.91.1-.71.38-1.19.7-1.47-2.45-.27-5.02-1.22-5.02-5.44 0-1.2.43-2.19 1.14-2.96-.11-.28-.5-1.4.1-2.92 0 0 .93-.3 3.03 1.13a10.65 10.65 0 0 1 5.5 0c2.1-1.43 3.03-1.13 3.03-1.13.6 1.52.21 2.64.1 2.92.71.77 1.14 1.76 1.14 2.96 0 4.23-2.58 5.16-5.03 5.44.4.34.75 1.01.75 2.04v3.02c0 .3.2.64.76.53A11 11 0 0 0 12 1Z" />
      </svg>
      Created by <b>Brodante</b>
    </a>
  );
}
function SettingsView({
  cfg,
  change,
}: {
  cfg: Config;
  change: (a: Config) => void;
}) {
  return (
    <>
      <h2>Settings</h2>
      {Object.entries({
        volume: "Master volume",
        effects: "Effects",
        ambient: "Ambient sound",
        mute: "Mute",
        sensitivity: "Mouse sensitivity",
        invert: "Invert Y",
        fov: "Field of view",
        brightness: "Brightness",
        quality: "Graphics quality",
        bob: "Head bob",
        motion: "Motion effects",
        hud: "HUD",
        crosshair: "Crosshair",
      }).map(([key, label]) => {
        const k = key as keyof Config,
          val = cfg[k],
          range = (
            {
              sensitivity: [1, 12],
              fov: [50, 100],
              brightness: [70, 160],
              quality: [0, 3],
            } as Record<string, number[]>
          )[k] || [0, 100];
        return (
          <label key={k}>
            {label}
            {typeof val === "boolean" ? (
              <input
                type="checkbox"
                checked={val}
                onChange={() => change({ ...cfg, [k]: !val })}
              />
            ) : (
              <span className="range">
                <input
                  type="range"
                  min={range[0]}
                  max={range[1]}
                  value={val}
                  onChange={(e) => change({ ...cfg, [k]: +e.target.value })}
                />
                {k === "quality"
                  ? ["Low", "Medium", "High", "Ultra"][val]
                  : val}
              </span>
            )}
          </label>
        );
      })}
      <button onClick={() => change(initial)}>
        <RotateCcw /> Restore defaults
      </button>
    </>
  );
}
export default function Page() {
  const [screen, screenTo] = useState("home"),
    [overlay, setOverlay] = useState(""),
    [cfg, setCfg] = useState(initial),
    [options, opt] = useState(defaults),
    [mult, multi] = useState(false),
    [name, setName] = useState(""),
    [password, setPass] = useState(""),
    [code, setCode] = useState(""),
    [message, msg] = useState(""),
    [prompt, aim] = useState(""),
    [notice, toast] = useState(""),
    [panel, show] = useState<Panel>(),
    [ready, setReady] = useState(false),
    [last, lastSave] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [, render] = useState(0);
  const root = useRef<HTMLDivElement>(null),
    game = useRef<Game | null>(null),
    session = useRef<Session | null>(null),
    link = useRef<Link | null>(null),
    target = useRef(""),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    page = useRef("home"),
    view = useRef(""),
    connected = useRef(""),
    queue = useRef(Promise.resolve()),
    processing = useRef(false),
    generation = useRef(0),
    fallback = useRef(false),
    saved = useRef(false);
  const net = session.current,
    s = net?.s || game.current?.s,
    host = !net || net.host === net.me,
    players = net?.players || [],
    live = screen === "game",
    c = options.c;
  function redraw() {
    render((x) => x + 1);
  }
  function note(text: string) {
    toast(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => toast(""), 4600);
  }
  function navigate(x: string) {
    page.current = x;
    screenTo(x);
  }
  function change(a: Config) {
    setCfg(a);
    store("config", a);
    sound(a);
    if (link.current) link.current.cfg = a;
  }
  function menu(x: string) {
    view.current = x;
    setOverlay(x);
    if (link.current) link.current.active = !x;
    if (x && document.pointerLockElement) document.exitPointerLock();
    msg("");
  }
  function resume() {
    if (!link.current || !ready) return;
    sound(cfg);
    const play = () => {
      if (page.current === "game") menu("");
    };
    if (fallback.current) return play();
    try {
      const el = root.current!;
      const result = el.requestPointerLock();
      result?.then(play).catch(() => {
        fallback.current = true;
        play();
        note("Pointer lock unavailable • use arrow keys or move the mouse");
      });
      if (!result) play();
    } catch {
      fallback.current = true;
      play();
      note("Use arrow keys to look around");
    }
  }
  function save() {
    const g = game.current;
    if (g) {
      const key = "solo" + g.s.c;
      store(key, { version: 1, g, at: Date.now() });
      store("last", key);
      lastSave(key);
    } else if (session.current) {
      store("last", session.current.code);
      lastSave(session.current.code);
    }
  }
  function back() {
    generation.current++;
    const r = session.current;
    if (r) void rpc({ type: "leave", code: r.code }).catch(() => {});
    save();
    connected.current = "";
    session.current = null;
    game.current = null;
    link.current = null;
    menu("");
    navigate("home");
    setPass("");
    aim("");
    toast("");
    fail("");
    wait(false);
    saved.current = false;
  }
  function sync(oldSerial: number, oldLevel: number, p?: Panel) {
    const st = session.current?.s || game.current?.s;
    if (!st) return;
    if (link.current) {
      link.current.s = st;
      link.current.peers =
        session.current?.players.filter((x) => x.id !== session.current?.me) ||
        [];
    }
    if (st.serial !== oldSerial && st.notice) {
      note(st.notice);
      tone(st.notice.startsWith("Hint") ? 850 : 310, 0.18);
      if (st.notice === "Exit released") tone(112, 0.9);
    }
    if (st.medals.length) {
      const all = read<string[]>("awards", []),
        newOnes = st.medals.filter((x) => !all.includes(x));
      if (newOnes.length) {
        store("awards", [...all, ...newOnes]);
        note("Achievement • " + newOnes.join(" + "));
      }
    }
    if (st.finish) {
      if (!saved.current) {
        saved.current = true;
        tone(440, 0.3);
        tone(660, 0.4, 0.25);
        tone(880, 0.6, 0.5);
        store("best" + st.c, Math.min(read("best" + st.c, Infinity), st.t));
        save();
      }
      menu("results");
      navigate("results");
      return;
    }
    if (session.current && !session.current.live) {
      menu("lobby");
      navigate("lobby");
    } else if (page.current !== "game" || oldLevel !== st.l) {
      aim("");
      menu("enter");
      navigate("game");
      setReady(false);
      fail("");
    } else if (p) {
      show(p);
      menu("inspect");
      tone(
        p.title === "Accepted"
          ? 690
          : p.body.startsWith("Incorrect")
            ? 92
            : 240,
        0.22,
      );
    }
    redraw();
  }
  function request(data: Record<string, unknown>) {
    const epoch = generation.current,
      join = ["join", "create"].includes(String(data.type)),
      poll = data.type === "sync";
    if (poll && processing.current) return;
    processing.current = true;
    if (join) wait(true);
    queue.current = queue.current.then(async () => {
      if (epoch !== generation.current) {
        processing.current = false;
        return;
      }
      const prev = session.current;
      try {
        const result = await rpc({
          code: connected.current,
          l: prev?.s.l,
          pos: link.current?.pos,
          ...data,
        });
        if (epoch !== generation.current) return;
        if (result.error) {
          if (poll && /Removed|full|again|not found/.test(result.error)) back();
          note(result.error);
          return;
        }
        connected.current = result.code;
        session.current = result;
        if (join) {
          store("name", name);
          save();
          setPass("");
        }
        sync(prev?.s.serial ?? result.s.serial, prev?.s.l ?? -1, result.panel);
      } catch {
        if (epoch === generation.current)
          note(
            poll
              ? "Connection interrupted • retrying…"
              : "Cannot reach room service. Retry or play solo.",
          );
      } finally {
        processing.current = false;
        if (join) wait(false);
      }
    });
  }
  function send(a: Act) {
    if (session.current) {
      request({ ...a });
      return;
    }
    const g = game.current;
    if (!g) return;
    const serial = g.s.serial,
      l = g.s.l,
      p = act(g, a);
    sync(serial, l, p);
    save();
  }
  function interact(id: string) {
    if (id === "next") {
      send({ type: "next" });
      return;
    }
    if (!id || view.current) return;
    target.current = id;
    tone(165);
    send({ type: "use", id });
  }
  function startSolo() {
    if (
      read("solo" + c, null) &&
      !confirm("Replace this campaign’s solo checkpoint?")
    )
      return;
    game.current = fresh({ ...options, cap: 1 });
    save();
    sync(0, -1);
  }
  function restore(key: string) {
    if (!key.startsWith("solo")) {
      setCode(key);
      request({ type: "join", code: key, name });
      return;
    }
    const slot = read<{ version: number; g: Game } | null>(key, null);
    if (
      !slot?.g?.p ||
      slot.version !== 1 ||
      !levels[slot.g.s?.c]?.[slot.g.s?.l]
    ) {
      note("Checkpoint unavailable. Start a new game.");
      return;
    }
    game.current = slot.g;
    save();
    sync(slot.g.s.serial, -1);
  }
  useEffect(() => {
    const a = read("config", initial);
    setCfg({ ...initial, ...a });
    lastSave(read("last", ""));
    setName(read("name", ""));
    const invite = new URLSearchParams(location.search).get("room");
    if (invite) {
      setCode(invite.toUpperCase().slice(0, 6));
      navigate("join");
    }
    const clock = setInterval(() => {
        const g = game.current;
        if (
          g &&
          page.current === "game" &&
          !["pause", "enter", "settings", "players"].includes(view.current)
        ) {
          const serial = g.s.serial;
          tick(g, 1);
          if (g.s.serial !== serial) sync(serial, g.s.l);
          if (!(g.s.t % 10)) save();
          redraw();
        }
        const st = session.current?.s || g?.s;
        if (page.current === "game" && st?.flags.radio)
          tone(
            [294, 370, 440, 554, 330][Math.floor(Date.now() / 1000) % 5],
            0.42,
          );
      }, 1000),
      poll = setInterval(() => {
        if (connected.current && page.current !== "results")
          request({ type: "sync" });
      }, 120);
    const lock = () => {
      if (page.current !== "game") return;
      if (document.pointerLockElement) {
        fallback.current = false;
        menu("");
      } else if (!view.current) menu("pause");
    };
    const visibility = () => {
      if (document.hidden && page.current === "game" && !view.current)
        menu("pause");
    };
    const unload = () => save();
    document.addEventListener("pointerlockchange", lock);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", unload);
    return () => {
      clearInterval(clock);
      clearInterval(poll);
      document.removeEventListener("pointerlockchange", lock);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", unload);
    };
  }, []);
  useEffect(() => {
    if (!live || !s) return;
    let disposed = false,
      cleanup: (() => void) | undefined;
    const b: Link = {
      s,
      peers: players.filter((x) => x.id !== net?.me),
      pos: [0, 1.62, 2, 0],
      cfg,
      active: false,
      aim: "",
      prompt: aim,
      send: interact,
      fx: tone,
    };
    link.current = b;
    import("@/game/world")
      .then(({ world }) => {
        if (disposed || !root.current) return;
        cleanup = world(root.current, b);
        setReady(true);
      })
      .catch(() =>
        fail(
          "WebGL 2 could not start. Enable hardware acceleration in a desktop browser.",
        ),
      );
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [live, s?.l, cfg.quality]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat) return;
      const k = e.code;
      if (k === "Escape") {
        if (live) {
          if (view.current === "enter") back();
          else menu("pause");
        } else if (!net) navigate("home");
        return;
      }
      if (!live || view.current) return;
      if (["KeyE", "Tab", "KeyT", "KeyJ"].includes(k)) e.preventDefault();
      if (k === "KeyE") interact(link.current?.aim || "");
      if (k === "Tab") menu("inventory");
      if (k === "KeyJ") menu("journal");
      if (k === "KeyT" && session.current) menu("chat");
    }
    function click(e: MouseEvent) {
      if (!live || view.current) return;
      const b = link.current;
      if (!b?.aim) return;
      if (e.button === 1) {
        if (net) send({ type: "chat", value: "Ping • " + prompt });
        else note(prompt);
      } else interact(b.aim);
    }
    window.addEventListener("keydown", key);
    window.addEventListener("mousedown", click);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("mousedown", click);
    };
  }, [live, prompt, net]);
  function select(online: boolean) {
    multi(online);
    navigate("campaigns");
  }
  function field(
    label: string,
    value: string,
    write: (v: string) => void,
    placeholder: string,
    type = "text",
  ) {
    return (
      <label>
        {label}
        <input
          value={value}
          type={type}
          maxLength={
            label === "Room code" ? 6 : label === "Your name" ? 20 : 32
          }
          onChange={(e) => write(e.target.value)}
          placeholder={placeholder}
        />
      </label>
    );
  }
  const identity = field("Your name", name, setName, "Guest"),
    pass = field("Password", password, setPass, "Optional", "password");
  const settings = <SettingsView cfg={cfg} change={change} />,
    slot = read<{ g: Game; at: number } | null>("solo" + c, null),
    best = read("best" + c, 0),
    awards = read<string[]>("awards", []);
  const people = net && (
    <>
      <div className="code">
        <b>{net.code}</b>
        <button title="Copy room code" onClick={() => copy(net.code)}>
          <Copy />
        </button>
        <button onClick={() => copy(location.origin + "/?room=" + net.code)}>
          <Link2 />
          Invite link
        </button>
        {typeof navigator !== "undefined" && !!navigator.share && (
          <button
            onClick={() =>
              navigator
                .share({ url: location.origin + "/?room=" + net.code })
                .catch(() => {})
            }
          >
            <Share2 />
          </button>
        )}
      </div>
      <small>
        {players.length} / {s?.cap} CONNECTED
      </small>
      {players.map((a) => (
        <div className="row person" key={a.id}>
          <UserRound color={"#" + a.color.toString(16)} />
          {a.name} {a.id === net.me ? "(you)" : ""}
          {a.id === net.host && <Crown />}
          {a.ready && <Check />}
          {host && a.id !== net.me && (
            <>
              <button
                onClick={() => request({ type: "transfer", target: a.id })}
              >
                Make host
              </button>
              <button onClick={() => request({ type: "kick", target: a.id })}>
                Kick
              </button>
            </>
          )}
        </div>
      ))}
      {host && (
        <div className="row">
          <button onClick={() => request({ type: "lock" })}>
            <Lock />
            {net.locked ? "Unlock" : "Lock"} room
          </button>
          <button onClick={() => request({ type: "late" })}>
            Late join: {s?.late ? "on" : "off"}
          </button>
        </div>
      )}
    </>
  );
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      note("Copied to clipboard");
    } catch {
      window.prompt("Copy invitation", text);
    }
  }
  const compose = (type: string) => (
    <form
      className="row"
      onSubmit={(e) => {
        e.preventDefault();
        if (message.trim()) send({ type, value: message });
        msg("");
      }}
    >
      <input
        placeholder={type === "note" ? "Add shared note" : "Message team"}
        maxLength={180}
        value={message}
        onChange={(e) => msg(e.target.value)}
      />
      <button>
        <Send />
      </button>
    </form>
  );
  const goBack = (
    <button
      className="plain"
      onClick={() => navigate(screen === "configure" ? "campaigns" : "home")}
    >
      <ArrowLeft />
      Back
    </button>
  );
  return (
    <main
      className={cfg.motion ? "" : "still"}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        sound(cfg);
        if ((e.target as HTMLElement).closest("button")) tone(320, 0.055);
      }}
    >
      {!live && <div className="backdrop" />}
      {screen === "home" && (
        <div className="utilities">
          <button
            title={cfg.mute ? "Enable sound" : "Mute sound"}
            onClick={() => change({ ...cfg, mute: !cfg.mute })}
          >
            {cfg.mute ? <VolumeX /> : <Volume2 />}
          </button>
          <button
            title="Toggle fullscreen"
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await document.documentElement.requestFullscreen();
              } catch {
                note("Fullscreen is blocked here. Try F11.");
              }
            }}
          >
            <Maximize />
          </button>
        </div>
      )}
      {screen === "home" ? (
        <div className="home">
          <div className="brand">
            <h1>
              <span>
                Escape
                <i>
                  <em />
                  <em />
                  <em />
                </i>
              </span>
              <span>Protocol</span>
            </h1>
            <div className="motto">Think Together. Escape Together.</div>
          </div>
          <nav>
            {last && (
              <button onClick={() => restore(last)}>
                <Play />
                Continue game
                <ChevronsRight />
              </button>
            )}
            <button onClick={() => select(false)}>
              <UserRound />
              Single Player
              <ChevronsRight />
            </button>
            <button onClick={() => select(true)}>
              <UsersRound />
              Create Room
              <ChevronsRight />
            </button>
            <button onClick={() => navigate("join")}>
              <LogIn />
              Join Room
              <ChevronsRight />
            </button>
            <hr />
            <button onClick={() => navigate("settings")}>
              <Settings />
              Settings
              <ChevronsRight />
            </button>
            <button onClick={() => navigate("credits")}>
              <Info />
              Credits
              <ChevronsRight />
            </button>
          </nav>
        </div>
      ) : live && s ? (
        <>
          <div ref={root} className="world" />
          {!overlay && (
            <>
              {cfg.hud && (
                <>
                  <div className="location">
                    <small>
                      {names[s.c]} &nbsp; / &nbsp; 0{s.l + 1}
                    </small>
                    <h3>{levels[s.c][s.l]}</h3>
                  </div>
                  <div className="status">
                    {s.timer && time(s.t)} <UsersRound /> {players.length || 1}
                  </div>
                  <div className="tips">
                    [TAB] Inventory &nbsp; [J] Journal &nbsp;{" "}
                    {net && "[T] Chat   "}[ESC] Menu
                  </div>
                </>
              )}
              {cfg.crosshair && <div className="cross">+</div>}
              {prompt && <div className="prompt">[E] {prompt}</div>}
            </>
          )}
          {overlay && (
            <div className="shade">
              <section key={overlay} className="dialog">
                <small>
                  {names[s.c]} / {levels[s.c][s.l]}
                </small>
                {overlay === "enter" ? (
                  <>
                    <h2>{levels[s.c][s.l]}</h2>
                    <p>
                      {error ||
                        (!s.l
                          ? stories[s.c]
                          : "Find the route to " +
                            (levels[s.c][s.l + 1] || "the outside") +
                            ".")}
                    </p>
                    <p>
                      WASD move • Mouse look • E inspect • F flashlight
                      <br />
                      Shift sprint • Ctrl crouch • Space jump
                      <br />
                      Tab inventory • J journal • Esc menu & hints
                    </p>
                    {!error && (
                      <button
                        className="hot"
                        onClick={resume}
                        disabled={!ready}
                      >
                        <Play />
                        {ready ? "Click to enter" : "Loading • Brodante"}
                      </button>
                    )}
                    <button onClick={back}>Main menu</button>
                  </>
                ) : overlay === "pause" ? (
                  <>
                    <h2>{net ? "Game menu" : "Paused"}</h2>
                    {net && (
                      <p>
                        {net.code} • {players.length} connected
                      </p>
                    )}
                    <button className="hot" onClick={resume}>
                      <Play />
                      Resume game
                    </button>
                    <button onClick={() => send({ type: "hint" })}>
                      <Lightbulb />
                      {net && host ? "Send team hint" : "Request hint"}
                    </button>
                    {host && Object.values(s.tiers).some((n) => n >= 3) && (
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              "Reveal a solution if three hints were used for the current puzzle?",
                            )
                          )
                            send({ type: "hint", value: "reveal" });
                        }}
                      >
                        Reveal solution
                      </button>
                    )}
                    <button onClick={() => menu("journal")}>
                      <Notebook />
                      Shared journal
                    </button>
                    <button onClick={() => menu("inventory")}>
                      <Briefcase />
                      Inventory
                    </button>
                    {net && (
                      <button onClick={() => menu("players")}>
                        <UsersRound />
                        Players
                      </button>
                    )}
                    <button onClick={() => menu("settings")}>
                      <Settings />
                      Settings
                    </button>
                    {host && (
                      <button
                        onClick={() => {
                          if (net) request({ type: "save" });
                          else {
                            save();
                            note("Checkpoint saved");
                          }
                        }}
                      >
                        Save game
                      </button>
                    )}
                    {net && host && (
                      <button onClick={() => request({ type: "lobby" })}>
                        Return team to lobby
                      </button>
                    )}
                    <button onClick={back}>Save & leave</button>
                  </>
                ) : (
                  <>
                    {overlay === "inspect" && panel && (
                      <Inspect
                        panel={panel}
                        submit={(value) =>
                          send({ type: "solve", id: target.current, value })
                        }
                      />
                    )}
                    {overlay === "settings" && settings}
                    {overlay === "players" && people}
                    {overlay === "journal" && (
                      <>
                        <h2>Shared journal</h2>
                        {compose("note")}
                        {[...s.notes].reverse().map((x, i) => (
                          <p key={i}>Note • {x}</p>
                        ))}
                        {[...s.journal].reverse().map((x, i) => (
                          <p className="entry" key={i}>
                            {x}
                          </p>
                        ))}
                      </>
                    )}
                    {overlay === "inventory" && (
                      <>
                        <h2>Inventory</h2>
                        <p>
                          Shared items apply automatically at compatible
                          devices.
                        </p>
                        {s.items.map((x, i) => (
                          <button
                            key={i}
                            onClick={() => {
                              show({
                                title: x.split(" • ")[0],
                                body:
                                  s.journal.find(
                                    (z) =>
                                      z.startsWith(x + "\n") ||
                                      z.endsWith("\n" + x),
                                  ) || x,
                              });
                              menu("inspect");
                            }}
                          >
                            <Briefcase />
                            {x}
                          </button>
                        ))}
                      </>
                    )}
                    {overlay === "chat" && net && (
                      <>
                        <h2>Team chat</h2>
                        {net.chat.map((x, i) => (
                          <p key={i}>{x}</p>
                        ))}
                        {compose("chat")}
                      </>
                    )}
                    <div className="sticky">
                      <button
                        className="hot"
                        disabled={!ready}
                        onClick={resume}
                      >
                        <Play />
                        Resume game
                      </button>
                      <button onClick={() => menu("pause")}>
                        <Pause />
                        Menu
                      </button>
                    </div>
                  </>
                )}
              </section>
            </div>
          )}
        </>
      ) : (
        <div className="shade">
          <section
            className={screen === "campaigns" ? "wide" : "dialog"}
            key={screen}
          >
            {screen !== "results" && screen !== "lobby" && goBack}
            {screen === "settings" && settings}
            {screen === "credits" && (
              <>
                <h2>Escape Protocol</h2>
                <small>CREATED BY</small>
                <h3>Brodante</h3>
                <p>
                  Project author • Brodante
                  <br />© 2026 Brodante
                </p>
                <a href={github} target="_blank" rel="noopener noreferrer">
                  github.com/brodante ↗
                </a>
                <p>
                  Built with Three.js, Next.js, React, Drizzle and ws. Icons by
                  Lucide. Anton, Barlow Condensed and IBM Plex Mono under the
                  SIL Open Font License.
                </p>
                <h3>Achievements</h3>
                <p>
                  {awards.join(" • ") || "No achievements yet."}{" "}
                  {badges.every((x) => awards.includes(x)) &&
                    " • Master Escapist"}
                </p>
                <a href="/escape-protocol.zip" download>
                  Download project ZIP ↓
                </a>
              </>
            )}
            {screen === "campaigns" && (
              <>
                <small>{mult ? "CREATE ROOM" : "SINGLE PLAYER"} / 01</small>
                <h2>Select campaign</h2>
                <div className="cards">
                  {names.map((x, i) => (
                    <button
                      key={x}
                      onClick={() => {
                        opt({ ...options, c: i });
                        navigate("configure");
                      }}
                    >
                      <div
                        style={{
                          backgroundPosition: `${(i % 2) * 100}% ${(Math.floor(i / 2) * 100) / 3}%`,
                        }}
                      />
                      <h3>{x}</h3>
                      <small>
                        0{levels[i].length} LEVELS &nbsp; / &nbsp;{" "}
                        {levels[i].length * 12} MIN
                      </small>
                      <p>{stories[i]}</p>
                    </button>
                  ))}
                </div>
              </>
            )}
            {screen === "configure" && (
              <>
                <small>{mult ? "CREATE ROOM" : "SINGLE PLAYER"} / 02</small>
                <h2>Escape the {names[c]}</h2>
                {!mult && slot?.g?.s && (
                  <small>
                    {Math.round(
                      (100 * slot.g.s.total) /
                        (levels[c].length * (6 + slot.g.s.d)),
                    )}
                    % solved • {slot.g.s.secret} secrets • {modes[slot.g.s.d]}
                  </small>
                )}
                <p>
                  {levels[c].length} areas •{" "}
                  {levels[c].length * (6 + options.d)} puzzles
                  {best ? " • Best " + time(best) : ""}
                </p>
                {mult && (
                  <>
                    {identity}
                    {field(
                      "Room name",
                      options.title,
                      (v) => opt({ ...options, title: v }),
                      "Night Shift",
                    )}
                    {pass}
                    <label>
                      Max players
                      <input
                        type="number"
                        min="1"
                        max="12"
                        value={options.cap}
                        onChange={(e) =>
                          opt({
                            ...options,
                            cap: Math.min(
                              12,
                              Math.max(1, Math.round(+e.target.value)),
                            ),
                          })
                        }
                      />
                    </label>
                  </>
                )}
                <label>
                  Difficulty
                  <select
                    value={options.d}
                    onChange={(e) =>
                      opt({
                        ...options,
                        d: +e.target.value,
                        delay: delays[+e.target.value],
                      })
                    }
                  >
                    {modes.map((x, i) => (
                      <option value={i} key={x}>
                        {x}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Automatic hints
                  <select
                    value={options.delay}
                    onChange={(e) =>
                      opt({ ...options, delay: +e.target.value })
                    }
                  >
                    {[0, 5, 6, 7, 8, 9, 10].map((x) => (
                      <option key={x} value={x}>
                        {x ? x + " minutes" : "Disabled"}
                      </option>
                    ))}
                  </select>
                </label>
                {(["timer", "late", "collision"] as const).map(
                  (x, i) =>
                    (mult || !i) && (
                      <label key={x}>
                        {["Show timer", "Late joining", "Player collision"][i]}
                        <input
                          type="checkbox"
                          checked={options[x]}
                          onChange={() => opt({ ...options, [x]: !options[x] })}
                        />
                      </label>
                    ),
                )}
                <button
                  className="hot"
                  disabled={busy}
                  onClick={() =>
                    mult
                      ? request({ type: "create", options, name, password })
                      : startSolo()
                  }
                >
                  {busy ? "Connecting…" : mult ? "Create room" : "Start game"}
                  <ChevronRight />
                </button>
                {!mult && slot?.g?.s && (
                  <button onClick={() => restore("solo" + c)}>
                    Continue • {levels[c][slot.g.s.l]} / {time(slot.g.s.t)}
                  </button>
                )}
              </>
            )}
            {screen === "join" && (
              <>
                <h2>Join room</h2>
                {identity}
                {field(
                  "Room code",
                  code,
                  (v) => setCode(v.toUpperCase().trim()),
                  "6 characters",
                )}
                {pass}
                <button
                  disabled={busy}
                  className="hot"
                  onClick={() =>
                    request({ type: "join", code, name, password })
                  }
                >
                  {busy ? "Connecting…" : "Join room"}
                  <LogIn />
                </button>
              </>
            )}
            {screen === "lobby" && net && s && (
              <>
                <small>MULTIPLAYER LOBBY</small>
                <h2>{s.title || "Night Shift"}</h2>
                <p>
                  Escape the {names[s.c]} • {modes[s.d]} •{" "}
                  {s.delay ? s.delay + " min hints" : "Manual hints"}
                </p>
                {people}
                {host ? (
                  <button
                    className="hot"
                    onClick={() => request({ type: "start" })}
                  >
                    Start game
                    <Play />
                  </button>
                ) : (
                  <button
                    className="hot"
                    onClick={() => request({ type: "ready" })}
                  >
                    Toggle ready
                  </button>
                )}
                {compose("chat")}
                {net.chat.slice(-3).map((x, i) => (
                  <p key={i}>{x}</p>
                ))}
                <button onClick={back}>Leave lobby</button>
              </>
            )}
            {screen === "results" && s && (
              <>
                <small>
                  ESCAPE THE {names[s.c]} / {modes[s.d]}
                </small>
                <h2>Escaped</h2>
                <h3>
                  <Trophy /> Rank{" "}
                  {
                    ["S+", "S", "A", "B", "C"][
                      Math.min(
                        4,
                        Math.max(
                          0,
                          Math.floor(
                            (s.hints * 2 +
                              s.bad * 0.5 +
                              s.t / 300 -
                              s.secret -
                              s.d * 2) /
                              7,
                          ),
                        ),
                      )
                    ]
                  }
                </h3>
                <p>
                  Completion time &nbsp; {time(s.t)}
                  <br />
                  Puzzles solved &nbsp; {s.total}
                  <br />
                  Secrets &nbsp; {s.secret} / {levels[s.c].length}
                  <br />
                  Hints &nbsp; {s.hints}
                  <br />
                  Incorrect attempts &nbsp; {s.bad}
                  <br />
                  Players &nbsp; {players.length || 1}
                </p>
                <p>{s.medals.join(" • ")}</p>
                <Credit />
                <button
                  className="hot"
                  onClick={() => {
                    back();
                    select(!!net);
                  }}
                >
                  Play again
                </button>
                <button onClick={back}>Main menu</button>
              </>
            )}
          </section>
        </div>
      )}
      {screen === "home" && (
        <footer>
          <Credit />
          <div>
            V.1.0.0 <i />
          </div>
        </footer>
      )}
      {notice && <aside onClick={() => toast("")}>{notice}</aside>}
    </main>
  );
}
