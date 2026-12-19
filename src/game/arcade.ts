// Sliding courier: each input moves until a wall catches the vehicle.
export const grid = [
  "########",
  "#..#..X#",
  "#....#.#",
  "##.#...#",
  "#....#.#",
  "#.##...#",
  "#S...#.#",
  "########",
];
export function drive(path: string[]) {
  let x = 1,
    y = 6;
  const cargo = new Set<string>();
  for (const arrow of path) {
    const d = ["↑", "→", "↓", "←"].indexOf(arrow);
    if (d < 0) break;
    const dx = [0, 1, 0, -1][d],
      dy = [-1, 0, 1, 0][d];
    while (grid[y + dy][x + dx] !== "#") {
      x += dx;
      y += dy;
      if ((x === 6 && y === 6) || (x === 4 && y === 2)) cargo.add(x + "," + y);
    }
  }
  return { x, y, cargo, win: grid[y][x] === "X" && cargo.size === 2 };
}
export function route() {
  const list: string[][] = [[]],
    seen = new Set<string>();
  for (const path of list) {
    const { x, y, cargo, win } = drive(path);
    if (win) return path;
    const key = x + "-" + y + [...cargo].sort().join();
    if (seen.has(key)) continue;
    seen.add(key);
    for (const arrow of ["↑", "→", "↓", "←"]) list.push([...path, arrow]);
  }
  throw Error("No arcade route");
}
