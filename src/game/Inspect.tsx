import { useEffect, useState } from "react";
import { drive, grid } from "./arcade";
import { Panel } from "./data";
import { tone } from "./client";
import { RotateCw, Volume2 } from "lucide-react";
export default function Inspect({
  panel: q,
  submit,
}: {
  panel: Panel;
  submit: (v: string) => void;
}) {
  const [values, set] = useState<string[]>((q.start || []).map(String)),
    [digits, pin] = useState(""),
    [turn, rotate] = useState([0, 0, 1]),
    [film, load] = useState(false);
  const lamps = q.kind === "lamps",
    arcade = q.kind === "arcade",
    player = drive(values),
    switches = q.kind === "switch" || lamps,
    spin = q.kind === "rotate" || q.kind === "film",
    keys = q.keys || [],
    signal = q.signal,
    weight = values.reduce(
      (n, v) => n + Number(keys[+v]?.match(/\d+/)?.[0] || 0),
      0,
    ),
    limit = Number(q.body.match(/power: (\d+)/)?.[1] || 0);
  function play() {
    let delay = 0;
    for (const char of signal || "") {
      if (char === "·" || char === "−") {
        const t = char === "·" ? 0.12 : 0.38;
        tone(750, t, delay);
        delay += t + 0.12;
      } else delay += 0.18;
    }
  }
  useEffect(() => {
    if (signal) play();
  }, [signal]);
  return (
    <>
      <h2>{q.title}</h2>
      {!q.kind ? (
        <>
          <div
            className="inspect"
            onWheel={(e) =>
              rotate([
                turn[0],
                turn[1],
                Math.min(1.6, Math.max(0.6, turn[2] - e.deltaY * 0.001)),
              ])
            }
            onPointerDown={(e) =>
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            onPointerMove={(e) => {
              if (e.buttons)
                rotate([
                  turn[0] - e.movementY * 0.5,
                  turn[1] + e.movementX * 0.5,
                  turn[2],
                ]);
            }}
          >
            <article
              style={{
                transform: `rotateX(${turn[0]}deg) rotateY(${turn[1]}deg) scale(${turn[2]})`,
              }}
            >
              <strong>{q.title}</strong>
              <hr />
              {q.body}
              <span>EP &nbsp; // &nbsp; ARCHIVE</span>
            </article>
          </div>
          <small>Drag to rotate • Scroll to zoom</small>
        </>
      ) : (
        <>
          <p>{q.body}</p>
          {signal && (
            <button onClick={play}>
              <Volume2 />
              {signal}
            </button>
          )}
          {q.kind === "pin" ? (
            <input
              placeholder="Enter digits"
              inputMode="numeric"
              autoFocus
              value={digits}
              onChange={(e) =>
                pin(e.target.value.replace(/\D/g, "").slice(0, 9))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") submit(digits);
              }}
            />
          ) : spin ? (
            <>
              {q.kind === "film" && !film ? (
                <button onClick={() => load(true)}>Load film B • 1 + 2</button>
              ) : (
                <div className="keys">
                  {values.map((v, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        set(
                          values.map((x, j) =>
                            j === i || (q.linked && j === i + 1)
                              ? String((+x + 1) % 4)
                              : x,
                          ),
                        );
                        tone(195);
                      }}
                    >
                      {keys[+v]}
                      <RotateCw size={14} />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              {arcade ? (
                <div className="arcade">
                  {grid.flatMap((row, y) =>
                    row.split("").map((tile, x) => (
                      <span
                        key={y * 8 + x}
                        style={{
                          background: tile === "#" ? "#24536b" : "#08191b",
                        }}
                      >
                        {player.x === x && player.y === y
                          ? "▣"
                          : ((x === 6 && y === 6) || (x === 4 && y === 2)) &&
                              !player.cargo.has(x + "," + y)
                            ? "◆"
                            : tile === "X"
                              ? "X"
                              : ""}
                      </span>
                    )),
                  )}
                </div>
              ) : lamps ? (
                <h3>
                  {keys
                    .map((_, i) =>
                      [i - 1, i, i + 1].filter((j) => values.includes("" + j))
                        .length % 2
                        ? "ON"
                        : "OFF",
                    )
                    .join(" / ")}
                </h3>
              ) : switches ? (
                <p className={limit && weight > limit ? "orange" : ""}>
                  {weight}{" "}
                  {limit
                    ? weight > limit
                      ? "• Overload"
                      : weight < limit
                        ? "• Under capacity"
                        : "• At capacity"
                    : "kg"}
                </p>
              ) : (
                <h3>
                  {Array.from(
                    { length: q.n! },
                    (_, i) => values[i] || "＿",
                  ).join("  ")}
                </h3>
              )}
              <div className="keys">
                {keys.map((k, i) => (
                  <button
                    key={i}
                    className={switches && values.includes("" + i) ? "hot" : ""}
                    onClick={() => {
                      tone(240 + i * 70);
                      if (switches)
                        set(
                          values.includes("" + i)
                            ? values.filter((x) => x !== "" + i)
                            : [...values, "" + i].sort(),
                        );
                      else if (values.length < (arcade ? 55 : q.n!))
                        set([...values, k]);
                    }}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="row">
            <button
              onClick={() => {
                set((q.start || []).map(String));
                pin("");
              }}
            >
              Reset
            </button>
            <button
              className="hot"
              disabled={q.kind === "film" && !film}
              onClick={() =>
                submit(q.kind === "pin" ? digits : values.join("|"))
              }
            >
              Confirm
            </button>
          </div>
        </>
      )}
    </>
  );
}
