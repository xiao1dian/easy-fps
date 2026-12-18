import { maps } from "./maps.js?v=48";
import { exclusiveSniper, rollWeaponSkins, shopSkins, skinById } from "./skins.js?v=41";
import { Game } from "./game.js?v=98";
import { createAudio } from "./audio.js?v=42";

function dummyAudio() {
  const noop = () => {};
  return { resume: noop, shoot: noop, hit: noop, hurt: noop, reload: noop, step: noop, kill: noop, boom: noop, pop: noop };
}

let audio;
try {
  audio = createAudio();
} catch {
  audio = dummyAudio();
}

const menu = document.getElementById("menu");
const account = document.getElementById("account");
const OWNER = "kevin";
const OWNER_HASH = "5f2041136dd690fa64bbd8cfd502f9a50cbf3aa48c4b25820c265da5adc5fe7a";
const SESSION_KEY = "easy-fps-session";
const USERS_KEY = "easy-fps-users";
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
let meleeId = "scythe";
let missionId = "gunfight";
let botCount = Number(localStorage.getItem("easy-fps-bot-count")) || 2;
if (botCount < 1 || botCount > 8) botCount = 2;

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
  { id: "knife", name: "Karambit", exclusive: true, skinName: "Blue Gem", note: "Factory new case hardened blue gem. Ring at the bottom. Press V to spin.", primary: "#1d6dff", accent: "#d7a84a" },
  { id: "scythe", name: "Scythe", exclusive: true, skinName: "Crystal", note: "Jagged crystal scythe. The blue aura runs down it like a river.", primary: "#d7f6ff", accent: "#7ecfff" },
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
  const owner = isOwner();
  const person = document.createElement("article");
  person.className = owner ? "inv-card exclusive" : "inv-card";
  person.innerHTML = owner
    ? `<strong>You</strong><span class="tag">Exclusive · Cape</span><div class="swatch-bar"></div><p>Flashy coat and a long cape. Press T in a match to see it.</p>`
    : `<strong>You</strong><span class="tag">Standard</span><div class="swatch-bar"></div><p>Standard gear.</p>`;
  person.querySelector(".swatch-bar").style.background = owner
    ? "linear-gradient(90deg, #f4d56a, #7d4dff)"
    : "linear-gradient(90deg, #46586b, #2c3a4a)";
  inventoryEl.appendChild(person);
  ownedGuns.forEach((gun) => {
    if (gun.id === "scythe" && !owner) return;
    const mine = owner && gun.exclusive;
    const standard = gun.exclusive && !owner;
    const lockedLook = mine || standard || gun.id === "knife" || gun.id === "sniper";
    const skin = lockedLook ? null : skinById(weaponSkins[gun.id]);
    const card = document.createElement("article");
    card.className = mine ? "inv-card exclusive" : "inv-card";
    const skinName = mine ? gun.skinName : standard && gun.id === "knife" ? "Steel" : standard ? "Field" : skin ? skin.name : gun.skinName;
    const primary = mine ? gun.primary : standard && gun.id === "knife" ? "#c5ccd4" : standard ? "#3a3f46" : skin ? skin.primary : gun.primary;
    const accent = mine ? gun.accent : standard && gun.id === "knife" ? "#2a241c" : standard ? "#6a5434" : skin ? skin.accent : gun.accent;
    const tag = mine ? `Exclusive · ${skinName}` : skinName;
    const note = mine ? gun.note : standard && gun.id === "knife" ? "A normal knife." : standard ? "Standard sniper." : gun.note;
    const title = gun.id === "knife" && !owner ? "Knife" : gun.name;
    card.innerHTML = `<strong>${title}</strong><span class="tag">${tag}</span><div class="swatch-bar"></div><p>${note}</p>`;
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

function paintMeleeChoices() {
  const owner = isOwner();
  const choices = owner
    ? [
        { id: "scythe", name: "Scythe", blurb: "Shards · dash, even up" },
        { id: "knife", name: "Karambit", blurb: "Blue gem" },
      ]
    : [{ id: "knife", name: "Knife", blurb: "Normal knife" }];
  if (!choices.some((item) => item.id === meleeId)) meleeId = choices[0].id;
  meleeList.innerHTML = "";
  roundMelee.innerHTML = "";
  addChoices([meleeList, roundMelee], choices, (id) => {
    meleeId = id;
    paintLoadout();
  });
}

function paintLoadout() {
  mark(primaryList, primaryId);
  mark(roundPrimary, primaryId);
  mark(secondaryList, secondaryId);
  mark(roundSecondary, secondaryId);
  mark(meleeList, meleeId);
  mark(roundMelee, meleeId);
}

addChoices([primaryList, roundPrimary], primaries, (id) => {
  primaryId = id;
  paintLoadout();
});
addChoices([secondaryList, roundSecondary], secondaries, (id) => {
  secondaryId = id;
  paintLoadout();
});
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

const botLevels = [
  { id: "easy", name: "Easy", blurb: "Slow pistol bots" },
  { id: "medium", name: "Medium", blurb: "Ranger bots" },
  { id: "hard", name: "Hard", blurb: "Sniper bots" },
];
let botRank = localStorage.getItem("easy-fps-bots") || "medium";
if (!botLevels.some((level) => level.id === botRank)) botRank = "medium";
const botList = document.getElementById("bot-list");
botLevels.forEach((level) => {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.id = level.id;
  button.innerHTML = `<strong>${level.name}</strong><span>${level.blurb}</span>`;
  button.addEventListener("click", () => {
    botRank = level.id;
    localStorage.setItem("easy-fps-bots", botRank);
    mark(botList, botRank);
  });
  botList.appendChild(button);
});
mark(botList, botRank);

const botCounts = [1, 2, 3, 4, 6, 8];
const botCountList = document.getElementById("bot-count");
botCounts.forEach((count) => {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.id = String(count);
  button.innerHTML = `<strong>1v${count}</strong><span>${count === 1 ? "One bot" : `${count} bots`}</span>`;
  button.addEventListener("click", () => {
    botCount = count;
    localStorage.setItem("easy-fps-bot-count", String(count));
    mark(botCountList, String(botCount));
  });
  botCountList.appendChild(button);
});
mark(botCountList, String(botCount));

const play = document.getElementById("play");
const roomStatus = document.getElementById("room-status");
const aimHelp = document.getElementById("aim-help");
const aimRow = document.getElementById("aim-row");
const aimKey = document.getElementById("aim-key");
const burstSniper = document.getElementById("burst-sniper");
const burstRow = document.getElementById("burst-row");
const infiniteSniper = document.getElementById("infinite-sniper");
const infiniteRow = document.getElementById("infinite-row");
const autoSniper = document.getElementById("auto-sniper");
const autoRow = document.getElementById("auto-row");
const who = document.getElementById("who");
let session = loadSession();
let authMode = "login";
aimHelp.checked = localStorage.getItem("easy-fps-aim") === "1";
aimHelp.addEventListener("change", () => {
  if (!isOwner()) {
    aimHelp.checked = false;
    return;
  }
  localStorage.setItem("easy-fps-aim", aimHelp.checked ? "1" : "0");
});
burstSniper.addEventListener("change", () => {
  if (!isOwner()) {
    burstSniper.checked = false;
    return;
  }
  localStorage.setItem("easy-fps-burst", burstSniper.checked ? "1" : "0");
});
infiniteSniper.addEventListener("change", () => {
  if (!isOwner()) {
    infiniteSniper.checked = false;
    return;
  }
  localStorage.setItem("easy-fps-infinite", infiniteSniper.checked ? "1" : "0");
});
autoSniper.addEventListener("change", () => {
  if (!isOwner()) {
    autoSniper.checked = false;
    return;
  }
  localStorage.setItem("easy-fps-auto", autoSniper.checked ? "1" : "0");
});

function loadSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY));
    if (saved && typeof saved.name === "string" && typeof saved.proof === "string") return saved;
  } catch {
    /* ask them to log in */
  }
  return null;
}

