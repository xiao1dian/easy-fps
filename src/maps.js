function wall(p, s, t) {
  return { p, s, t };
}

function perimeter(width, depth, height, texture) {
  const halfW = width / 2;
  const halfD = depth / 2;
  return [
    wall([0, height / 2, -halfD], [width + 1, height, 1], texture),
    wall([0, height / 2, halfD], [width + 1, height, 1], texture),
    wall([-halfW, height / 2, 0], [1, height, depth], texture),
    wall([halfW, height / 2, 0], [1, height, depth], texture),
  ];
}

function stairs(add, x, z0, z1, width, y0, y1, texture) {
  const count = Math.max(4, Math.round(Math.abs(y1 - y0) / 0.4));
  const rise = (y1 - y0) / count;
  const run = (z1 - z0) / count;
  const depth = Math.abs(run);
  for (let i = 0; i < count; i += 1) {
    const top = y0 + rise * (i + 1);
    const z = z0 + run * (i + 0.5);
    add(x, top - 0.1, z, width, 0.2, depth + 0.05, texture || "pave");
  }
}

function stairsX(add, z, x0, x1, width, y0, y1, texture) {
  const count = Math.max(4, Math.round(Math.abs(y1 - y0) / 0.4));
  const rise = (y1 - y0) / count;
  const run = (x1 - x0) / count;
  const depth = Math.abs(run);
  for (let i = 0; i < count; i += 1) {
    const top = y0 + rise * (i + 1);
    const x = x0 + run * (i + 0.5);
    add(x, top - 0.1, z, depth + 0.05, 0.2, width, texture || "pave");
  }
}

function bridge(add, x0, x1, z, y, deck) {
  const mid = (x0 + x1) / 2;
  const len = Math.abs(x1 - x0);
  add(mid, y - 0.12, z, len + 0.4, 0.24, deck, "pave");
  const wallH = 1.55;
  add(mid, y + wallH / 2, z + deck / 2 - 0.16, len + 0.4, wallH, 0.5, "stone");
  add(mid, y + wallH / 2, z - (deck / 2 - 0.16), len + 0.4, wallH, 0.5, "stone");
  const posts = Math.max(3, Math.floor(len / 2.4));
  for (let i = 0; i < posts; i += 1) {
    const x = x0 + ((i + 0.5) * len) / posts;
    add(x, y + wallH + 0.45, z + deck / 2 - 0.16, 0.7, 0.9, 0.5, "stone");
    add(x, y + wallH + 0.45, z - (deck / 2 - 0.16), 0.7, 0.9, 0.5, "stone");
  }
}

function castle(add, ox, flip) {
  const X = (x) => ox + flip * x;
  const wallX = (x, y, z, w, h, d, t) => add(X(x), y, z, w, h, d, t);
  wallX(-9, 4.6, 0, 0.75, 9.2, 18.4);
  wallX(0, 4.6, -9, 18.4, 9.2, 0.75);
  wallX(-5.3, 4.6, 9, 7.4, 9.2, 0.75);
  wallX(5.3, 4.6, 9, 7.4, 9.2, 0.75);
  wallX(0, 8.35, 9, 3.6, 1.7, 0.75);
  wallX(9, 4.6, -5.85, 0.75, 9.2, 6.3);
  wallX(9, 4.6, 5.85, 0.75, 9.2, 6.3);
  wallX(9, 8.45, 0, 0.75, 1.5, 5.4);
  add(X(2.0), 4.1, -1.2, 13.0, 0.24, 14.4, "pave");
  add(X(-5.9), 4.1, -6.45, 4.8, 0.24, 3.7, "pave");
  if (flip > 0) stairs(add, X(-6.5), 7.2, -5.47, 2.2, 0, 4.22, "stone");
  else stairs(add, X(-6.5), -5.47, 7.2, 2.2, 4.22, 0, "stone");
  stairsX(add, -6.35, X(5.8), X(-7.0), 2.0, 4.22, 11.15, "stone");
  add(X(-8.15), 11.03, -7.0, 3.7, 0.24, 3.8, "pave");
  wallX(-10.05, 6.4, -7.4, 0.6, 12.8, 3.8);
  wallX(-8.3, 6.4, -9.35, 4.1, 12.8, 0.6);
  for (let i = 0; i < 5; i += 1) {
    wallX(-6.2 + i * 2.5, 9.85, -9, 1.1, 1.2, 0.75);
    wallX(-6.2 + i * 2.5, 9.85, 9, 1.1, 1.2, 0.75);
  }
}

