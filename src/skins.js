export const skins = [
  {
    id: "night",
    name: "Night Ops",
    primary: "#2c313a",
    accent: "#d5dbe6",
    sleeve: "#3c4a62",
    metal: 0.72,
  },
  {
    id: "crimson",
    name: "Crimson Line",
    primary: "#8d1e2c",
    accent: "#f0c14a",
    sleeve: "#6e2430",
    metal: 0.55,
  },
  {
    id: "arctic",
    name: "Arctic",
    primary: "#d7e6f2",
    accent: "#2f78a8",
    sleeve: "#8aa4b8",
    metal: 0.42,
  },
  {
    id: "gold",
    name: "Gold Dust",
    primary: "#c6a15a",
    accent: "#4a3012",
    sleeve: "#8a6a32",
    metal: 0.88,
  },
  {
    id: "neon",
    name: "Neon Circuit",
    primary: "#171a1f",
    accent: "#3dff8a",
    sleeve: "#10281c",
    metal: 0.5,
  },
  {
    id: "forest",
    name: "Forest",
    primary: "#3e5636",
    accent: "#d2c09a",
    sleeve: "#2c3d28",
    metal: 0.32,
  },
];

export function skinById(id) {
  return skins.find((skin) => skin.id === id) ?? skins[0];
}