function loadUsers() {
  try {
    const saved = JSON.parse(localStorage.getItem(USERS_KEY));
    if (saved && typeof saved === "object") return saved;
  } catch {
    /* no accounts yet */
  }
  return {};
}

async function hashPassword(password) {
  const data = new TextEncoder().encode(password);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function isOwner() {
  return session?.name === OWNER && session?.proof === OWNER_HASH;
}

function showAccount(mode) {
  authMode = mode;
  account.hidden = false;
  menu.hidden = true;
  document.getElementById("auth-title").textContent = mode === "signup" ? "Sign up" : "Log in";
  document.getElementById("auth-submit").textContent = mode === "signup" ? "Sign up" : "Log in";
  document.getElementById("tab-login").classList.toggle("on", mode === "login");
  document.getElementById("tab-signup").classList.toggle("on", mode === "signup");
  document.getElementById("auth-pass").autocomplete = mode === "signup" ? "new-password" : "current-password";
}

function enterGame() {
  account.hidden = true;
  menu.hidden = false;
  const owner = isOwner();
  who.textContent = `Signed in as ${session.name}`;
  renderLocker();
  paintMeleeChoices();
  const meleeHelp = document.getElementById("melee-help");
  const fHelp = document.getElementById("f-help");
  const dashHelp = document.getElementById("dash-help");
  if (meleeHelp) {
    meleeHelp.innerHTML = owner
      ? "<kbd>1</kbd> primary <kbd>2</kbd> secondary <kbd>3</kbd> scythe"
      : "<kbd>1</kbd> primary <kbd>2</kbd> secondary <kbd>3</kbd> knife";
  }
  if (fHelp) fHelp.innerHTML = owner ? "<kbd>F</kbd> quick scythe" : "<kbd>F</kbd> sniper inspect";
  if (dashHelp) dashHelp.hidden = !owner;
  aimRow.hidden = !owner;
  aimKey.hidden = !owner;
  burstRow.hidden = !owner;
  infiniteRow.hidden = !owner;
  autoRow.hidden = !owner;
  if (!owner) {
    aimHelp.checked = false;
    burstSniper.checked = false;
    infiniteSniper.checked = false;
    autoSniper.checked = false;
  } else {
    burstSniper.checked = localStorage.getItem("easy-fps-burst") !== "0";
    infiniteSniper.checked = localStorage.getItem("easy-fps-infinite") === "1";
    autoSniper.checked = localStorage.getItem("easy-fps-auto") === "1";
  }
}

async function submitAuth(event) {
  event.preventDefault();
  const error = document.getElementById("auth-error");
  const name = document.getElementById("auth-name").value.trim().toLowerCase();
  const password = document.getElementById("auth-pass").value;
  if (!/^[a-z0-9]{3,16}$/.test(name)) {
    error.textContent = "Use 3 to 16 letters or numbers.";
    return;
  }
  if (password.length < 4) {
    error.textContent = "Password needs at least 4 characters.";
    return;
  }
  const proof = await hashPassword(password);
  const users = loadUsers();
  if (authMode === "signup") {
    if (name === OWNER || users[name]) {
      error.textContent = "That name is taken.";
      return;
    }
    users[name] = proof;
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } else if (name === OWNER) {
    if (proof !== OWNER_HASH) {
      error.textContent = "Wrong username or password.";
      return;
    }
  } else if (users[name] !== proof) {
    error.textContent = "Wrong username or password.";
    return;
  }
  session = { name, proof };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  error.textContent = "";
  document.getElementById("auth-pass").value = "";
  enterGame();
}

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
  if (!game || !session) return;
  audio.resume();
  menu.hidden = true;
  roundLoadout.hidden = true;
  game.start({
    mapId: extra.mapId || mapId,
    skinId: "night",
    botCount,
    weaponSkins,
    aimbot: isOwner() && aimHelp.checked,
    ownerAim: isOwner(),
    crystal: isOwner(),
    burstSniper: isOwner() && burstSniper.checked,
    infiniteSniper: isOwner() && infiniteSniper.checked,
    autoSniper: isOwner() && autoSniper.checked,
    loadout: { primary: primaryId, secondary: secondaryId, melee: isOwner() ? meleeId : "knife" },
    online: extra.online || false,
    spawn: extra.spawn || "host",
    mission: extra.online ? "gunfight" : missionId,
    botRank: extra.online ? "medium" : botRank,
    coins,
    name: session.name,
    thirdPerson: localStorage.getItem("easy-fps-third") === "1",
  });
  for (const msg of inbox) game.onNet(msg);
  inbox = [];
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
    roundLoadout.hidden = true;
    roomStatus.textContent = "";
    if (session) enterGame();
    else showAccount("login");
  };
  game.onLoadout = () => {
    roundLoadout.hidden = false;
    paintGear();
  };
  game.onAimbot = (on) => {
    if (!isOwner()) {
      aimHelp.checked = false;
      return;
    }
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

document.getElementById("tab-login").addEventListener("click", () => showAccount("login"));
document.getElementById("tab-signup").addEventListener("click", () => showAccount("signup"));
document.getElementById("auth-form").addEventListener("submit", (event) => {
  submitAuth(event);
});
document.getElementById("logout").addEventListener("click", () => {
  session = null;
  localStorage.removeItem(SESSION_KEY);
  closeLink();
  if (game && game.mode !== "menu") game.stop();
  showAccount("login");
});
if (session) enterGame();
else showAccount("login");

const gearList = document.getElementById("round-gear");
const gearNote = document.getElementById("gear-note");
[
  { id: "helmet", name: "Helmet", blurb: "$400 · 40 armor" },
  { id: "vest", name: "Vest", blurb: "$700 · half damage" },
].forEach((item) => {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.id = item.id;
  button.innerHTML = `<strong>${item.name}</strong><span>${item.blurb}</span>`;
  button.addEventListener("click", () => {
    if (!game) return;
    const result = game.toggleGear(item.id);
    gearNote.textContent = result === "poor" ? "Not enough money." : "";
    paintGear();
  });
  gearList.appendChild(button);
});

function paintGear() {
  if (!game) return;
  document.getElementById("round-money").textContent = `$${game.cash}. This money lasts for this match only.`;
  gearList.querySelectorAll("button").forEach((button) => {
    const kind = button.dataset.id;
    const wearing = kind === "helmet" ? game.player.armor > 0 && !game.buyHelmet : game.player.vest && !game.buyVest;
    const pending = kind === "helmet" ? game.buyHelmet : game.buyVest;
    button.classList.toggle("on", Boolean(wearing || pending));
    const name = kind === "helmet" ? "Helmet" : "Vest";
    const blurb = wearing ? "Already on" : pending ? "Bought for this life" : kind === "helmet" ? "$400 · 40 armor" : "$700 · half damage";
    button.innerHTML = `<strong>${name}</strong><span>${blurb}</span>`;
  });
}

document.getElementById("spawn").addEventListener("click", () => {
  if (!game) return;
  audio.resume();
  roundLoadout.hidden = true;
  gearNote.textContent = "";
  game.applyLoadout(primaryId, secondaryId, meleeId);
  game.respawnPlayer();
  document.getElementById("view").requestPointerLock();
});
