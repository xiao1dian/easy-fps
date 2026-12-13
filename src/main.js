import { maps } from "./maps.js?v=41";
import { exclusiveSniper, rollWeaponSkins, shopSkins, skinById } from "./skins.js?v=41";
import { Game } from "./game.js?v=42";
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
const FREE_KEY = "easy-fps-free";
const COIN_KEY = "easy-fps-coins";
const OWNED_KEY = "easy-fps-owned";

let mapId = maps[0].id;
let weaponSkins = loadInventory();
let freeSkins = loadFree();
let coins = loadCoins();
let ownedShop = loadOwned();
let primaryId = "rifle";
let secondaryId = "pistol";
let missionId = "gunfight";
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

function loadFree() {
  try {
    const saved = JSON.parse(localStorage.getItem(FREE_KEY));
    if (saved && saved.rifle) return saved;
  } catch {
    /* keep the first roll */
  }
  const free = { ...weaponSkins };
  localStorage.setItem(FREE_KEY, JSON.stringify(free));
  return free;
}

function loadCoins() {
  const value = Number(localStorage.getItem(COIN_KEY));
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

function loadOwned() {
  try {
    const saved = JSON.parse(localStorage.getItem(OWNED_KEY));
    if (Array.isArray(saved)) return saved;
  } catch {
    /* none owned yet */
  }
  return [];
}

function saveLocker() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(weaponSkins));
  localStorage.setItem(COIN_KEY, String(coins));
  localStorage.setItem(OWNED_KEY, JSON.stringify(ownedShop));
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

function paintCoins() {
  const balance = document.getElementById("coin-balance");
  if (balance) balance.textContent = `${coins} arena coins`;
}

function skinsFor(gunId) {
  const ids = [];
  if (freeSkins[gunId]) ids.push(freeSkins[gunId]);
  for (const skin of shopSkins) {
    if (ownedShop.includes(skin.id)) ids.push(skin.id);
  }
  return ids;
}

function renderLocker() {
  paintCoins();
  inventoryEl.innerHTML = "";
  ownedGuns.forEach((gun) => {
    const lockedLook = gun.exclusive || gun.id === "knife";
    const skin = lockedLook ? null : skinById(weaponSkins[gun.id]);
    const card = document.createElement("article");
    card.className = gun.exclusive ? "inv-card exclusive" : "inv-card";
    const skinName = skin ? skin.name : gun.skinName;
    const primary = skin ? skin.primary : gun.primary;
    const accent = skin ? skin.accent : gun.accent;
    const tag = gun.exclusive ? `Exclusive · ${skinName}` : skinName;
    card.innerHTML = `<strong>${gun.name}</strong><span class="tag">${tag}</span><div class="swatch-bar"></div><p>${gun.note}</p>`;
    card.querySelector(".swatch-bar").style.background = `linear-gradient(90deg, ${primary}, ${accent})`;
    if (!lockedLook) {
      const row = document.createElement("div");
      row.className = "swatches";
      skinsFor(gun.id).forEach((id) => {
        const paint = skinById(id);
        const dot = document.createElement("button");
        dot.type = "button";
        dot.title = paint.name;
        dot.classList.toggle("on", weaponSkins[gun.id] === id);
        dot.style.background = `linear-gradient(135deg, ${paint.primary}, ${paint.accent})`;
        dot.addEventListener("click", () => {
          weaponSkins[gun.id] = id;
          saveLocker();
          renderLocker();
        });
        row.appendChild(dot);
      });
      card.appendChild(row);
    }
    inventoryEl.appendChild(card);
  });

  const shop = document.getElementById("shop");
  if (!shop) return;
  shop.innerHTML = "";
  shopSkins.forEach((skin) => {
    const card = document.createElement("article");
    card.className = "inv-card";
    const have = ownedShop.includes(skin.id);
    card.innerHTML = `<strong>${skin.name}</strong><span class="tag">${have ? "Owned" : `${skin.price} coins`}</span><div class="swatch-bar"></div><p>Use it on any gun except the sniper and the knife.</p>`;
    card.querySelector(".swatch-bar").style.background = `linear-gradient(90deg, ${skin.primary}, ${skin.accent})`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "buy";
    if (have) {
      button.textContent = "Owned";
      button.disabled = true;
    } else if (coins < skin.price) {
      button.textContent = "Need more coins";
      button.disabled = true;
    } else {
      button.textContent = "Buy";
      button.addEventListener("click", () => {
        if (coins < skin.price || ownedShop.includes(skin.id)) return;
        coins -= skin.price;
        ownedShop.push(skin.id);
        saveLocker();
        renderLocker();
      });
    }
    card.appendChild(button);
    shop.appendChild(card);
  });
}

renderLocker();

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

const missions = [
  { id: "gunfight", name: "Gunfight", blurb: "First to 12" },
  { id: "bomb", name: "Defuse", blurb: "Stop the bomb" },
  { id: "hostage", name: "Rescue", blurb: "Save the hostages" },
];
const missionList = document.getElementById("mission-list");
missions.forEach((mission) => {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.id = mission.id;
  button.innerHTML = `<strong>${mission.name}</strong><span>${mission.blurb}</span>`;
  button.addEventListener("click", () => {
    missionId = mission.id;
    mark(missionList, missionId);
  });
  missionList.appendChild(button);
});
mark(missionList, missionId);

