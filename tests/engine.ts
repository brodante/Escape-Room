import assert from "node:assert/strict";
import { defaults, levels } from "../src/game/data";
import { act, fresh, tick, ready } from "../src/game/engine";
let count = 0;
for (let c = 0; c < 8; c++)
  for (let d = 0; d < 4; d++)
    for (let seed = 1; seed <= 20; seed++) {
      const g = fresh({ ...defaults, c, d }, seed),
        s = g.s;
      tick(g, 421);
      assert.equal(s.hints, 1);
      act(g, { type: "solve", id: "p0", value: "wrong" });
      assert.equal(s.bad, 1);
      tick(g, 15);
      assert.equal(s.done.length, 0);
      for (let l = 0; l < levels[c].length; l++) {
        assert.equal(l, s.l);
        assert(!s.finish);
        assert.equal(Object.keys(g.p).length, 6 + d);
        for (const id of ["chair", "bed", "drawer", ...Object.keys(g.docs)])
          act(g, { type: "use", id });
        for (const [id, q] of Object.entries(g.p)) {
          if (id === "p1") act(g, { type: "use", id: "vent" });
          assert(ready(g, id));
          if (q.kind === "sequence")
            assert(q.answer.split("|").every((x) => q.keys!.includes(x)));
          if (q.start) assert.equal(q.start.length, q.answer.split("|").length);
          const key = ["echo", "phase", "aux"].includes(id)
            ? "exit"
            : id === "p1"
              ? "box"
              : id;
          assert.equal(act(g, { type: "use", id: key })?.kind, q.kind);
          assert.equal(
            act(g, { type: "solve", id: key, value: q.answer })?.title,
            "Accepted",
          );
          assert(s.done.includes(id));
          count++;
        }
        act(g, { type: "next" });
      }
      assert(s.finish);
      assert.equal(s.total, levels[c].length * (6 + d));
    }
console.log(
  count,
  "puzzle transitions verified across all campaigns and modes",
);
