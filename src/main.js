import { maps } from "./maps.js";
import { skins } from "./skins.js";
import { Game } from "./game.js";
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
const botList = document.getElementById("bot-list");
const skinLabel = document.getElementById("skin-label");
const gunParts = document.querySelectorAll("#skin-preview .gun i");

let mapId = maps[0].id;
let skinId = skins[0].id;
let botCount = 6;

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

[4, 6, 8].forEach((count) => {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.id = String(count);
  button.textContent = `${count} bots`;
  button.addEventListener("click", () => {
    botCount = count;
    mark(botList, String(botCount));
  });
  botList.appendChild(button);
});

mark(mapList, mapId);
mark(skinList, skinId);
mark(botList, String(botCount));
paintSkin(skins[0]);

const play = document.getElementById("play");
let game = null;
try {
  game = new Game(document.getElementById("view"), audio);
  game.onQuit = () => {
    menu.hidden = false;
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
  game.start({ mapId, skinId, botCount });
  document.getElementById("view").requestPointerLock();
});
