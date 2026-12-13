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

export const weaponSkins = [
  { id: "ash", name: "Ash Circuit", primary: "#3a3f4a", accent: "#ff7a3c", sleeve: "#2a2e36", metal: 0.6 },
  { id: "tide", name: "Tide Line", primary: "#1d4e6b", accent: "#7ee0ff", sleeve: "#16384c", metal: 0.45 },
  { id: "ember", name: "Ember", primary: "#6b2418", accent: "#ffb15a", sleeve: "#3d1612", metal: 0.5 },
  { id: "moss", name: "Moss", primary: "#2f4a32", accent: "#c6d48a", sleeve: "#243628", metal: 0.3 },
  { id: "ivory", name: "Ivory", primary: "#e7e1d4", accent: "#8d7a62", sleeve: "#cfc6b6", metal: 0.35 },
  { id: "violet", name: "Violet Static", primary: "#241833", accent: "#c084fc", sleeve: "#1a1226", metal: 0.55 },
  { id: "sand", name: "Sandstorm", primary: "#c4a574", accent: "#5c4630", sleeve: "#8d7350", metal: 0.4 },
  { id: "steel", name: "Cold Steel", primary: "#8d97a3", accent: "#d5dde6", sleeve: "#4d5660", metal: 0.85 },
];

export const exclusiveSniper = {
  id: "crystal",
  name: "Dark Matter",
  primary: "#bff8ff",
  accent: "#7d4dff",
};

export const shopSkins = [
  { id: "nightfall", name: "Nightfall", price: 250, primary: "#1c2430", accent: "#8fb4d6", sleeve: "#141a22", metal: 0.62 },
  { id: "bloodsport", name: "Bloodsport", price: 400, primary: "#7a1e24", accent: "#f4f4f4", sleeve: "#3a1014", metal: 0.4 },
  { id: "neonhowl", name: "Neon Howl", price: 550, primary: "#14161c", accent: "#39ffb0", sleeve: "#0e1f18", metal: 0.5 },
  { id: "asiimov", name: "Asiimov", price: 700, primary: "#f4efe4", accent: "#e4572e", sleeve: "#1a1a1a", metal: 0.35 },
  { id: "royal", name: "Royal", price: 900, primary: "#2a2150", accent: "#e6c56a", sleeve: "#1a1434", metal: 0.7 },
];

export function skinById(id) {
  return shopSkins.find((skin) => skin.id === id)
    ?? weaponSkins.find((skin) => skin.id === id)
    ?? skins.find((skin) => skin.id === id)
    ?? skins[0];
}

export function rollWeaponSkins() {
  const guns = ["rifle", "shotgun", "smg", "pistol", "revolver"];
  const pool = weaponSkins.slice();
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const swap = Math.floor(Math.random() * (i + 1));
    const hold = pool[i];
    pool[i] = pool[swap];
    pool[swap] = hold;
  }
  const owned = {};
  guns.forEach((id, index) => {
    owned[id] = pool[index].id;
  });
  return owned;
}
