import * as T from "three";
import { State, levels, names, mapFor } from "./data";
export type Peer = {
  id: string;
  name: string;
  pos: number[];
  color: number;
  ready: boolean;
};
export type Config = {
  volume: number;
  ambient: number;
  effects: number;
  mute: boolean;
  sensitivity: number;
  invert: boolean;
  fov: number;
  brightness: number;
  quality: number;
  bob: boolean;
  hud: boolean;
  crosshair: boolean;
  motion: boolean;
};
export type Link = {
  s: State;
  peers: Peer[];
  pos: number[];
  cfg: Config;
  active: boolean;
  aim: string;
  prompt: (x: string) => void;
  send: (id: string) => void;
  fx: (f: number, t?: number) => void;
};
export function world(root: HTMLElement, b: Link) {
  const { c, l } = b.s,
    { w, h, hall, ward } = mapFor(c, l),
    room = levels[c][l],
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(b.cfg.fov, 1, 0.045, 70),
    renderer = new T.WebGLRenderer({
      antialias: b.cfg.quality >= 2,
      powerPreference: "high-performance",
    }),
    canvas = renderer.domElement;
  root.appendChild(canvas);
  scene.background = new T.Color(0x839ca2);
  scene.fog = new T.FogExp2(0x567680, 0.035);
  scene.add(camera);
  camera.rotation.order = "YXZ";
  camera.position.set(0, 1.62, 2);
  const resize = () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      [0.65, 0.9, 1, Math.min(devicePixelRatio, 1.6)][b.cfg.quality],
    );
    renderer.setSize(innerWidth, innerHeight);
  };
  resize();
  window.addEventListener("resize", resize);
  const geo = new T.BoxGeometry(),
    materials = new Map<string, T.Material>(),
    solid: number[][] = [],
    hit: T.Object3D[] = [],
    metal = "#55656b",
    iron = "#1a2930",
    cream = "#ded9c9",
    wood = c === 4 ? "#603024" : "#78553c",
    accent = [
      "#3b766f",
      "#455373",
      "#448ba7",
      "#643779",
      "#803b2a",
      "#3b6051",
      "#575b59",
      "#b5662c",
    ][c],
    warm = c === 4 || c === 5,
    light = warm ? 0xffc780 : c === 3 ? 0xdf68ff : 0xc6f9ff;
  const mat = (color: string) => {
    if (!materials.has(color))
      materials.set(
        color,
        color.startsWith("!")
          ? new T.MeshBasicMaterial({ color: color.slice(1) })
          : new T.MeshStandardMaterial({
              color,
              roughness: color === metal ? 0.38 : 0.78,
              metalness: color === metal ? 0.52 : 0.05,
            }),
      );
    return materials.get(color)!;
  };
  function box(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    color: string | T.Material,
    id = "",
    parent: T.Object3D = scene,
  ) {
    const a = new T.Mesh(geo, typeof color === "string" ? mat(color) : color);
    a.scale.set(X, Y, Z);
    a.position.set(x, y, z);
    a.name = id;
    parent.add(a);
    if (parent === scene) hit.push(a);
    return a;
  }
  const wall = (
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    color: string,
    id = "",
  ) => {
    solid.push([x, z, X / 2, Z / 2]);
    return box(x, y, z, X, Y, Z, color, id);
  };
  function texture(
    draw: (ctx: CanvasRenderingContext2D) => void,
    width = 512,
    height = 256,
  ) {
    const el = document.createElement("canvas");
    el.width = width;
    el.height = height;
    draw(el.getContext("2d")!);
    const t = new T.CanvasTexture(el);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function sign(
    text: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    rot = 0,
    bg = "#192729",
    fg = "#eef8ea",
    id = "",
  ) {
    const t = texture((ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = fg;
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 12, 492, 232);
      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.font = "bold 102px Arial";
      ctx.fillText(text, 256, 163, 454);
    });
    const a = box(
      x,
      y,
      z,
      width,
      height,
      0.018,
      new T.MeshBasicMaterial({ map: t }),
      id,
    );
    a.rotation.y = rot;
    return a;
  }
  function surface(
    color: string,
    repeatX: number,
    repeatY: number,
    tile = true,
  ) {
    const t = texture(
      (ctx) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 19000; i++) {
          ctx.fillStyle = Math.random() < 0.5 ? "#ffffff0a" : "#0000000e";
          ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 5);
        }
        if (tile) {
          ctx.strokeStyle = "#111a1960";
          ctx.lineWidth = 6;
          ctx.strokeRect(0, 0, 512, 512);
        }
      },
      512,
      512,
    );
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    return new T.MeshStandardMaterial({ map: t, roughness: 0.62 });
  }
  const floor = surface(
      c === 4 ? "#733d36" : c === 3 ? "#373347" : "#758484",
      Math.round(w * 3),
      Math.round(h * 3),
      c !== 4,
    ),
    paint = surface(
      warm ? "#d2b88e" : c === 3 ? "#443757" : "#b5bfba",
      6,
      2,
      false,
    );
  box(0, -0.06, 0, w * 2, 0.12, h * 2, floor);
  box(0, 3.54, 0, w * 2, 0.1, h * 2, surface("#99a3a4", 8, 8));
  for (const side of [-1, 1]) {
    for (const [y, height, col] of [
      [1.75, 3.5, paint],
      [0.59, 1.18, accent],
      [0.09, 0.18, iron],
      [1.2, 0.07, metal],
    ] as const) {
      const gap = y === 1.75 ? 0 : y === 0.59 ? 0.02 : 0.05;
      box(side * (w + 0.05 - gap), y, 0, 0.1, height, h * 2, col);
      box(
        (side * (w + 0.52)) / 2,
        y,
        -h - 0.05 + gap,
        w - 0.52,
        height,
        0.1,
        col,
      );
      if (side === 1) box(0, y, h + 0.05 - gap, w * 2, height, 0.1, col);
    }
    box(side * 0.94, 1.25, -h + 0.04, 0.15, 2.5, 0.23, metal);
    box(side * (w - 0.24), 3.19, 0, 0.1, 0.1, h * 2, metal);
    for (let i = -h + 1; i < h; i += 2.5)
      box(side * (w - 0.22), 3.2, i, 0.23, 0.2, 0.06, iron);
  }
  box(0, 3, -h, 2, 1, 0.2, accent);
  box(0, 2.45, -h, 2, 0.12, 0.24, metal);
  sign("EXIT", 0, 2.74, -h + 0.14, 0.83, 0.32, 0, "#b82c17");
  sign(room, 0, 3.18, -h + 0.14, 2.65, 0.35);
  box(0, -0.06, -h - 3, 8, 0.12, 6, metal);
  box(0, 1.9, -h - 5, 8, 4, 0.1, "!#dfecdc");
  for (const side of [-1, 1]) box(side * 1.04, 1.5, -h - 2, 0.12, 3, 4, accent);
  const door = box(
      0,
      1.2,
      -h,
      1.75,
      2.4,
      0.12,
      warm ? wood : "#30474b",
      "exit",
    ),
    doorBits = [door];
  for (const [x, y, X, Y, col] of [
    [0, 1.7, 0.75, 0.64, metal],
    [0, 1.7, 0.65, 0.55, "#121d23"],
    [0.57, 1.1, 0.28, 0.42, iron],
    [0.57, 1.2, 0.19, 0.08, "!#fb602c"],
    [0, 0.2, 1.65, 0.3, metal],
    [-0.56, 1, 0.28, 0.055, cream],
  ] as const)
    doorBits.push(box(x, y, -h + 0.084, X, Y, 0.065, col, "exit"));
  const hemi = new T.HemisphereLight(0xe0f9ff, 0x96867e, 0.82);
  scene.add(hemi);
  function bulb(
    x: number,
    y: number,
    z: number,
    col: number,
    power: number,
    radius: number,
  ) {
    const a = new T.PointLight(col, power, radius, 1.65);
    a.position.set(x, y, z);
    scene.add(a);
    return a;
  }
  const lamps: T.PointLight[] = [];
  for (const z of [-h * 0.55, h * 0.55]) {
    box(0, 3.42, z, 2.3, 0.13, 0.64, iron);
    for (const k of [-1, 1])
      box(0, 3.345, z + k * 0.15, 2.12, 0.03, 0.085, "!#deffff");
    lamps.push(bulb(0, 3.05, z, light, 12, 9));
  }
  bulb(0, 2.6, -h + 0.55, 0xff3514, 2.6, 3);
  const lamp = bulb(w - 1, 1.42, -0.82, 0xffbb5c, 4, 3.7);
  const torch = new T.SpotLight(0xfff1d3, 0, 13, 0.43, 0.56, 1.55);
  camera.add(torch, torch.target);
  torch.target.position.z = -1;
  const shade = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: texture(
      (ctx) => {
        const g = ctx.createRadialGradient(128, 128, 1, 128, 128, 127);
        g.addColorStop(0, "#000a");
        g.addColorStop(1, "#0000");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 256);
      },
      256,
      256,
    ),
  });
  const shadow = (x: number, z: number, X: number, Z: number) =>
    box(x, 0.008, z, X, 0.008, Z, shade);
  function table(x: number, z: number, X: number, Z: number, id = "") {
    wall(x, 0.79, z, X, 0.11, Z, warm ? wood : metal, id);
    for (const a of [-1, 1])
      for (const k of [-1, 1])
        box(
          x + a * (X / 2 - 0.09),
          0.38,
          z + k * (Z / 2 - 0.09),
          0.075,
          0.76,
          0.075,
          iron,
          id,
        );
    shadow(x, z, X * 1.6, Z * 1.6);
  }
  function paper(x: number, z: number, id: string, y = 0.87) {
    const a = box(x, y, z, 0.35, 0.025, 0.43, cream, id);
    a.rotation.y = 0.18;
    for (let i = 0; i < 5; i++)
      box(
        x,
        y + 0.014,
        z - 0.13 + i * 0.054,
        0.23,
        0.003,
        i ? 0.009 : 0.024,
        i ? metal : accent,
        id,
      ).rotation.y = 0.18;
  }
  function screen(x: number, z: number, id: string, side: number) {
    box(x, 1.08, z, 0.09, 0.5, 0.12, iron, id);
    box(x, 1.38, z, 0.13, 0.64, 1.05, iron, id);
    return sign(
      id === "p3" ? "— /\\ — 03:17" : "STANDBY",
      x + side * 0.075,
      1.38,
      z,
      0.94,
      0.52,
      (side * Math.PI) / 2,
      "#09171c",
      "#50edc2",
      id,
    );
  }
  const left = -w + 0.59,
    right = w - 0.59,
    z0 = -h + 1.45;
  table(left, z0, 1.02, 1.72, "p0");
  box(left, 0.41, z0, 0.87, 0.75, 1.43, wood, "p0");
  const draws: T.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const y = 0.18 + 0.24 * i;
    draws.push(
      box(left + 0.45, y, z0, 0.07, 0.21, 1.35, accent, "p0"),
      box(left + 0.51, y, z0, 0.07, 0.04, 0.36, cream, "p0"),
    );
  }
  paper(left, z0, "a");
  box(left, 0.96, z0 - 0.54, 0.23, 0.23, 0.23, cream, "radio");
  table(right, 0, 1.05, 2.35, "p3");
  const monitor = screen(right, 0, "p3", -1);
  paper(right - 0.18, 0.75, "b");
  box(right - 0.29, 0.88, 0, 0.29, 0.045, 0.6, iron, "p3");
  box(right, 1.12, -0.82, 0.05, 0.54, 0.05, metal, "lamp");
  box(right, 1.4, -0.82, 0.39, 0.24, 0.39, "!#ffcc82", "lamp");
  box(right, 0.9, -0.82, 0.31, 0.08, 0.31, iron, "lamp");
  const boardZ = -h + 1.35;
  wall(w - 0.17, 1.36, boardZ, 0.3, 1.47, 1.02, metal, "p2");
  sign(
    "⚡  PANEL",
    w - 0.34,
    1.83,
    boardZ,
    0.87,
    0.28,
    -Math.PI / 2,
    "#eeb445",
    "#172026",
    "p2",
  );
  for (let i = 0; i < 6; i++) {
    const z = boardZ + ((i % 3) - 1) * 0.25,
      y = 1.1 + Math.floor(i / 3) * 0.32;
    box(w - 0.34, y, z, 0.08, 0.26, 0.18, iron, "p2");
    box(w - 0.41, y, z, 0.11, 0.11, 0.12, i % 2 ? cream : "#df5e2c", "p2");
  }
  const px = Math.min(2.45, w - 0.97);
  box(px, 1.61, -h + 0.12, 1.65, 1.23, 0.18, metal, "p4");
  for (const i of [-1, 1]) {
    box(px + i * 0.39, 1.61, -h + 0.23, 0.74, 1.1, 0.055, "!#a0c6c7", "p4");
    box(px + i * 0.39, 1.64, -h + 0.27, 0.61, 0.91, 0.035, iron, "p4");
    for (let j = 0; j < 7; j++)
      box(
        px + i * 0.39,
        1.4 + j * 0.08,
        -h + 0.294,
        0.43 - Math.abs(j - 3) * 0.05,
        0.019,
        0.02,
        metal,
        "p4",
      );
  }
  function poster(
    id: string,
    text: string,
    x: number,
    z: number,
    rot: number,
    col: string,
  ) {
    const dx = Math.sin(rot),
      dz = Math.cos(rot);
    box(x, 1.68, z, 0.88, 1.17, 0.04, cream, id).rotation.y = rot;
    sign(
      text,
      x + dx * 0.03,
      2.06,
      z + dz * 0.03,
      0.81,
      0.26,
      rot,
      col,
      "#fff",
      id,
    );
    for (let i = 0; i < 6; i++)
      box(
        x + dx * 0.03,
        1.78 - i * 0.105,
        z + dz * 0.03,
        i % 3 ? 0.68 : 0.45,
        0.026,
        0.012,
        metal,
        id,
      ).rotation.y = rot;
  }
  poster("f", "EVACUATION", c === 3 ? -1.6 : -2.35, -h + 0.11, 0, "#21705a");
  poster("c", "SERVICE", -2.2, h - 0.11, Math.PI, "#9c4525");
  poster(
    "d",
    ward ? "RADIOLOGY" : "DISPATCH",
    w - 0.1,
    2.12,
    -Math.PI / 2,
    "#334b71",
  );
  poster("frame", "STAFF  1987", -w + 0.12, -1.8, Math.PI / 2, "#544836");
  wall(1.95, 0.45, h - 0.49, 1.55, 0.9, 0.91, wood, "drawer");
  const drawer = box(1.95, 0.63, h - 0.97, 1.39, 0.38, 0.08, accent, "drawer"),
    handle = box(1.95, 0.63, h - 1.05, 0.41, 0.055, 0.085, metal, "drawer");
  paper(1.95, h - 0.54, "e", 0.932);
  const hidden = box(1.95, 0.69, h - 1.34, 0.48, 0.02, 0.28, cream, "secret");
  const tray = box(1.95, 0.59, h - 1.25, 1.32, 0.11, 0.59, wood, "drawer");
  const tv = [
    sign(
      "CCTV   /   03:17",
      0,
      1.9,
      h - 0.17,
      1.91,
      1,
      Math.PI,
      "#101c23",
      "#94bac3",
      "tv",
    ),
    sign(
      "B  •  LOCAL",
      0,
      1.9,
      h - 0.17,
      1.91,
      1,
      Math.PI,
      "#214d6b",
      "#e9eeee",
      "tv",
    ),
    sign("NO SIGNAL", 0, 1.9, h - 0.17, 1.91, 1, Math.PI, "#111", "#ccc", "tv"),
  ];
  wall(w - 0.42, 0.61, h - 1.2, 0.76, 1.22, 1, metal, "box");
  sign(
    "SERVICE",
    w - 0.82,
    0.87,
    h - 1.2,
    0.86,
    0.29,
    -Math.PI / 2,
    "#333",
    "#def",
    "box",
  );
  box(w - 0.84, 0.56, h - 1.2, 0.11, 0.23, 0.34, iron, "box");
  box(w - 0.47, 1.25, h - 1.19, 0.31, 0.04, 0.21, "#89b7b6", "card");
  wall(-w + 0.23, 1, 1.8, 0.46, 2, 0.98, wood, "book");
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 7; j++)
      box(
        -w + 0.43,
        0.26 + i * 0.47,
        1.41 + j * 0.128,
        0.25,
        0.33 + Math.random() * 0.1,
        0.11,
        [iron, "#943a23", cream, accent][(i + j) % 4],
        "book",
      );
  box(-w + 0.09, ward ? 1.12 : 1.57, -0.44, 0.09, 0.63, 1, iron, "vent");
  for (let i = 0; i < 8; i++)
    box(
      -w + 0.16,
      (ward ? 0.86 : 1.31) + i * 0.075,
      -0.44,
      0.08,
      0.031,
      0.92,
      metal,
      "vent",
    );
  const movable: T.Mesh[] = [];
  function chair(x: number, z: number, move = false) {
    const id = move ? "chair" : "",
      pieces = [
        box(x, 0.49, z, 0.6, 0.12, 0.62, accent, id),
        box(x, 0.86, z + 0.29, 0.59, 0.7, 0.09, accent, id),
      ];
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        pieces.push(
          box(
            x + i * 0.245,
            0.24,
            z + j * 0.244,
            0.055,
            0.48,
            0.055,
            metal,
            id,
          ),
        );
    if (move) movable.push(...pieces);
    else solid.push([x, z, 0.31, 0.32]);
    shadow(x, z, 1.15, 1.15);
  }
  chair(-w + 1.34, h - 1.45, true);
  wall(-w + 0.38, 0.59, h - 2.45, 0.66, 1.18, 0.66, wood, "radio");
  box(-w + 0.38, 1.4, h - 2.45, 0.52, 0.42, 0.55, iron, "radio");
  box(-w + 0.66, 1.43, h - 2.45, 0.05, 0.12, 0.37, "!#de8544", "radio");
  const bed: T.Mesh[] = [];
  if (ward || /Room 307|Prison Cell/.test(room)) {
    const x = -w + 1.6;
    shadow(x, 0, 3.6, 2.25);
    bed.push(
      box(x, 0.52, 0, 2.21, 0.15, 1.14, metal, "bed"),
      box(x, 0.7, 0, 2.15, 0.23, 1.1, cream, "bed"),
      box(x + 0.36, 0.84, 0, 1.44, 0.1, 1.13, accent, "bed"),
      box(x - 0.75, 0.89, 0, 0.5, 0.16, 0.91, "#fffaee", "bed"),
    );
    for (const i of [-1, 1]) {
      bed.push(
        box(x + i * 1.09, 0.83, 0, 0.075, 0.72, 1.13, metal, "bed"),
        box(x, 0.99, i * 0.56, 1.65, 0.045, 0.04, cream, "bed"),
      );
      for (const j of [-1, 1]) {
        box(x + i * 0.88, 0.28, j * 0.42, 0.075, 0.48, 0.075, metal, "bed");
        box(x + i * 0.88, 0.09, j * 0.42, 0.16, 0.16, 0.13, iron, "bed");
        bed.push(
          box(x + i * 0.75, 0.77, j * 0.56, 0.04, 0.46, 0.04, cream, "bed"),
        );
      }
    }
    for (let i = 0; i < 9; i++)
      box(
        -w + 0.15 + i * 0.081,
        1.91,
        1.01 + (i % 2) * 0.055,
        0.1,
        2.9,
        0.1,
        i % 2 ? "#58918b" : "#92bcb1",
      );
    box(-w + 1.55, 3.32, 1, 3.1, 0.045, 0.045, metal);
  } else if (hall || c === 7) {
    for (let j = -2; j <= 2; j++) {
      chair(-w + 1.05, j * 0.78 - 1);
      if (j < 2) {
        box(w - 0.06, 1.6, h - 2.2 + j * 0.91, 0.055, 1, 0.86, iron);
      }
    }
  } else if (
    /Server|Basement|Archives|Control|Storage|Quarantine|Robotics|Laboratory/.test(
      room,
    ) ||
    c === 2
  ) {
    for (let i = 0; i < 3; i++) {
      let x = -w + 1.35,
        z = -h + 1.15 + i * 1.27;
      wall(x, 1.27, z, 0.83, 2.54, 1.02, iron);
      for (let j = 0; j < 9; j++) {
        box(x + 0.43, 0.26 + j * 0.25, z, 0.06, 0.21, 0.95, metal);
        box(
          x + 0.47,
          0.26 + j * 0.25,
          z + 0.3,
          0.02,
          0.04,
          0.14,
          j % 2 ? "!#37deb0" : "!#fb6743",
        );
      }
    }
  } else {
    const x = -w + 1.68;
    table(x, -0.62, 1.2, 2.55);
    for (const z of [-1.36, 0.05]) {
      chair(x + 1, z);
      if (c === 1 || c === 3 || c === 6) screen(x, z, "tv", 1);
      else paper(x, z, "frame");
    }
    if (c === 5 || c === 4) {
      table(1.68, 1.35, 1.5, 1.05);
      chair(1.68, 2.26);
    }
  }
  if (c === 6)
    for (let i = 0; i < 12; i++)
      box(w - 0.17, 1.85, -2 + i * 0.28, 0.055, 3.3, 0.052, iron);
  if (c === 3)
    for (const side of [-1, 1])
      box(
        side * (w - 0.16),
        2.91,
        0,
        0.07,
        0.055,
        h * 2,
        side > 0 ? "!#f731ff" : "!#32ffff",
      );
  sign(
    names[c].toUpperCase() + "    /    0" + (l + 1),
    -w + 0.12,
    2.74,
    0,
    2.4,
    0.37,
    Math.PI / 2,
  );
  // Inset night windows, service doors and campaign-specific landmarks.
  if (c !== 6 && c !== 7) {
    const city = texture((ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, "#101c35");
      g.addColorStop(1, c === 3 ? "#a258a2" : "#446e7c");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 14; i++) {
        const y = 34 + Math.random() * 173;
        ctx.fillStyle = "#132738";
        ctx.fillRect(i * 39, y, 38, 256);
        for (let j = 0; j < 25; j++)
          if (Math.random() > 0.5) {
            ctx.fillStyle = j % 2 ? "#ecb876" : "#94c5d3";
            ctx.fillRect(
              i * 39 + 5 + (j % 4) * 8,
              y + 10 + 11 * Math.floor(j / 4),
              4,
              6,
            );
          }
      }
      for (let i = 0; i < 750; i++) {
        ctx.fillStyle = "#bad2d321";
        ctx.fillRect(
          Math.random() * 512,
          Math.random() * 256,
          1,
          Math.random() * 11,
        );
      }
    });
    box(
      w - 0.064,
      2.07,
      0,
      0.06,
      1.64,
      2.72,
      new T.MeshBasicMaterial({ map: city }),
    );
    for (const z of [-1.38, 0, 1.38])
      box(w - 0.13, 2.07, z, 0.1, 1.78, 0.07, iron);
    for (const y of [1.21, 2.88]) box(w - 0.14, y, 0, 0.19, 0.08, 2.84, metal);
    for (let i = 0; i < 4; i++)
      box(w - 0.15, 2.8 - i * 0.083, 0, 0.06, 0.047, 2.75, metal);
  }
  if (hall || c === 6 || c === 7)
    for (const side of [-1, 1])
      for (const z of [-h + 2.85, h - 3.25]) {
        if (Math.abs(z) < 2.6) continue;
        box(side * (w - 0.065), 1.18, z, 0.11, 2.36, 1.19, iron);
        box(side * (w - 0.13), 1.14, z, 0.04, 2.25, 1.07, metal);
        sign(
          "0" + (l + 1) + "  /  " + (z > 0 ? "A" : "B"),
          side * (w - 0.18),
          1.77,
          z,
          0.64,
          0.26,
          (-side * Math.PI) / 2,
          "#212a30",
        );
        box(side * (w - 0.2), 1, z + 0.37, 0.11, 0.07, 0.22, cream);
      }
  if (ward) {
    const x = -w + 2.94,
      z = -1.62;
    wall(x, 0.055, z, 0.59, 0.09, 0.12, metal);
    box(x, 0.06, z, 0.12, 0.12, 0.57, metal);
    box(x, 1.14, z, 0.039, 2.17, 0.039, metal);
    box(x, 2.2, z, 0.54, 0.04, 0.04, metal);
    box(x + 0.21, 2.01, z, 0.029, 0.39, 0.029, metal);
    box(x + 0.21, 1.77, z, 0.21, 0.34, 0.09, "#9eb9b3", "card");
    box(x + 0.21, 1.76, z + 0.05, 0.17, 0.12, 0.01, cream, "card");
    box(x + 0.21, 1.19, z, 0.013, 0.89, 0.013, cream);
    shadow(x, z, 1.2, 0.9);
  }
  if (c === 5) {
    box(0, 1.45, h - 0.12, 3.34, 1.8, 0.12, wood, "tv");
    sign(
      "a² + b² = c²",
      0,
      1.48,
      h - 0.205,
      3.15,
      1.62,
      Math.PI,
      "#1e493b",
      cream,
      "tv",
    );
  }
  if (c === 3) {
    for (let j = 0; j < (w > 4.8 ? 2 : 1); j++) {
      const x = -w + 1.68 + j * 0.77;
      wall(x, 0.56, -h + 0.68, 0.72, 1.12, 0.73, iron, "tv");
      box(x, 1.56, -h + 0.52, 0.72, 0.93, 0.47, metal, "tv");
      sign(
        ["GO!", "03:17", "P1"][j],
        x,
        1.56,
        -h + 0.77,
        0.61,
        0.56,
        0,
        "#140d3b",
        "#f74bca",
        "tv",
      );
      box(x, 2.07, -h + 0.59, 0.74, 0.12, 0.78, "!#8b3bcc", "tv");
      box(x, 1.2, -h + 0.9, 0.07, 0.21, 0.07, "#fc314a", "tv");
    }
  }
  if (c === 4) {
    box(0, 0.016, 0, 2.45, 0.013, h * 2, "#b58757");
    box(0, 0.025, 0, 2.3, 0.012, h * 2, "#782739");
    for (const side of [-1, 1])
      box(side * 0.99, 0.035, 0, 0.045, 0.01, h * 2, "#dfac64");
  }
  const staircase = c === 0 && l === 4;
  const elevation = (x: number, z: number) =>
    staircase && Math.abs(x) < 1.08 && Math.abs(z) < 1.8
      ? Math.min(5, Math.ceil((1.8 - Math.abs(z)) / 0.3)) * 0.14
      : 0;
  if (staircase) {
    for (let i = 0; i < 12; i++) {
      const z = -1.65 + i * 0.3,
        y = elevation(0, z);
      box(0, y / 2, z, 2.16, y, 0.3, metal);
      box(0, y + 0.004, z, 2.16, 0.008, 0.035, "#eab864");
      for (const side of [-1, 1]) {
        const x = side * 1.08;
        box(x, y + 0.96, z, 0.08, 0.07, 0.33, iron);
        if (i % 2) box(x, (y + 0.96) / 2, z, 0.06, y + 0.96, 0.06, iron);
      }
    }
    for (const side of [-1, 1]) solid.push([side * 1.08, 0, 0.06, 1.8]);
  } else if (hall || c === 7) {
    for (const side of [-1, 1]) {
      box(side * 0.94, 0.017, 0, 0.045, 0.008, h * 2, "#dfad57");
      for (const z of [-h * 0.64, h * 0.64]) {
        wall(side * 1.44, 1.72, z, 0.22, 3.44, 0.29, metal);
        box(side * 1.44, 1.36, z, 0.23, 0.28, 0.3, accent);
      }
    }
  } else if ((c + l) % 3 === 1 && l > 0 && !(c === 0 && l === 3)) {
    const side = l % 2 ? 1 : -1,
      z = -1.92;
    wall(side * 1.54, 1.13, z, 2.76, 2.26, 0.13, accent);
    box(side * 1.54, 2.27, z, 2.85, 0.08, 0.17, iron);
    for (const x of [0.2, 2.88])
      box(side * x, 1.13, z, 0.08, 2.26, 0.17, metal);
    sign(room, side * 1.54, 1.68, z + 0.09, 1.91, 0.36);
  } else if (!ward && c !== 3 && c !== 4 && c !== 5 && l % 3 === 2) {
    table(0.63, -1.52, 2.33, 1.21);
    paper(0.01, -1.22, "frame");
    paper(0.62, -1.67, "card");
    for (const i of [-1, 1]) chair(0.63 + i * 0.67, -0.46);
  }
  if (c === 0 && l === 3) {
    const ring = new T.Mesh(
      new T.TorusGeometry(0.88, 0.21, 12, 40),
      mat(cream),
    );
    ring.position.set(-0.48, 1.12, -1.87);
    scene.add(ring);
    solid.push([-0.48, -1.87, 1.14, 0.22]);
    box(-0.48, 0.24, -1.87, 1.82, 0.46, 0.84, metal);
    box(-0.48, 0.52, -1.2, 0.68, 0.12, 2.4, cream);
    solid.push([-0.48, -1.2, 0.36, 1.2]);
  }
  const ray = new T.Raycaster(),
    center = new T.Vector2(),
    key = new Set<string>(),
    vel = new T.Vector3(),
    remote = new Map<string, T.Group>(),
    labels: Record<string, string> = {
      p0: ward ? "Bedside drawer" : "Inspect desk",
      p2: "Distribution board",
      p3: "Monitor",
      p4: ward ? "X-ray viewer" : "Counterweight",
      exit: "Exit controls",
      bed: "Adjust frame",
      chair: "Move chair",
      lamp: "Switch lamp",
      drawer: "Slide drawer",
      a: ward ? "Wristband" : "Read slip",
      b: "Read register",
      c: "Read manual",
      d: "Inspect report",
      e: "Inspect folder",
      f: "Read poster",
      radio: "Switch radio",
      tv: "Change channel",
      vent: "Inspect grille",
      book: "Read book",
      frame: "Inspect photograph",
      box: "Service cabinet",
      secret: "Read letter",
      card: "Inspect card",
    };
  let before = performance.now(),
    lastStep = 0,
    vertical = 0,
    jump = 0,
    travel = 0,
    opening = 0,
    sent = false,
    frame = 0,
    previous = "",
    aim = "",
    bad = false;
  function down(e: KeyboardEvent) {
    if (!b.active || e.repeat) return;
    key.add(e.code);
    if (e.code === "KeyF") {
      torch.intensity = torch.intensity ? 0 : 16;
      b.fx(440);
    }
    if (e.code === "Space" && !jump) vertical = 3.6;
  }
  function up(e: KeyboardEvent) {
    key.delete(e.code);
  }
  function mouse(e: MouseEvent) {
    if (!b.active || Math.abs(e.movementX) > 260 || Math.abs(e.movementY) > 210)
      return;
    camera.rotation.y -= e.movementX * 0.00042 * b.cfg.sensitivity;
    camera.rotation.x = T.MathUtils.clamp(
      camera.rotation.x -
        e.movementY * 0.00042 * b.cfg.sensitivity * (b.cfg.invert ? -1 : 1),
      -1.52,
      1.52,
    );
  }
  const clear = () => key.clear();
  window.addEventListener("blur", clear);
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("mousemove", mouse);
  for (const a of [...draws, ...movable, ...doorBits, ...bed])
    a.userData.base = a.position.clone();
  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    if (!b.active && now - before < 120) { key.clear(); return; }
    const dt = Math.min(0.045, (now - before) / 1000);
    before = now;
    const { s, cfg } = b,
      p = camera.position,
      open = s.done.includes("exit"),
      power = s.done.includes("p2");
    const ease = 1 - Math.exp(-dt * 8);
    if (!b.active) key.clear();
    camera.fov = cfg.fov;
    camera.updateProjectionMatrix();
    canvas.style.filter = `brightness(${cfg.brightness}%)`;
    lamp.intensity = s.flags.lamp ? 0 : 4;
    hemi.intensity = power ? 1.35 : 0.88;
    for (const a of lamps) a.intensity = power ? 19 : 10;
    monitor.visible = power || !ward;
    tv.forEach((el, i) => (el.visible = i === (s.flags.tv || 0)));
    opening += (Number(open) - opening) * ease;
    for (const a of doorBits) a.position.x = a.userData.base.x - opening * 1.81;
    for (const a of draws.slice(-2))
      a.position.x = a.userData.base.x + (s.done.includes("p0") ? 0.26 : 0);
    for (const a of bed)
      a.position.y +=
        (a.userData.base.y + (s.flags.bed ? 0.68 : 0) - a.position.y) * ease;
    for (const a of movable)
      a.position.x +=
        (a.userData.base.x + (s.flags.chair ? 1.03 : 0) - a.position.x) * ease;
    drawer.position.z +=
      (h - 0.97 - (s.flags.drawer ? 0.62 : 0) - drawer.position.z) * ease;
    handle.position.z = drawer.position.z - 0.08;
    hidden.visible = tray.visible = !!s.flags.drawer;
    const obstacles = [
      ...solid,
      [movable[0].position.x, h - 1.45, 0.32, 0.33],
      [1.95, drawer.position.z, 0.7, 0.09],
    ];
    if (bed.length) obstacles.push([-w + 1.6, 0, 1.14, 0.59]);
    if (s.collision)
      for (const a of b.peers) obstacles.push([a.pos[0], a.pos[2], 0.17, 0.17]);
    const ok = (x: number, z: number) =>
      Math.abs(x) < w - 0.25 &&
      z < h - 0.25 &&
      z >
        (open && opening > 0.9 && Math.abs(x) < 0.61 ? -h - 1.4 : -h + 0.25) &&
      !obstacles.some(
        ([X, Z, W, H]) =>
          Math.abs(x - X) < W + 0.225 && Math.abs(z - Z) < H + 0.225,
      );
    if (b.active) {
      const k = (code: string) => +key.has(code);
      camera.rotation.y += (k("ArrowLeft") - k("ArrowRight")) * dt * 1.8;
      camera.rotation.x = T.MathUtils.clamp(
        camera.rotation.x + (k("ArrowUp") - k("ArrowDown")) * dt * 1.55,
        -1.52,
        1.52,
      );
      const crouch = k("ControlLeft") || k("KeyC"),
        move = new T.Vector3(k("KeyD") - k("KeyA"), 0, k("KeyS") - k("KeyW"))
          .normalize()
          .applyAxisAngle(new T.Vector3(0, 1, 0), camera.rotation.y)
          .multiplyScalar(crouch ? 1.35 : k("ShiftLeft") ? 4.7 : 2.65);
      vel.lerp(move, 1 - Math.exp(-dt * 15));
      const x = p.x + dt * vel.x,
        z = p.z + dt * vel.z;
      if (ok(x, p.z)) p.x = x;
      if (ok(p.x, z)) p.z = z;
      if (!ok(p.x, p.z) && !sent) {
        if (!bad) bad = true;
        else if (ok(p.x, p.z - 0.48)) p.z -= 0.48;
        else if (ok(p.x + 0.5, p.z)) p.x += 0.5;
        else p.set(0, 1.62, 2);
      } else bad = false;
      vertical -= dt * 11;
      jump = Math.max(0, jump + dt * vertical);
      if (!jump) vertical = 0;
      travel += dt * vel.length();
      p.y +=
        ((crouch ? 1 : 1.62) +
          elevation(p.x, p.z) +
          jump +
          (cfg.bob && cfg.motion ? Math.sin(travel * 7) * 0.022 : 0) -
          p.y) *
        ease;
      if (vel.length() > 0.65 && now - lastStep > 1000 / vel.length()) {
        lastStep = now;
        b.fx(warm ? 98 : 78, 0.09);
      }
      b.pos = [p.x, p.y, p.z, camera.rotation.y];
      if (p.z < -h - 0.38 && open && !sent) {
        sent = true;
        b.send("next");
        setTimeout(() => (sent = false), 2200);
      }
    } else vel.set(0, 0, 0);
    for (const a of b.peers) {
      let group = remote.get(a.id);
      if (!group) {
        group = new T.Group();
        scene.add(group);
        remote.set(a.id, group);
        const col = "#" + a.color.toString(16).padStart(6, "0");
        box(0, 1, 0, 0.44, 0.68, 0.27, col, "", group);
        box(0, 1.55, 0, 0.34, 0.38, 0.34, iron, "", group);
        box(0, 1.57, -0.17, 0.31, 0.12, 0.04, col, "", group);
        for (const i of [-1, 1]) {
          box(i * 0.12, 0.34, 0, 0.18, 0.68, 0.21, iron, "", group);
          box(i * 0.29, 1, 0, 0.12, 0.6, 0.18, col, "", group);
        }
      }
      const [x, y, z, yaw] = a.pos;
      group.visible = Math.hypot(x - p.x, z - p.z) > 0.52;
      const step =
        Math.min(0.38, Math.hypot(x - group.position.x, z - group.position.z)) *
        Math.sin(now * 0.012);
      group.position.lerp(new T.Vector3(x, 0, z), ease);
      group.rotation.y = yaw;
      group.scale.y = y / 1.62;
      group.children[3].rotation.x = step;
      group.children[5].rotation.x = -step;
    }
    for (const [id, obj] of remote)
      if (!b.peers.some((a) => a.id === id)) obj.visible = false;
    scene.updateMatrixWorld();
    ray.setFromCamera(center, camera);
    ray.far = 2.65;
    aim =
      ray.intersectObjects(
        hit.filter((o) => o.visible),
        false,
      )[0]?.object.name || "";
    b.aim = aim;
    if (previous !== aim) {
      previous = aim;
      b.prompt(labels[aim] || "");
    }
    renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("blur", clear);
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("mousemove", mouse);
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    scene.traverse((o) => {
      if (o instanceof T.Mesh && o.geometry !== geo) o.geometry.dispose();
    });
    geo.dispose();
    renderer.dispose();
    canvas.remove();
  };
}
