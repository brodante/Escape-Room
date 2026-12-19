// Run room construction headlessly with an inert canvas and renderer. Keep actual Three geometry and raycasting.
import ts from "typescript";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import * as T from "three";
const require = createRequire(import.meta.url),
  load = (path, source = readFileSync("src/game/" + path + ".ts", "utf8")) => {
    const lib = {};
    new Function(
      "require",
      "exports",
      ts.transpile(source, {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      }),
    )((id) => (id === "./data" ? data : id === "three" ? T : require(id)), lib);
    return lib;
  },
  data = load("data");
const source =
  readFileSync("src/game/world.ts", "utf8")
    .replace(
      /renderer\s*=\s*new T.WebGLRenderer[\s\S]*?scene.background/,
      `renderer={},canvas={};scene.background`,
    )
    .replace(
      /resize\(\);\s*window.addEventListener\(["']resize["'],\s*resize\)/,
      "",
    )
    .split(/const ray\s*=\s*new T.Raycaster/)[0] +
  `scene.updateMatrixWorld();return {hit,solid,movable,bed}}`;
const api = load("world", source);
global.document = {
  createElement: () => ({
    getContext: () =>
      new Proxy({}, { get: () => () => ({ addColorStop() {} }) }),
  }),
};
let missing = 0,
  tests = 0;
for (const [c, rooms] of data.levels.entries())
  for (const [l, room] of rooms.entries()) {
    const { hit, solid, bed, movable } = api.world(null, {
        s: { c, l },
        cfg: { fov: 72, quality: 1 },
      }),
      { w, h } = data.mapFor(c, l);
    if (bed.length) {
      solid.push([-w + 1.6, 0, 1.14, 0.59]);
      bed.forEach((m) => {
        m.position.y += 0.68;
        m.updateMatrixWorld();
      });
    }
    solid.push([movable[0].position.x, h - 1.45, 0.32, 0.33]);
    const grid = [[0, 2]],
      visited = new Set();
    for (const [x, z] of grid)
      for (const [a, b] of [
        [x + 0.22, z],
        [x - 0.22, z],
        [x, z + 0.22],
        [x, z - 0.22],
      ]) {
        const key = a.toFixed(2) + "," + b.toFixed(2);
        if (
          visited.has(key) ||
          Math.abs(a) >= w - 0.25 ||
          Math.abs(b) >= h - 0.25 ||
          solid.some(
            ([X, Z, W, H]) =>
              Math.abs(a - X) < W + 0.225 && Math.abs(b - Z) < H + 0.225,
          )
        )
          continue;
        visited.add(key);
        grid.push([a, b]);
      }
    for (const id of [
      "p0",
      "p2",
      "p3",
      "p4",
      "box",
      "a",
      "b",
      "c",
      "d",
      "e",
      "f",
      "vent",
      "chair",
      "book",
      "exit",
      ...(bed.length ? ["bed"] : []),
    ]) {
      tests++;
      let visible = false;
      const ray = new T.Raycaster();
      ray.far = 2.65;
      outer: for (const obj of hit.filter((o) => o.name === id))
        for (const [x, z] of grid)
          for (const y of [1.62, 1]) {
            const eye = new T.Vector3(x, y, z);
            if (eye.distanceTo(obj.position) > 2.5) continue;
            ray.set(eye, obj.position.clone().sub(eye).normalize());
            if (ray.intersectObjects(hit, false)[0]?.object.name === id) {
              visible = true;
              break outer;
            }
          }
      if (!visible) {
        console.error("blocked", room, id);
        missing++;
      }
    }
  }
console.log(tests, "ray targets tested;", missing, "not visible");
if (missing) process.exitCode = 1;
