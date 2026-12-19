export const names = [
  "Hospital",
  "Office",
  "Laboratory",
  "Gaming Café",
  "Hotel",
  "School",
  "Prison",
  "Subway",
];
export const stories = [
  `Emergency power. Empty beds. Someone evacuated the ward and left you behind. Follow the last patient’s trail.`,
  `The night shift triggered a lockdown. Trace the instructions hidden in your coworkers’ files.`,
  `Containment sealed the facility. Reconnect the optical network before the last relay goes dark.`,
  `The tournament ended mid-round. Beat the owner’s last challenges to lift the shutters.`,
  `You wake in Room 307. Every guest has vanished, but the night clerk kept a record.`,
  `Detention ended hours ago. The caretaker hid a route out in the lessons of the day.`,
  `This abandoned block was rebuilt as a test of memory. Discover who designed it.`,
  `Your train stopped at a station erased from every map. Find the route to street level.`,
];
export const levels = [
  "Patient Room|Hospital Hallway|Nurses’ Station|Radiology Department|Emergency Staircase|Basement & Maintenance|Reception",
  "Employee Cubicle|Open Office|Conference Room|Server Room|Executive Office|Security Lobby",
  "Quarantine Chamber|Observation Room|Research Archives|Optical Testing|Robotics Workshop|Environmental Simulation|Central Control|Containment Exit",
  "Private Gaming Booth|Main Gaming Floor|Arcade Section|Tournament Arena|Staff & Storage|Security Shutter",
  "Room 307|Hotel Corridor|Housekeeping Storage|Hotel Restaurant|Ballroom|Manager’s Office|Reception",
  "Detention Classroom|School Corridor|Library|Music Room|Science Classroom|Principal’s Office|School Entrance",
  "Prison Cell|Cell Block|Laundry Room|Cafeteria|Exercise Yard|Records Office|Control Room|Main Gate",
  "Abandoned Train|Train Platform|Ticket Hall|Maintenance Passage|Station Control|Emergency Street Exit",
].map((x) => x.split("|"));
export const themes = [
  ["", "", ""],
  ["Ward directory", "Evacuation map", "Wheelchair service"],
  ["Nurse rotations", "Ward extensions", "Shift board"],
  ["Exposure log", "Scan registry", "X-ray alignment"],
  ["Floor directory", "Intercom", "Handrail markings"],
  ["Generator log", "Pipe registry", "Pressure valves"],
  ["Visitor ledger", "Broadcast", "Security footage"],
  ...[
    "Appointments",
    "Seating chart",
    "Presentation",
    "Rack order",
    "Accounts",
    "Visitors",
    "Quarantine",
    "Camera feeds",
    "Project files",
    "Prisms",
    "Servo motors",
    "Weather cycle",
    "AI stations",
    "Seal rings",
    "Keyboard macros",
    "High scores",
    "Token exchange",
    "Team bracket",
    "Console releases",
    "Loyalty cards",
    "Room service",
    "Guest ledger",
    "Linen tags",
    "Table orders",
    "Dance steps",
    "Bookings",
    "Checkouts",
    "Timetable",
    "Club roster",
    "Loan history",
    "Sheet music",
    "Planet orbits",
    "Awards",
    "Trophy case",
    "Personal effects",
    "Occupancy",
    "Laundry tags",
    "Meal schedule",
    "Exercise rotation",
    "Case files",
    "Camera log",
    "Gate roster",
    "Passenger tickets",
    "Train arrivals",
    "Fare bands",
    "Service wheels",
    "Signals",
    "Street signs",
  ].map((x) => [x, x + " index", x + " alignment"]),
];
export const modes = ["Easy", "Normal", "Hard", "Nightmare"];
export const delays = [5, 7, 10, 0];
export const badges = [
  "Night Shift",
  "Overtime",
  "Experimental",
  "Game Over",
  "Late Checkout",
  "School’s Out",
  "Freedom",
  "Last Train",
];
export type Options = {
  c: number;
  d: number;
  delay: number;
  timer: boolean;
  cap: number;
  late: boolean;
  collision: boolean;
  title: string;
};
export const defaults: Options = {
  c: 0,
  d: 1,
  delay: 7,
  timer: true,
  cap: 12,
  late: true,
  collision: false,
  title: "Night Shift",
};
export function mapFor(c: number, l: number) {
  const ward = !c && !l,
    hall = /hallway|corridor|train$|passage/i.test(levels[c][l]),
    w = hall ? 3.45 : 4.4 + ((l + c) % 3) * 0.55,
    h = hall ? 7 : 4.5 + ((l * 2 + c) % 4) * 0.55;
  const points: Record<string, [number, number]> = {
    p0: [-w + 0.6, -h + 1.45],
    p1: [-w + 0.14, 0],
    p2: [w - 0.18, -h + 1.35],
    p3: [w - 0.56, 0],
    p4: [2.45, -h + 0.17],
    exit: [0, -h],
    a: [-w + 0.55, -h + 1.45],
    b: [w - 0.65, 0.75],
    c: [-2.2, h - 0.15],
    d: [w - 0.15, 2.1],
    e: [1.95, h - 0.45],
    f: [-2.35, -h + 0.14],
    bed: [-w + 1.45, 0],
    chair: [-w + 1.2, h - 1.45],
    lamp: [w - 0.6, -0.82],
    drawer: [1.95, h - 0.48],
    secret: [1.95, h - 0.8],
    radio: [-w + 0.6, h - 2.5],
    card: [w - 0.2, h - 1],
    tv: [0, h - 0.15],
    book: [-w + 0.12, 1.65],
    frame: [-w + 0.13, -1.8],
    vent: [-w + 0.12, 0.05],
    box: [w - 0.42, h - 1.2],
  };
  return { w, h, ward, hall, points };
}
export const glyphs = ["▲", "◆", "●", "✚", "★", "■"];
export const dirs = ["↑", "→", "↓", "←"];
export type Panel = {
  title: string;
  body: string;
  kind?: string;
  keys?: string[];
  n?: number;
  start?: number[];
  signal?: string;
  linked?: boolean;
};
export type Puzzle = Panel & {
  answer: string;
  hints: string[];
  needs: string[];
  reward: string;
};
export type State = Options & {
  l: number;
  t: number;
  last: number;
  done: string[];
  flags: Record<string, number>;
  items: string[];
  journal: string[];
  notes: string[];
  hints: number;
  bad: number;
  secret: number;
  total: number;
  finish: boolean;
  notice: string;
  serial: number;
  tiers: Record<string, number>;
  cool: number;
  medals: string[];
  count: number;
};
export type Game = {
  s: State;
  seed: number;
  docs: Record<string, Panel>;
  p: Record<string, Puzzle>;
};
export type Act = { type: string; id?: string; value?: string };
export const pad = (n: number) => String(n).padStart(2, "0");
export const time = (t: number) =>
  [Math.floor(t / 3600), Math.floor(t / 60) % 60, Math.floor(t) % 60]
    .map(pad)
    .join(":");
