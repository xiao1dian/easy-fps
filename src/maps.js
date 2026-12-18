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

function slope(x, y, z, w, h, d, axis, texture) {
  return { p: [x, y, z], s: [w, h, d], t: texture || "brick", ramp: axis };
}

function ruinDistrict() {
  const walls = [];
  const add = (x, y, z, w, h, d, t) => walls.push(wall([x, y, z], [w, h, d], t || "brick"));
  const ramp = (x, y, z, w, h, d, axis, t) => walls.push(slope(x, y, z, w, h, d, axis, t));

  add(-44, 4.9, 0, 0.5, 9.8, 16);
  add(-36, 4.9, -8, 16, 9.8, 0.5);
  add(-40.2, 4.9, 8, 7.2, 9.8, 0.5);
  add(-31.4, 4.9, 8, 6.4, 9.8, 0.5);
  add(-35.6, 8.7, 8, 3.4, 2.2, 0.5);
  add(-28, 1.55, 0, 0.5, 3.1, 16);
  add(-28, 7.7, -4.2, 0.5, 4.2, 6.4);
  add(-28, 7.7, 5, 0.5, 4.2, 4.8);
  add(-36, 3.2, -0.4, 15.2, 0.24, 14.4, "concrete");
  add(-40, 6.5, -2.2, 7.2, 0.24, 9, "concrete");
  add(-30.6, 6.5, 1, 8.6, 0.24, 5, "concrete");
  add(-41, 9.85, -3, 6, 0.28, 6);
  ramp(-40.2, 1.66, 3.6, 2.8, 3.32, 5.4, "z-");
  ramp(-41.2, 4.97, -4.2, 2.6, 3.3, 4.2, "z-");
  add(-25.2, 0.35, 4.6, 1.4, 0.7, 2.2);
  add(-25.6, 0.7, 5.6, 0.8, 0.7, 0.8);
  add(-25.4, 0.28, -3.4, 1.6, 0.56, 1.1);
  add(-38, 0.5, -5.5, 1.3, 1, 1.3, "crate");

  add(0, 3.2, 0, 12, 0.24, 10, "concrete");
  ramp(0, 1.66, 7.8, 4.2, 3.32, 7, "z-");
  add(-17.5, 3.2, 0, 23, 0.24, 3.4, "concrete");
  add(-17.5, 3.85, 1.55, 23, 0.9, 0.22);
  add(-17.5, 3.85, -1.55, 23, 0.9, 0.22);
  add(16.5, 3.2, 0, 21, 0.24, 3.4, "concrete");
  add(16.5, 3.85, 1.55, 21, 0.9, 0.22);
  add(16.5, 3.85, -1.55, 21, 0.9, 0.22);

  add(42, 4.9, 0, 0.5, 9.8, 16);
  add(34, 4.9, -8, 16, 9.8, 0.5);
  add(29.6, 4.9, 8, 6.4, 9.8, 0.5);
  add(38.4, 4.9, 8, 6.8, 9.8, 0.5);
  add(34.2, 8.7, 8, 3.2, 2.2, 0.5);
  add(26, 1.55, 0, 0.5, 3.1, 16);
  add(26, 7.7, -4, 0.5, 4.2, 6);
  add(26, 7.7, 4.6, 0.5, 4.2, 5.2);
  add(34, 3.2, -0.2, 15.2, 0.24, 14.2, "concrete");
  add(36, 6.5, -5.2, 5, 0.24, 6.6, "concrete");
  add(37, 6.5, -1, 8, 0.24, 8, "concrete");
  add(30, 9.85, 2, 7, 0.28, 5);
  add(34, 3.2, 10.2, 4.2, 0.24, 5.2, "concrete");
  ramp(34, 1.66, 14.6, 4, 3.32, 6.6, "z-");
  add(24.4, 0.4, 2, 1.8, 0.8, 2.4);
  add(24.8, 0.85, 3.1, 0.9, 0.7, 0.9);
  add(33, 0.45, -6.2, 1.4, 0.9, 1.4, "crate");

  add(-6, 3.4, -36, 0.5, 6.8, 10);
  add(0, 2.2, -36, 8, 4.4, 0.5);
  add(6, 1.3, -32, 0.5, 2.6, 6);
  add(-2, 1.1, -24, 4, 2.2, 0.45);
  add(-2.2, 2.5, -31, 4.2, 0.24, 7, "concrete");
  ramp(-2.2, 1.25, -26.2, 3.2, 2.5, 4.4, "z-");
  add(2.4, 5.15, -32.4, 5.2, 0.24, 6.4, "concrete");
  add(3.2, 0.35, -27, 2, 0.7, 1.4);
  add(-3.4, 0.55, -33, 1.2, 1.1, 1.6);
  add(-4.2, 1.15, -33, 0.7, 0.6, 0.8);

  add(-18, 1.6, 26, 0.45, 3.2, 8);
  add(-18, 2.6, 22.2, 5, 1.2, 0.45);
  add(-21, 0.4, 28, 2.2, 0.8, 1.4);
  add(18, 2.1, 26, 0.45, 4.2, 7);
  add(16, 1.2, 29, 4, 2.4, 0.45);
  add(20, 0.35, 24, 2.4, 0.7, 1.6);
  add(14, 0.9, 24.6, 1.1, 0.8, 1.1);
  return walls;
}

export const maps = [
  {
    id: "site",
    name: "Ruins",
    blurb: "A big brick district. Broken walls, ramps, ladders, and bridges.",
    sky: "#d7b48a",
    fog: "#e4c49a",
    fogNear: 36,
    fogFar: 130,
    floor: "sand",
    ambient: 0.7,
    sun: 1.2,
    sunColor: "#fff0d2",
    wallTexture: "brick",
    width: 108,
    depth: 96,
    walls: [
      ...perimeter(108, 96, 4.2, "brick"),
      ...ruinDistrict(),
    ],
    ladders: [
      { x: -45.05, z: -3, y0: 0, y1: 6.62, nx: 1, nz: 0 },
      { x: 36, z: -8.9, y0: 0, y1: 6.62, nx: 0, nz: 1 },
      { x: 2.4, z: -28.4, y0: 0, y1: 5.27, nx: 0, nz: -1 },
    ],
    lamps: [
      [-36, 4.4, 0, "#ffd2a2"],
      [34, 4.4, 2, "#ffd2a2"],
      [0, 4.6, 0, "#ffe0b0"],
      [0, 3.4, -30, "#ffd2a2"],
    ],
    playerSpawns: [
      [0, 40],
      [-8, 38],
      [8, 38],
    ],
    botSpawns: [
      [0, -42],
      [-36, 16],
      [40, 20],
      [36, -16],
      [-36, -16],
      [12, 24],
      [-14, 24],
      [0, -16],
    ],
    waypoints: [
      [0, 40],
      [0, 22],
      [-20, 18],
      [-36, 16],
      [-48, 0],
      [-36, -14],
      [-12, 12],
      [12, 12],
      [0, -16],
      [0, -42],
      [36, -16],
      [48, 0],
      [36, 20],
      [18, 30],
      [-18, 30],
    ],
    sites: [
      { id: "A", x: -36, z: 14 },
      { id: "B", x: 40, z: 16 },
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
