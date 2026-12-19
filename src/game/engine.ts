import { route as arcadeRoute, drive } from "./arcade";
import {
  Act,
  Options,
  Game,
  Panel,
  State,
  levels,
  names,
  stories,
  glyphs,
  dirs,
  themes,
  pad,
  badges,
} from "./data";
export function fresh(o: Options, seed = Math.floor(Math.random() * 1e9)) {
  const s: State = {
    ...o,
    l: 0,
    t: 0,
    last: 0,
    done: [],
    flags: {},
    items: [],
    journal: [stories[o.c]],
    notes: [],
    hints: 0,
    bad: 0,
    secret: 0,
    total: 0,
    finish: false,
    notice: "",
    serial: 0,
    tiers: {},
    cool: 0,
    medals: [],
    count: 1,
  };
  return build(s, seed);
}
export function build(s: State, seed: number): Game {
  let r = (seed + s.l * 98761) >>> 0;
  const rand = (n: number) => {
      r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
      return Math.floor((n * r) / 4294967296);
    },
    mix = <T>(a: T[]) => {
      const b = [...a];
      for (let i = b.length - 1; i > 0; i--) {
        const j = rand(i + 1);
        [b[i], b[j]] = [b[j], b[i]];
      }
      return b;
    };
  const { l, c, d } = s,
    ward = !c && !l,
    area = levels[c][l],
    g: Game = { s, seed, p: {}, docs: {} },
    doc = (id: string, title: string, body: string) =>
      (g.docs[id] = { title, body }),
    size = Math.min(6, 4 + Number(l > 2) + Number(d > 1 || s.count >= 4)),
    seq = mix(glyphs).slice(0, size),
    order = mix(seq.map((_, i) => i)),
    zones = ["North", "East", "South", "West", "Court", "Lift"].slice(0, size),
    route = order.map((i) => zones[i]).join(" → "),
    map = zones.map((x, i) => x + "   " + seq[i]).join("    /    ");
  const add = (
    id: string,
    title: string,
    body: string,
    kind: string,
    keys: string[],
    answer: string,
    hints: string[],
    needs: string[] = [],
    reward = "Relay seal",
    extra: Partial<Panel> = {},
  ) => {
    g.p[id] = {
      title,
      body,
      kind,
      keys,
      answer,
      hints,
      needs,
      reward,
      n: answer.split("|").length,
      ...extra,
    };
  };
  const power = (id: string, title: string, needs: string[], ward = false) => {
    const devices = ward
        ? ["Bedside", "Monitor", "Air", "Controller", "TV", "Emergency"]
        : ["Intake", "Beacon", "Fan", "Relay", "Pump", "Return"],
      units = ward ? [2, 4, 6, 5, 3, 3] : mix([2, 3, 4, 5, 6, 7]),
      on = ward
        ? [1, 3, 5]
        : mix([0, 1, 2, 3, 4, 5])
            .slice(0, 3)
            .sort((a, b) => a - b),
      cap = on.reduce((a, i) => a + units[i], 0);
    const active = on.map((i) => devices[i]),
      off = devices.filter((_, i) => !on.includes(i)),
      odd = [devices[on[2]], off[2]],
      manual = ward
        ? `The patient display and exit controller must stay on.\nAdd emergency illumination, not the bedside light.`
        : l % 3 === 0
          ? `${active[0]} and ${active[1]} are critical. One other line fills the remaining capacity exactly.`
          : l % 3 === 1
            ? `${off[0]} and ${off[1]} are damaged. Between ${mix(odd).join(" and ")}, use the ${units[on[2]] > units[devices.indexOf(off[2])] ? "heavier" : "lighter"} load. Keep the other two undamaged lines live.`
            : `Energize exactly three circuits. ${off[0]} is offline. Use ${active[1]} and ${active[0]}, then use the remaining capacity without waste.`;
    doc(
      "c",
      "Service manual",
      `${area} • Essential lines only\n${manual}\nIsolate all other loads before resetting.`,
    );
    add(
      id,
      title,
      `Available power: ${cap} units. Consult the service manual.`,
      "switch",
      devices.map((x, i) => x + " • " + units[i]),
      on.join("|"),
      [
        "Find the service manual.",
        "Three lines must remain live.",
        "Use " +
          active[0] +
          " with " +
          active[1] +
          ", then fill the remaining " +
          units[on[2]] +
          " units.",
      ],
      needs,
      "Power restored",
    );
  };
  doc(
    "f",
    "Evacuation plan",
    `${area}   /   Assembly route\n${route}\nDo not use the freight stairs.`,
  );
  doc(
    "frame",
    "Photograph",
    `A group outside the ${names[c].toLowerCase()}. Someone has scratched out all the faces but one.\nOn the back: “We left at 03:17. You stayed.”`,
  );
  doc(
    "book",
    "Night log",
    `03:${pad(11 + l)} — ${area} sealed.\n${l === levels[c].length - 1 ? "The last light outside belongs to you." : "Forward the remaining files to " + levels[c][l + 1] + "."}\n— B.`,
  );
  doc(
    "secret",
    "Hidden letter",
    `Fragment ${l + 1} / ${levels[c].length}\n` +
      [
        "I made the first lock to keep a memory safe.",
        "The second was for the ones who forgot.",
        "I kept a spare key under my tongue.",
        "Then I forgot what the key was for.",
        "When you get outside, don’t look back.",
        "Not every room wants to be remembered.",
        "Someone will have to turn out the lights.",
        "Leave this letter where you found it.",
      ][l] +
      "\n— Brodante",
  );
  doc(
    "card",
    "Staff card",
    "A. Reyes • Maintenance • 218\nExpired 09/21. Not valid for access.",
  );
  doc(
    "tv",
    "Closed circuit",
    "03:17:00   /   Tape ends here.\nNo input on the remaining feeds.",
  );
  if (ward) {
    const who = mix(["Morgan", "Taylor", "Blake"])[0],
      day = rand(26) + 1,
      month = rand(12) + 1,
      date = pad(day) + pad(month),
      tag = rand(80) + 12,
      num = String(1000 + rand(9000)),
      code = ["A", "B", "D", "G", "K", "M", "N", "U"],
      signals = ["·−", "−···", "−··", "−−·", "−·−", "−−", "−·", "··−"],
      pulse = mix(code).slice(0, 3),
      signal = pulse.map((x) => signals[code.indexOf(x)]).join(" / ");
    doc(
      "a",
      "Patient wristband",
      `WARD 04   /   ${tag}-B   /   O+\nName illegible • Film series B`,
    );
    doc(
      "b",
      "Admission register",
      `Ward 04 • DD/MM\n${tag}-A   Lee    19/04\n${tag}-B   ${who}    ${pad(day)}/${pad(month)}\n${tag + 1}-B   Silva    03/12\nFollow-up: ${who} 28/12`,
    );
    add(
      "p0",
      "Bedside drawer",
      "“The day they admitted me, then the month.”",
      "pin",
      [],
      date,
      [
        "Find something that identifies the patient.",
        "Compare the wristband to the register on the opposite desk.",
        "Enter admission day and month as four digits.",
      ],
      [],
      "Inspection mirror",
    );
    doc(
      "vent",
      "Inspection mirror",
      `Reflected service mark: ${num.split("").reverse().join(" ")}\nArrow points from RIGHT to LEFT.`,
    );
    add(
      "p1",
      "Service cover",
      "Maintenance combination • 4 digits",
      "pin",
      [],
      num,
      [
        "A mark is concealed behind the bed.",
        "Raise the bed, move the chair and take the mirror to the grille.",
        "Read the reflected digits from right to left. Look for the low cabinet in the rear right corner.",
      ],
      ["p0", "vent"],
      "Cabinet key",
    );
    power("p2", "Electrical board", ["p1"], true);
    doc(
      "book",
      "Clinical textbook",
      "Appendix • pulse alphabet\n" +
        code.map((x, i) => x + "   " + signals[i]).join("       "),
    );
    doc(
      "d",
      "Radiology report",
      `Ward 04  •  ${who}   /   Film B\nRegistration notches: top, right, bottom, left.\nTwo exposures required.`,
    );
    add(
      "p3",
      "Monitor • storage lock",
      "Translate the live signal.",
      "sequence",
      code,
      pulse.join("|"),
      [
        "Listen to the monitor.",
        "There is a chart inside a book.",
        "Each group of beats is one letter.",
      ],
      ["p2"],
      "Film B • 1",
      { signal },
    );
    doc("e", "Film sleeve", "Film B • 2  /  Ward 04\nRecovered from storage.");
    add(
      "p4",
      "X-ray viewer",
      "Load matching film. Rotate all four registration notches.",
      "film",
      dirs,
      "0|1|2|3",
      [
        "Find a second film in storage.",
        "Compare the film sleeve with the radiology report.",
        "Use the notch directions in the report.",
      ],
      ["p3", "e", "d"],
      "Exposure • " + map,
      { start: [2, 3, 1, 0] },
    );
  } else {
    const [topic, index, device] = themes[levels.slice(0, c).flat().length + l],
      tokens = mix(
        [
          ["Ward", "Bay", "Lift", "Lab", "Desk", "ICU"],
          ["Reed", "Lee", "Kai", "Ada", "Ray", "Max"],
          ["Ion", "Arc", "Flux", "Lux", "Nova", "Sol"],
          ["Ace", "Fox", "Jet", "Red", "Hex", "Lux"],
          ["Bell", "Rose", "Ivy", "May", "Ash", "Oak"],
          ["Art", "Math", "Bio", "Gym", "Lit", "Geo"],
          ["A1", "B2", "C3", "D4", "E5", "F6"],
          ["Park", "Pier", "Hill", "Oak", "West", "Bay"],
        ][c],
      ).slice(0, size),
      line = mix(tokens),
      clues = mix(
        line.slice(1).map((x, i) => `${x} immediately follows ${line[i]}.`),
      );
    doc("a", topic + " • slip I", clues.slice(0, 2).join("\n"));
    doc(
      "b",
      topic + " • slip II",
      clues.slice(2).join("\n") + "\nRead from first to last.",
    );
    add(
      "p0",
      topic,
      "Rebuild the lost order from two slips.",
      "sequence",
      tokens,
      line.join("|"),
      [
        "Compare both desks.",
        "Link the two order slips.",
        "Begin with the entry that never follows another.",
      ],
      [],
      "Archive strip • " + line[0],
    );
    const variant = (c * 7 + l) % 4;
    if (variant === 1) {
      const times = line.map(
          (_, i) => pad(7 + 2 * i) + ":" + pad(10 + rand(48)),
        ),
        list = mix(line.map((x, i) => x + " • " + times[i]));
      doc(
        "a",
        topic + " • log",
        list.slice(0, 2).join("\n") + "\nAll stamps in local time.",
      );
      doc(
        "b",
        topic + " • correction",
        list.slice(2).join("\n") +
          "\nThe clock on " +
          line[0] +
          " ran 4 hours slow. Correct it first.",
      );
      const actual = [line[1], line[0], ...line.slice(2)];
      if (times[0].slice(3) > times[2].slice(3))
        actual.splice(1, 2, line[2], line[0]);
      if (times[0].slice(3) === times[2].slice(3))
        g.docs.b.body += " Break ties by earlier original timestamp first.";
      Object.assign(g.p.p0, {
        body: "Arrange the log chronologically, including any correction.",
        answer: actual.join("|"),
        hints: [
          "Read the two logs.",
          "One clock is slow, not fast.",
          "Add four hours to the corrected stamp, then sort.",
        ],
        reward: "Archive strip • " + actual[0],
      });
    }
    if (variant === 2) {
      const slots = mix(line.map((_, i) => i)),
        rows = slots.map((i) => line[i] + " : " + (i + 1) * 3 + " points");
      doc(
        "a",
        topic + " • roster",
        rows.slice(0, 2).join("\n") + "\nScoring: highest first.",
      );
      doc(
        "b",
        topic + " • results",
        rows.slice(2).join("\n") +
          "\nPenalty for " +
          line.at(-1) +
          ": subtract 5 points.",
      );
      const sorted = line.slice().reverse();
      [sorted[1], sorted[0]] = [sorted[0], sorted[1]];
      Object.assign(g.p.p0, {
        body: "Submit the final rankings after penalties.",
        answer: sorted.join("|"),
        hints: [
          "Find both sets of points.",
          "Apply the penalty in the results.",
          "Order by adjusted score, highest first.",
        ],
        reward: "Archive strip • " + sorted[0],
      });
    }
    const alphabet = mix(glyphs).slice(0, size),
      cipher = mix(tokens),
      translation = cipher.map((x) => alphabet[tokens.indexOf(x)]);
    doc(
      "vent",
      index,
      tokens.map((x, i) => x + " = " + alphabet[i]).join("   /   "),
    );
    doc(
      "d",
      "Dispatch tape",
      cipher.join(" → ") +
        "\nTransmit in " +
        (l % 2 ? "reverse" : "forward") +
        " order.",
    );
    add(
      "p1",
      index,
      "Translate the dispatch into symbols.",
      "sequence",
      glyphs,
      (l % 2 ? translation.reverse() : translation).join("|"),
      [
        "Check the grille beside the furniture.",
        "Move the chair and inspect the grille.",
        "Use the tape direction and index at the rear right service cabinet.",
      ],
      ["vent"],
      "Routing plate",
    );
    if (variant === 3 || (c === 5 && l === 3)) {
      const codes = ["·−", "−···", "−··", "−−·", "−·−", "−−"],
        msg = mix(tokens).slice(0, size - 1);
      doc(
        "vent",
        "Receiver chart",
        tokens.map((x, i) => x + "    " + codes[i]).join("\n"),
      );
      doc(
        "d",
        "Transmission rules",
        "Read the groups of tones from left to right.",
      );
      Object.assign(g.p.p1, {
        body: "Identify the callers from the receiver tones.",
        signal: msg.map((x) => codes[tokens.indexOf(x)]).join(" / "),
        keys: tokens,
        answer: msg.join("|"),
        n: msg.length,
        hints: [
          "Find the receiver chart.",
          "Check the grille after sliding the chair.",
          "Listen for short and long sounds or use the visual groups.",
        ],
      });
    }
    power("p2", area + " • Distributor", []);
    const target = tokens.map(() => rand(4)),
      start = target.map((v) => (v + 1 + rand(3)) % 4),
      linked = l > 1 || d >= 2;
    doc(
      "e",
      device,
      tokens.map((x, i) => x + " " + dirs[target[i]]).join("   /   "),
    );
    add(
      "p3",
      device,
      tokens.join("   •   ") +
        "\n" +
        (linked
          ? "Each wheel advances the next wheel too."
          : "Rotate to match the reference."),
      "rotate",
      dirs,
      target.join("|"),
      [
        "Look for a diagram on the rear cabinet.",
        "Match each label to its arrow.",
        "Align left to right, starting with " + tokens[0] + ".",
      ],
      ["p2", "e"],
      "Optical plate",
      { start, linked },
    );
    if (c === 3 && l === 2) {
      const solution = arcadeRoute();
      add(
        "p3",
        "Courier • 1987",
        "Slide until you hit a wall. Collect both diamonds, then stop on X.",
        "arcade",
        dirs,
        solution.join("|"),
        [
          "Use walls to stop your slide.",
          "Visit the lower right corner before heading up.",
          "Reach the exit after sweeping the centre row.",
        ],
        ["p2"],
        "Courier ticket",
      );
    }
    const weights = mix([1, 2, 4, 8, 16, 32]).slice(0, size),
      subset = mix(weights).slice(0, Math.floor(size / 2)),
      sum = subset.reduce((a, b) => a + b),
      selected = weights.flatMap((x, i) => (subset.includes(x) ? [i] : []));
    doc(
      "book",
      "Balance sheet",
      `Loaded: ${sum + 13} kg\nEmpty carrier: 13 kg. Subtract tare.`,
    );
    add(
      "p4",
      "Counterweight • " + area,
      "Match net weight from the balance sheet.",
      "switch",
      weights.map((x) => x + " kg"),
      selected.join("|"),
      [
        "A book records the shipment.",
        "Subtract the empty carrier.",
        "Choose the largest weight below the target, then fill the remainder.",
      ],
      ["p0", "p1"],
      "Route plate • " + map,
    );
    if (variant === 2) {
      const scale = mix([3, 7, 11, 15, 19, 23]).slice(0, size),
        n = rand(size),
        m = (n + 1) % size;
      doc(
        "book",
        "Balance sheet",
        "Two weights. Combined mass: " +
          (scale[n] + scale[m]) +
          " kg. Difference: " +
          Math.abs(scale[n] - scale[m]) +
          " kg.",
      );
      Object.assign(g.p.p4, {
        keys: scale.map((x) => x + " kg"),
        answer: [n, m].sort().join("|"),
        body: "Find the missing pair of counterweights.",
        hints: [
          "Look for a balance sheet.",
          "Use both the total and the difference.",
          "Subtract the difference from the total and halve it for the lighter weight.",
        ],
      });
    }
    if (variant === 0) {
      const xs = mix([1, 2, 3, 4, 5, 6]).slice(0, size),
        sol = xs.map((n) => n % 2);
      const goal = xs.map(
        (_, i) => ((sol[i - 1] || 0) + sol[i] + (sol[i + 1] || 0)) % 2,
      );
      doc(
        "book",
        "Lamp test",
        "Desired row • " +
          goal.map((x) => (x ? "ON" : "OFF")).join(" / ") +
          "\nEach button toggles its adjacent lamps as well.",
      );
      Object.assign(g.p.p4, {
        title: "Light controller",
        kind: "lamps",
        keys: xs.map((_, i) => "L" + (i + 1)),
        answer: sol.flatMap((x, i) => (x ? [i] : [])).join("|"),
        body: "Reproduce the lamp test recorded in the book. Each switch toggles itself and both neighbours.",
        hints: [
          "Find the book.",
          "Set the first switch, then use the second to correct the first lamp.",
          "Work left to right. If the last lamp is wrong, invert the first switch and retry.",
        ],
      });
    }
  }
  if (d > 0) {
    let a = rand(5) + 2,
      b = rand(5) + 2;
    add(
      "aux",
      "Reserve relay",
      `Repair the missing terms.\n${a}   ${a + b}   ${a + 3 * b}   ${a + 6 * b}   ?   ?\nEnter both numbers together.`,
      "pin",
      [],
      `${a + 10 * b}${a + 15 * b}`,
      [
        "Review the auxiliary relay at the exit.",
        "Look at the gaps between numbers.",
        "Increase each gap by " + b + ".",
      ],
      ["p3"],
      "Reserve fuse",
    );
  }
  if (d > 1) {
    const arr = mix(glyphs);
    add(
      "echo",
      "Echo buffer",
      arr.join("   ") +
        "\nReturn every second signal, starting with the second, in reverse.",
      "sequence",
      glyphs,
      [arr[5], arr[3], arr[1]].join("|"),
      [
        "Check the echo buffer.",
        "Count positions from one.",
        "Choose positions six, four, two.",
      ],
      ["aux"],
      "Echo seal",
    );
  }
  if (d > 2)
    add(
      "phase",
      "Phase coupling",
      "Make every dial point north. Each dial advances its right neighbour.",
      "rotate",
      dirs,
      "0|0|0|0|0",
      [
        "Look at the last relay.",
        "Work from left to right.",
        "Never touch a dial after aligning it.",
      ],
      ["echo"],
      "Phase seal",
      { linked: true, start: [1, 3, 2, 2, 1] },
    );
  add(
    "exit",
    area + " • Exit",
    "Follow the posted evacuation route.",
    "sequence",
    glyphs,
    order.map((i) => seq[i]).join("|"),
    [
      "The exit uses a route.",
      "Compare the route plate or exposure with the evacuation plan.",
      "Enter the symbols for each location in poster order.",
    ],
    Object.keys(g.p),
    "Exit released",
  );
  return g;
}
export function notify(s: State, text: string) {
  s.notice = text;
  s.serial++;
}
function award(s: State, name: string) {
  if (!s.medals.includes(name)) s.medals.push(name);
}
export function ready(g: Game, id: string) {
  return g.p[id].needs.every(
    (k) => g.s.done.includes(k) || (!g.p[k] && g.s.flags[k]),
  );
}
function hint(g: Game, manual = false, reveal = false) {
  const { s, p } = g;
  const id =
    Object.keys(p).find(
      (k) =>
        !s.done.includes(k) && ready(g, k) && (manual || !(s.tiers[k] >= 3)),
    ) || Object.keys(p).find((k) => !s.done.includes(k));
  if (!id) return;
  const q = p[id],
    tier = s.tiers[id] || 0;
  let msg = q.hints[tier];
  if (!ready(g, id)) {
    const unmet = q.needs.find((k) => !p[k] && !s.flags[k]);
    msg =
      (
        {
          vent: "Move the chair and check the wall grille. In the patient room, raise the bed and use the mirror first.",
          d: "Read the report on the right wall.",
          e: "Check the document on the rear cabinet.",
        } as Record<string, string>
      )[unmet || ""] || q.hints[0];
  } else if (tier >= 3 && manual && reveal)
    msg =
      "Solution: " +
      q.answer
        .split("|")
        .map((v) =>
          ["rotate", "film", "switch", "lamps"].includes(q.kind!)
            ? q.keys![+v]
            : v,
        )
        .join(" ");
  if (!msg || (!manual && tier >= 3)) {
    if (manual) notify(s, "Review the journal or select Reveal solution.");
    return;
  }
  const text = "Hint • " + q.title + " — " + msg;
  if (s.journal.includes(text)) {
    if (manual)
      notify(
        s,
        tier >= 3 ? "No new hint • use Reveal or review the journal" : msg,
      );
    return;
  }
  if (ready(g, id)) s.tiers[id] = tier + 1;
  s.last = s.t;
  s.hints++;
  notify(s, text);
  s.journal.push(text);
}
export function tick(g: Game, dt: number) {
  const s = g.s;
  if (s.finish) return;
  s.t += dt;
  if (s.delay && s.t - s.last >= s.delay * 60) hint(g);
}
export function act(g: Game, a: Act): Panel | undefined {
  const { s, p, docs } = g;
  let id = a.id || "",
    v = String(a.value || "").slice(0, 240);
  if (s.finish) return;
  if (a.type === "hint") {
    hint(g, true, v === "reveal");
    return;
  }
  if (a.type === "note" && v.trim()) {
    s.notes = [...s.notes.slice(-79), v];
    return;
  }
  if (a.type === "next" && s.done.includes("exit")) {
    award(s, "First Steps");
    if (!s.hints) award(s, "No Assistance");
    if (s.l === levels[s.c].length - 1) {
      s.finish = true;
      award(s, badges[s.c]);
      if (!s.hints) award(s, "Big Brain");
      if (s.count === 1) award(s, "Lone Wolf");
      if (s.count === 12) award(s, "Dream Team");
      if (s.secret === s.l + 1) award(s, "Detective");
      if (s.t < 600 * (s.l + 1)) award(s, "Speedrunner");
      return;
    }
    s.l++;
    s.last = s.t;
    s.items = [];
    s.done = [];
    s.flags = {};
    s.tiers = {};
    s.journal.push("— " + levels[s.c][s.l] + " —");
    Object.assign(g, build(s, g.seed));
    notify(s, levels[s.c][s.l]);
    return;
  }
  if (
    !["use", "solve"].includes(a.type) ||
    !Object.hasOwn(
      { ...docs, ...p, bed: 1, chair: 1, drawer: 1, radio: 1, lamp: 1, box: 1 },
      id,
    )
  )
    return;
  if (id === "box") id = "p1";
  if (["bed", "chair", "drawer", "radio", "lamp"].includes(id)) {
    s.flags[id] = +!s.flags[id];
    notify(
      s,
      (
        {
          bed: "Frame adjusted",
          chair: "Chair moved",
          drawer: s.flags.drawer ? "Drawer opened" : "Drawer closed",
          radio: "Radio " + (s.flags.radio ? "on" : "off"),
          lamp: "Lamp " + (s.flags.lamp ? "off" : "on"),
        } as Record<string, string>
      )[id],
    );
    return;
  }
  if (id === "tv") {
    s.flags.tv = ((s.flags.tv || 0) + 1) % 3;
    notify(
      s,
      [
        "Channel 1 • Archive",
        "Channel 2 • Station ident",
        "Channel 3 • No signal",
      ][s.flags.tv],
    );
    return;
  }
  const block = (body: string) => ({ title: "Locked", body });
  if (
    id === "vent" &&
    (!s.flags.chair ||
      (!s.c && !s.l && (!s.flags.bed || !s.done.includes("p0"))))
  )
    return block(
      !s.flags.chair
        ? "The chair holds the grille cable taut."
        : !s.flags.bed
          ? "The bed frame blocks the view."
          : "The marking is behind the grille. You need a mirror.",
    );
  if (id === "secret" && !s.flags.drawer) return;
  if (docs[id]) {
    const x = docs[id];
    if (!s.flags[id]) {
      s.flags[id] = 1;
      s.journal.push(x.title + "\n" + x.body);
      if (["a", "b", "c", "d", "e", "f", "book", "vent", "secret"].includes(id))
        s.last = s.t;
      if (id === "e" || id === "a" || id === "secret") {
        s.items.push(x.title);
        notify(s, "Collected • " + x.title);
      }
      if (id === "secret") s.secret++;
    }
    return x;
  }
  if (id === "exit")
    id =
      ["aux", "echo", "phase", "exit"].find(
        (k) => p[k] && !s.done.includes(k),
      ) || "exit";
  const q = p[id];
  if (!q) return;
  if (s.done.includes(id))
    return { title: q.title, body: "Completed • " + q.reward };
  if (!ready(g, id))
    return block(
      "Requires: " +
        q.needs
          .filter((k) => (p[k] ? !s.done.includes(k) : !s.flags[k]))
          .map((k) => p[k]?.reward.split(" • ")[0] || docs[k]?.title)
          .join(", "),
    );
  const { answer, hints, needs, reward, ...panel } = q;
  if (a.type === "solve") {
    if (s.t < s.cool)
      return {
        ...panel,
        body: `Resetting • ${Math.ceil(s.cool - s.t)}s\n` + panel.body,
      };
    let valid = v === answer;
    if (q.kind === "arcade") valid = drive(v.split("|")).win;
    if (q.kind === "lamps") {
      const pressed = v.split("|");
      const lights = (i: number, set: string[]) =>
        [i - 1, i, i + 1].filter((j) => set.includes(String(j))).length % 2;
      valid = q.keys!.every(
        (_, i) => lights(i, pressed) === lights(i, answer.split("|")),
      );
    }
    if (!valid) {
      s.bad++;
      if (s.bad >= 10) award(s, "Button Masher");
      s.cool = s.t + (s.d === 3 ? Math.min(12, s.bad + 2) : s.d === 2 ? 3 : 0);
      return { ...panel, body: "Incorrect • try again\n" + panel.body };
    }
    s.last = s.t;
    s.done.push(id);
    s.total++;
    s.items.push(reward);
    s.journal.push("Solved • " + q.title + "\n" + reward);
    notify(s, reward);
    return {
      title: "Accepted",
      body: reward + (id === "exit" ? " • Walk through the open door." : ""),
    };
  }
  return panel;
}
