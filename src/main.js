import { maps } from "./maps.js";
import { skins } from "./skins.js";
import { Game } from "./game.js?v=34";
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
const skinList = document.getElementById("skin-list");
const skinLabel = document.getElementById("skin-label");
const gunParts = document.querySelectorAll("#skin-preview .gun i");

let mapId = maps[0].id;
let skinId = skins[0].id;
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

function paintSkin(skin) {
  skinLabel.textContent = skin.name;
  gunParts.forEach((part) => {
    part.style.background = part.classList.contains("grip") || part.classList.contains("barrel")
      ? skin.accent
      : skin.primary;
  });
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

skins.forEach((skin) => {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.id = skin.id;
  button.style.background = `linear-gradient(135deg, ${skin.primary}, ${skin.accent})`;
  button.title = skin.name;
  button.addEventListener("click", () => {
    skinId = skin.id;
    paintSkin(skin);
    mark(skinList, skinId);
  });
  skinList.appendChild(button);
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
mark(skinList, skinId);
paintSkin(skins[0]);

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
  game.start({ mapId, skinId, botCount, loadout: { primary: primaryId, secondary: secondaryId } });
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