function castleYard() {
  const walls = [];
  const add = (x, y, z, w, h, d, t) => walls.push(wall([x, y, z], [w, h, d], t || "stone"));
  castle(add, -36, 1);
  castle(add, 36, -1);
  add(-6.35, 2, -0.5, 8.9, 4, 15.8);
  add(6.35, 2, -0.5, 8.9, 4, 15.8);
  add(0, 3.26, 0, 4.1, 1.44, 14);
  add(0, 4.1, 0.8, 22, 0.24, 18.4, "pave");
  add(-10.7, 5.15, -5.45, 0.5, 1.7, 5.3);
  add(-10.7, 5.15, 5.15, 0.5, 1.7, 5.3);
  add(10.7, 5.15, -5.45, 0.5, 1.7, 5.3);
  add(10.7, 5.15, 5.15, 0.5, 1.7, 5.3);
  add(0, 5.15, -8.05, 20, 1.7, 0.5);
  add(0, 5.15, 7.85, 8.2, 1.7, 0.5);
  add(-9.5, 5.15, 7.85, 2.6, 1.7, 0.5);
  add(9.5, 5.15, 7.85, 2.6, 1.7, 0.5);
  for (let i = 0; i < 4; i += 1) {
    add(-3.2 + i * 2.1, 6.4, -8.05, 0.9, 0.95, 0.5);
    add(-3.2 + i * 2.1, 6.4, 7.85, 0.9, 0.95, 0.5);
  }
  stairs(add, -6.4, 16.6, 9.05, 2.4, 0, 4.22, "stone");
  stairs(add, 6.4, 16.6, 9.05, 2.4, 0, 4.22, "stone");
  bridge(add, -29.4, -10.3, 0, 4.22, 4);
  bridge(add, 10.3, 29.4, 0, 4.22, 4);
  add(-5.3, 4.3, 30, 4.4, 8.6, 9);
  add(5.3, 4.3, 30, 4.4, 8.6, 9);
  add(0, 5.85, 30, 6.6, 5.1, 9);
  for (let i = 0; i < 3; i += 1) {
    add(-6.2 + i * 1.6, 8.95, 26.2, 0.7, 0.9, 0.7);
    add(3.2 + i * 1.6, 8.95, 26.2, 0.7, 0.9, 0.7);
  }
  add(-2.45, 2.6, 8.5, 0.45, 5.2, 0.6);
  add(2.45, 2.6, 8.5, 0.45, 5.2, 0.6);
  add(0, 5.35, 8.5, 5.2, 0.45, 0.6);
  add(-2.45, 2.6, -8.5, 0.45, 5.2, 0.6);
  add(2.45, 2.6, -8.5, 0.45, 5.2, 0.6);
  add(0, 5.35, -8.5, 5.2, 0.45, 0.6);
  add(-5.5, 4.5, -36.2, 7.0, 9, 0.75);
  add(5.5, 4.5, -36.2, 7.0, 9, 0.75);
  add(0, 5.85, -36.2, 4.0, 6.3, 0.75);
  add(-9, 4.5, -29.6, 0.75, 9, 13.2);
  add(9, 4.5, -29.6, 0.75, 9, 13.2);
  add(-7.6, 4.5, -23, 2.8, 9, 0.75);
  add(5.6, 4.5, -23, 6.8, 9, 0.75);
  add(-2.0, 7.9, -23, 8.4, 2.2, 0.75);
  add(-4.7, 6.03, -30.5, 6.6, 0.24, 10.4, "pave");
  add(4.7, 6.03, -30.5, 6.6, 0.24, 10.4, "pave");
  add(0, 4.4, -30.5, 3.0, 3.5, 10.4);
  stairs(add, -4.3, -14.0, -26.0, 2.2, 0, 6.15, "stone");
  for (let i = 0; i < 5; i += 1) add(-6 + i * 3, 9.45, -36.2, 1.15, 1.15, 0.75);
  return walls;
}