const play = document.getElementById("play");
const roomStatus = document.getElementById("room-status");
const aimHelp = document.getElementById("aim-help");
aimHelp.checked = localStorage.getItem("easy-fps-aim") === "1";
aimHelp.addEventListener("change", () => {
  localStorage.setItem("easy-fps-aim", aimHelp.checked ? "1" : "0");
});

let game = null;
let link = null;
let inbox = [];

function closeLink() {
  if (link) {
    try { link.destroy(); } catch { /* already closed */ }
    link = null;
  }
  inbox = [];
  if (game) game.netSend = null;
}

function beginMatch(extra) {
  if (!game) return;
  audio.resume();
  menu.hidden = true;
  roundLoadout.hidden = true;
  game.start({
    mapId: extra.mapId || mapId,
    skinId: "night",
    botCount,
    weaponSkins,
    aimbot: aimHelp.checked,
    loadout: { primary: primaryId, secondary: secondaryId },
    online: extra.online || false,
    spawn: extra.spawn || "host",
    mission: extra.online ? "gunfight" : missionId,
    coins,
    thirdPerson: localStorage.getItem("easy-fps-third") === "1",
  });
  for (const msg of inbox) game.onNet(msg);
  inbox = [];
  document.getElementById("view").requestPointerLock();
}

function roomCode() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  let code = "";
  for (let i = 0; i < 4; i += 1) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return code;
}

function wireLink(conn) {
  game.netSend = (msg) => {
    if (conn.open) conn.send(msg);
  };
  conn.on("data", (msg) => {
    if (msg?.t === "hello") {
      beginMatch({ online: true, spawn: "guest", mapId: msg.mapId || mapId });
      return;
    }
    if (game && game.mode === "playing") game.onNet(msg);
    else inbox.push(msg);
  });
  conn.on("close", () => {
    roomStatus.textContent = "Your friend left.";
    if (game && game.mode === "playing") game.finish(false);
  });
}

try {
  game = new Game(document.getElementById("view"), audio);
  game.onQuit = () => {
    closeLink();
    menu.hidden = false;
    roundLoadout.hidden = true;
    roomStatus.textContent = "";
  };
  game.onLoadout = () => {
    roundLoadout.hidden = false;
  };
  game.onAimbot = (on) => {
    aimHelp.checked = on;
    localStorage.setItem("easy-fps-aim", on ? "1" : "0");
  };
  game.onCoins = (amount) => {
    coins += amount;
    localStorage.setItem(COIN_KEY, String(coins));
    paintCoins();
  };
  game.onThird = (on) => {
    localStorage.setItem("easy-fps-third", on ? "1" : "0");
  };
} catch (error) {
  play.disabled = true;
  play.textContent = "Graphics failed to start";
  console.error(error);
}

play.addEventListener("click", () => {
  closeLink();
  beginMatch({ online: false });
});

document.getElementById("host").addEventListener("click", () => {
  if (!game || !window.Peer) {
    roomStatus.textContent = "Multiplayer did not load.";
    return;
  }
  closeLink();
  const code = roomCode();
  roomStatus.textContent = "Starting a room...";
  const peer = new window.Peer(code);
  link = peer;
  peer.on("open", () => {
    roomStatus.textContent = `Your code is ${code}. Tell your friend, then wait.`;
  });
  peer.on("connection", (conn) => {
    wireLink(conn);
    conn.on("open", () => {
      roomStatus.textContent = "Friend connected.";
      conn.send({ t: "hello", mapId });
      beginMatch({ online: true, spawn: "host", mapId });
    });
  });
  peer.on("error", () => {
    if (game && (game.mode === "playing" || game.mode === "ended")) return;
    roomStatus.textContent = "Could not host. Press Host again.";
    closeLink();
  });
});

document.getElementById("join").addEventListener("click", () => {
  if (!game || !window.Peer) {
    roomStatus.textContent = "Multiplayer did not load.";
    return;
  }
  const code = document.getElementById("room-code").value.trim().toLowerCase();
  if (!code) {
    roomStatus.textContent = "Type your friend's code.";
    return;
  }
  closeLink();
  roomStatus.textContent = "Joining...";
  const peer = new window.Peer();
  link = peer;
  peer.on("open", () => {
    const conn = peer.connect(code);
    wireLink(conn);
    conn.on("error", () => {
      roomStatus.textContent = "Could not find that code.";
    });
  });
  peer.on("error", () => {
    if (game && (game.mode === "playing" || game.mode === "ended")) return;
    roomStatus.textContent = "Could not join. Check the code.";
    closeLink();
  });
});

document.getElementById("spawn").addEventListener("click", () => {
  if (!game) return;
  audio.resume();
  roundLoadout.hidden = true;
  game.applyLoadout(primaryId, secondaryId);
  game.respawnPlayer();
  document.getElementById("view").requestPointerLock();
});
