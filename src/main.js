import { maps } from "./maps.js";
import { exclusiveSniper, rollWeaponSkins, skinById } from "./skins.js?v=37";
import { Game } from "./game.js?v=37";
import { createAudio } from "./audio.js";

function dummyAudio() {
  const noop = () => {};
  return { resume: noop, shoot: noop, hit: noop, hurt: noop, reload: noop, step: noop, kill: noop };
}

let audio;
try {
  audio = createAudio();
} catch {
  audio = dummyAudio();
}

const menu = document.getElementById("menu");
const mapList = document.getElementById("map-list");
const inventoryEl = document.getElementById("inventory");
const SAVE_KEY = "easy-fps-inventory";

let mapId = maps[0].id;
let weaponSkins = loadInventory();
let primaryId = "rifle";
let secondaryId = "pistol";
const botCount = 1;

const primaries = [
  { id: "sniper", name: "Sniper", blurb: "Sniper" },
  { id: "rifle", name: "Ranger", blurb: "Machine gun" },
  { id: "shotgun", name: "Breacher", blurb: "Shotgun" },
  { id: "smg", name: "Spectre", blurb: "Assault rifle" },
];
const secondaries = [
  { id: "pistol", name: "Viper-9", blurb: "Pistol" },
  { id: "revolver", name: "Revolver", blurb: "Revolver" },
];
const melee = [{ id: "knife", name: "Karambit", blurb: "Melee" }];

const primaryList = document.getElementById("primary-list");
const secondaryList = document.getElementById("secondary-list");
const meleeList = document.getElementById("melee-list");
const roundPrimary = document.getElementById("round-primary");
const roundSecondary = document.getElementById("round-secondary");
const roundMelee = document.getElementById("round-melee");
const roundLoadout = document.getElementById("round-loadout");

function loadInventory() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (saved && saved.rifle && saved.shotgun && saved.smg && saved.pistol && saved.revolver) return saved;
  } catch {
    /* a fresh roll is fine */
  }
  const rolled = rollWeaponSkins();
  localStorage.setItem(SAVE_KEY, JSON.stringify(rolled));
  return rolled;
}

function mark(container, selected) {
  [...container.children].forEach((button) => {
    button.classList.toggle("on", button.dataset.id === selected);
  });
}

maps.forEach((map) => {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.id = map.id;
  button.innerHTML = `<strong>${map.name}</strong><span>${map.blurb}</span>`;
  button.addEventListener("click", () => {
    mapId = map.id;
    mark(mapList, mapId);
  });
  mapList.appendChild(button);
});

const ownedGuns = [
  { id: "sniper", name: "Sniper", exclusive: true, skinName: exclusiveSniper.name, note: "Exclusive. Only you have this crystal skin.", primary: exclusiveSniper.primary, accent: exclusiveSniper.accent },
  { id: "rifle", name: "Ranger", note: "Machine gun" },
  { id: "shotgun", name: "Breacher", note: "Shotgun" },
  { id: "smg", name: "Spectre", note: "Assault rifle" },
  { id: "pistol", name: "Viper-9", note: "Pistol" },
  { id: "revolver", name: "Revolver", note: "Revolver" },
  { id: "knife", name: "Karambit", skinName: "Crystal", note: "Your knife.", primary: "#e7fbff", accent: "#7d4dff" },
];

ownedGuns.forEach((gun) => {
  const skin = gun.exclusive || gun.id === "knife" ? null : skinById(weaponSkins[gun.id]);
  const card = document.createElement("article");
  card.className = gun.exclusive ? "inv-card exclusive" : "inv-card";
  const skinName = skin ? skin.name : gun.skinName;
  const primary = skin ? skin.primary : gun.primary;
  const accent = skin ? skin.accent : gun.accent;
  const tag = gun.exclusive ? `Exclusive · ${skinName}` : skinName;
  card.innerHTML = `<strong>${gun.name}</strong><span class="tag">${tag}</span><div class="swatch-bar"></div><p>${gun.note}</p>`;
  card.querySelector(".swatch-bar").style.background = `linear-gradient(90deg, ${primary}, ${accent})`;
  inventoryEl.appendChild(card);
});

document.querySelectorAll(".menu-tabs button").forEach((button) => {
  button.addEventListener("click", () => {
    const page = button.dataset.page;
    document.getElementById("page-play").hidden = page !== "play";
    document.getElementById("page-inventory").hidden = page !== "inventory";
    document.querySelectorAll(".menu-tabs button").forEach((tab) => {
      tab.classList.toggle("on", tab === button);
    });
  });
});

function addChoices(containers, items, pick) {
  containers.forEach((container) => {
    items.forEach((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.id = item.id;
      button.innerHTML = `<strong>${item.name}</strong><span>${item.blurb}</span>`;
      button.addEventListener("click", () => pick(item.id));
      container.appendChild(button);
    });
  });
}

function paintLoadout() {
  mark(primaryList, primaryId);
  mark(roundPrimary, primaryId);
  mark(secondaryList, secondaryId);
  mark(roundSecondary, secondaryId);
  mark(meleeList, "knife");
  mark(roundMelee, "knife");
}

addChoices([primaryList, roundPrimary], primaries, (id) => {
  primaryId = id;
  paintLoadout();
});
addChoices([secondaryList, roundSecondary], secondaries, (id) => {
  secondaryId = id;
  paintLoadout();
});
addChoices([meleeList, roundMelee], melee, () => {});
paintLoadout();

mark(mapList, mapId);

const play = document.getElementById("play");
let game = null;
try {
  game = new Game(document.getElementById("view"), audio);
  game.onQuit = () => {
    menu.hidden = false;
    roundLoadout.hidden = true;
  };
  game.onLoadout = () => {
    roundLoadout.hidden = false;
  };
} catch (error) {
  play.disabled = true;
  play.textContent = "Graphics failed to start";
  console.error(error);
}

play.addEventListener("click", () => {
  if (!game) return;
  audio.resume();
  menu.hidden = true;
  roundLoadout.hidden = true;
  game.start({ mapId, skinId: "night", botCount, weaponSkins, loadout: { primary: primaryId, secondary: secondaryId } });
  document.getElementById("view").requestPointerLock();
});

document.getElementById("spawn").addEventListener("click", () => {
  if (!game) return;
  audio.resume();
  roundLoadout.hidden = true;
  game.applyLoadout(primaryId, secondaryId);
  game.respawnPlayer();
  document.getElementById("view").requestPointerLock();
});