export const maps = [
  {
    id: "site",
    name: "Castle",
    blurb: "Stone castles, stairs, walled bridges, paved yards, tunnels, and high ground.",
    sky: "#b7c4c8",
    fog: "#c5d0d4",
    fogNear: 40,
    fogFar: 140,
    floor: "pave",
    ambient: 0.7,
    sun: 1.2,
    sunColor: "#fff0d2",
    wallTexture: "stone",
    width: 108,
    depth: 96,
    walls: [
      ...perimeter(108, 96, 7, "stone"),
      ...castleYard(),
    ],
    ladders: [],
    lamps: [
      [0, 6.4, 0, "#ffe0b0"],
      [-18, 6.6, 0, "#ffd2a2"],
      [18, 6.6, 0, "#ffd2a2"],
      [-36, 6.3, -4, "#ffd2a2"],
      [36, 6.3, -4, "#ffd2a2"],
      [0, 8.2, -30, "#ffe0b0"],
    ],
    playerSpawns: [
      [0, 40],
      [-8, 38],
      [8, 38],
    ],
    botSpawns: [
      [0, -42],
      [-36, 16],
      [36, 18],
      [36, -16],
      [-36, -16],
      [18, 24],
      [-18, 24],
      [0, -12],
    ],
    waypoints: [
      [0, 40],
      [-20, 36],
      [-50, 20],
      [-50, -20],
      [-20, -42],
      [20, -42],
      [50, -20],
      [50, 20],
      [20, 36],
    ],
    sites: [
      { id: "A", x: -36, z: 16 },
      { id: "B", x: 36, z: 16 },
    ],
    hostages: [
      { x: 4, z: -40 },
      { x: -8, z: -40 },
    ],
    rescue: { x: 0, z: 42, r: 3 },
  },
  {
    id: "dust",
    name: "Dust Alley",
    blurb: "Sunny lanes, crates, and a long middle fight.",
    sky: "#e4c7a2",
    fog: "#e7c9a4",
    fogNear: 18,
    fogFar: 52,
    floor: "sand",
    ambient: 0.72,
    sun: 1.15,
    sunColor: "#fff1d6",
    wallTexture: "sandstone",
    width: 40,
    depth: 30,
    walls: [
      ...perimeter(40, 30, 4, "sandstone"),
      wall([0, 1.15, -1], [1.2, 2.3, 7], "sandstone"),
      wall([-7, 0.55, -3], [2.2, 1.1, 2], "crate"),
      wall([6.5, 0.55, 3.5], [2.2, 1.1, 1.8], "crate"),
      wall([6.5, 1.65, 3.5], [1.3, 1.1, 1.8], "crate"),
      wall([-11, 1.3, 4], [3.2, 2.6, 1], "sandstone"),
      wall([12, 1.4, -4], [1, 2.8, 4], "sandstone"),
      wall([-2, 0.5, 7.5], [4.5, 1, 1.1], "crate"),
      wall([3, 0.5, -7.2], [5, 1, 1.1], "crate"),
      wall([-15, 1, -6], [2.2, 2, 2.2], "crate"),
      wall([15, 1.15, 6], [2.6, 2.3, 2], "metal"),
      wall([-8, 1.2, 11], [4, 2.4, 1], "sandstone"),
      wall([9, 1.2, -11], [4.2, 2.4, 1], "sandstone"),
      wall([0, 0.55, 0], [1.6, 1.1, 1.6], "crate"),
    ],
    lamps: [],
    playerSpawns: [
      [0, 12.2],
      [-4, 12],
      [4.2, 11.6],
    ],
    botSpawns: [
      [0, -12],
      [-8, -11],
      [8, -12],
      [-14, -2],
      [14, 1],
      [-2, -8],
    ],
    waypoints: [
      [0, -12],
      [-8, -9],
      [-15, -2],
      [-13, 7],
      [-4, 9],
      [4, 8],
      [13, 5],
      [15, -5],
      [8, -9],
      [2, -5],
      [-6, 1],
      [5, 1],
    ],
  },
  {
    id: "warehouse",
    name: "Warehouse",
    blurb: "Dark rooms. Shotguns and SMGs shine here.",
    sky: "#1b232e",
    fog: "#243140",
    fogNear: 8,
    fogFar: 32,
    floor: "concrete",
    ambient: 0.38,
    sun: 0.22,
    sunColor: "#c9d7e8",
    wallTexture: "metal",
    width: 36,
    depth: 28,
    walls: [
      ...perimeter(36, 28, 4, "metal"),
      wall([0, 3.55, 0], [36, 0.3, 28], "metal"),
      wall([-6, 2, -7], [1, 4, 6], "metal"),
      wall([-6, 2, 6.5], [1, 4, 7], "metal"),
      wall([7, 2, -5], [1, 4, 8], "metal"),
      wall([7, 2, 8], [1, 4, 4], "metal"),
      wall([0, 2, -8], [8, 4, 1], "metal"),
      wall([-12, 0.6, 2], [2.4, 1.2, 2.4], "crate"),
      wall([-12, 0.6, -6], [2, 1.2, 3], "crate"),
      wall([12, 0.7, 1], [3, 1.4, 2], "crate"),
      wall([2, 0.55, 2], [1.8, 1.1, 1.8], "crate"),
      wall([2, 1.55, 2], [1.1, 0.9, 1.1], "crate"),
      wall([-2, 0.5, 8], [3, 1, 1.2], "crate"),
      wall([12, 1, -8], [2, 2, 2], "metal"),
      wall([-14, 1.2, 9], [3, 2.4, 1.2], "metal"),
    ],
    lamps: [
      [0, 3.1, 0, "#ffd2a1"],
      [-11, 3.1, -2, "#9ecbff"],
      [12, 3.1, 4, "#ffd2a1"],
      [2, 3.1, -4, "#9ecbff"],
    ],
    playerSpawns: [
      [0, 11],
      [-12, 11.2],
      [12, 10.5],
    ],
    botSpawns: [
      [0, -11],
      [-12, -9],
      [15, -10],
      [-12, 0],
      [15, 5],
      [1, -3],
    ],
    waypoints: [
      [0, -11],
      [-12, -8],
      [-12, 0],
      [-12, 11],
      [-2, 10],
      [2, 4],
      [15, 8],
      [15, 0],
      [15, -8],
      [2, -10],
      [0, -2],
      [-2, 3],
    ],
  },
  {
    id: "terminal",
    name: "Terminal",
    blurb: "Shipping containers and long sightlines.",
    sky: "#9eb8c9",
    fog: "#b7c9d4",
    fogNear: 16,
    fogFar: 58,
    floor: "concrete",
    ambient: 0.66,
    sun: 1.05,
    sunColor: "#f4f7fb",
    wallTexture: "concretewall",
    width: 44,
    depth: 32,
    walls: [
      ...perimeter(44, 32, 3.5, "concretewall"),
      wall([-10, 1.25, -4], [8, 2.5, 2.5], "cred"),
      wall([-10, 3.4, -4], [8, 1.8, 2.5], "cblue"),
      wall([9, 1.25, 5], [9, 2.5, 2.5], "cgreen"),
      wall([0, 1.25, -9], [2.5, 2.5, 7], "corange"),
      wall([-4, 0.55, 6], [2, 1.1, 2], "crate"),
      wall([4, 0.55, -1], [2.2, 1.1, 1.6], "crate"),
      wall([16, 1.25, -8], [4, 2.5, 2.4], "cblue"),
      wall([-16, 1.25, 8], [5, 2.5, 2.4], "cred"),
      wall([14, 0.6, 10], [3, 1.2, 2], "crate"),
      wall([-2, 1.2, 11], [6, 2.4, 1], "concretewall"),
    ],
    lamps: [],
    playerSpawns: [
      [0, 13],
      [-6, 12.5],
      [7, 12.2],
    ],
    botSpawns: [
      [0, -13],
      [-12, -10],
      [12, -11],
      [-16, 0],
      [16, 2],
      [4, -6],
    ],
    waypoints: [
      [6, -13],
      [-14, -10],
      [-17, 0],
      [-14, 12],
      [-2, 8],
      [6, 10],
      [16, 8],
      [17, -2],
      [12, -10],
      [4, -4],
      [-4, 2],
      [8, 2],
    ],
  },
];

export function mapById(id) {
  return maps.find((map) => map.id === id) ?? maps[0];
}
