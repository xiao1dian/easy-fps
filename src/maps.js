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

function stairHouse(ox, oz) {
  const walls = [];
  const add = (x, y, z, w, h, d, t) => walls.push(wall([ox + x, y, oz + z], [w, h, d], t || "sandstone"));
  add(-3.35, 3.2, 0, 0.4, 6.4, 6.6);
  add(3.35, 3.2, 0, 0.4, 6.4, 6.6);
  add(0, 3.2, -3.15, 6.7, 6.4, 0.4);
  add(-2.22, 3.2, 3.15, 2.65, 6.4, 0.4);
  add(2.22, 3.2, 3.15, 2.65, 6.4, 0.4);
  add(0, 4.9, 3.15, 1.85, 3, 0.4);
  add(0, 6.5, 0, 7.1, 0.28, 7);
  add(1.15, 2.88, 0.2, 4.2, 0.24, 5.4, "metal");
  add(-1.9, 2.88, -2.05, 2.6, 0.24, 1.5, "metal");
  for (let i = 0; i < 6; i += 1) {
    const top = 0.5 * (i + 1);
    add(-1.9, top - 0.12, 2.15 - i * 0.78, 1.55, 0.24, 0.78, "sandstone");
  }
  add(0.4, 0.45, -1.4, 1.2, 0.9, 1.2, "crate");
  return walls;
}

export const maps = [
  {
    id: "site",
    name: "Dust Site",
    blurb: "Two bombsites, a house with stairs, mid, and a hostage room.",
    sky: "#d7b48a",
    fog: "#e4c49a",
    fogNear: 22,
    fogFar: 62,
    floor: "sand",
    ambient: 0.7,
    sun: 1.2,
    sunColor: "#fff0d2",
    wallTexture: "sandstone",
    width: 46,
    depth: 38,
    walls: [
      ...perimeter(46, 38, 3.4, "sandstone"),
      wall([-9, 1.7, -8], [1.1, 3.4, 12], "sandstone"),
      wall([-9, 1.7, 10], [1.1, 3.4, 8], "sandstone"),
      wall([-18, 1.7, -6], [6, 3.4, 1.1], "sandstone"),
      wall([-15.2, 0.55, -1.2], [2.2, 1.1, 2.2], "crate"),
      wall([-15.2, 1.6, -1.2], [1.2, 1, 1.2], "crate"),
      wall([-12.4, 0.5, 3.2], [2.4, 1, 1.2], "crate"),
      wall([-3.2, 1.7, 1], [5, 3.4, 1.1], "sandstone"),
      wall([5.6, 1.7, 1], [6.2, 3.4, 1.1], "sandstone"),
      wall([1.2, 0.55, -2.6], [2, 1.1, 2], "crate"),
      wall([1.2, 1.55, -2.6], [1.2, 0.9, 1.2], "crate"),
      wall([3.6, 0.55, -6.2], [3.4, 1.1, 1.6], "metal"),
      wall([10, 1.7, 6], [1.1, 3.4, 12], "sandstone"),
      wall([16, 1.7, -2], [8, 3.4, 1.1], "sandstone"),
      wall([15, 0.55, 5], [2.2, 1.1, 2], "crate"),
      wall([18, 0.55, 8], [1.8, 1.1, 1.8], "crate"),
      wall([12, 1.7, -15.5], [8, 3.4, 1], "sandstone"),
      wall([8.2, 1.7, -12.2], [1, 3.4, 6.2], "sandstone"),
      wall([16.2, 1.7, -12.2], [1, 3.4, 6.2], "sandstone"),
      wall([10.6, 1.7, -9.2], [4.2, 3.4, 1], "sandstone"),
      wall([-4, 0.7, 13], [2.4, 1.4, 1.2], "crate"),
      wall([5, 0.7, 12.4], [2, 1.4, 2], "metal"),
      wall([-2, 0.55, -13.2], [3, 1.1, 1.2], "crate"),
      wall([4.2, 1, -14.2], [1.2, 2, 2.4], "sandstone"),
      ...stairHouse(-18, 11),
    ],
    lamps: [[-16.6, 2.1, 11, "#ffd2a2"], [-16.8, 4.5, 9.2, "#ffd2a2"]],
    playerSpawns: [
      [0, 16],
      [-5, 15.4],
      [4.2, 15.8],
    ],
    botSpawns: [
      [0, -16],
      [-5, -15],
      [6, -15.2],
      [-16, -2],
      [14, 7],
    ],
    waypoints: [
      [0, -16],
      [-16, -2],
      [-16, 8],
      [-4, 8],
      [0, -4],
      [2, 7],
      [14, 8],
      [14, -6],
      [6, -12],
      [0, 12],
      [-6, 12],
    ],
    sites: [
      { id: "A", x: -16.5, z: 2 },
      { id: "B", x: 14.2, z: 9 },
    ],
    hostages: [
      { x: 11, z: -13 },
      { x: 14.2, z: -12.4 },
    ],
    rescue: { x: 1, z: 15.2, r: 2.8 },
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
