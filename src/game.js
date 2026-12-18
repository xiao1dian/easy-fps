import * as THREE from "./vendor/three.module.js";
import { mapById } from "./maps.js?v=48";
import { skinById, weaponSkins } from "./skins.js?v=41";
import { weapons } from "./weapons.js?v=38";
import { createTextures } from "./textures.js?v=3";

const RADIUS = 0.34;
const STAND_H = 1.72;
const CROUCH_H = 1.15;
const SLIDE_H = 0.78;
const SLIDE_SPEED = 12.4;
const DASH_SPEED = 26;
const EYE_DROP = 0.14;
const GRAVITY = 16.5;
const JUMP = 6.9;
const RUN = 5.7;
const WIN_SCORE = 12;
const START_CASH = 800;
const HELMET_PRICE = 400;
const VEST_PRICE = 700;
const HELMET_ARMOR = 40;
const KILL_CASH = 300;
const ROUND_WIN_CASH = 1000;
const ROUND_LOSS_CASH = 500;

function botRoster(rank, count) {
  const n = clamp(count || 2, 1, 8);
  const one = rank === "hard"
    ? { name: "Hard", style: "hold", weapon: "sniper", rank: "hard" }
    : rank === "easy"
      ? { name: "Easy", style: "pistol", weapon: "pistol", rank: "easy" }
      : { name: "Medium", style: "rifle", weapon: "rifle", rank: "medium" };
  return Array.from({ length: n }, () => ({ ...one }));
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function angleDiff(from, to) {
  let diff = to - from;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function lookDir(yaw, pitch) {
  const cp = Math.cos(pitch);
  return new THREE.Vector3(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
}

function aabbOf(wall) {
  const [x, y, z] = wall.p;
  const [w, h, d] = wall.s;
  return {
    minx: x - w / 2,
    maxx: x + w / 2,
    miny: y - h / 2,
    maxy: y + h / 2,
    minz: z - d / 2,
    maxz: z + d / 2,
  };
}

function overlapXZ(x, z, radius, box) {
  const cx = clamp(x, box.minx, box.maxx);
  const cz = clamp(z, box.minz, box.maxz);
  const dx = x - cx;
  const dz = z - cz;
  return dx * dx + dz * dz < radius * radius;
}

function rayBox(ox, oy, oz, dx, dy, dz, box, maxT) {
  let tmin = 0;
  let tmax = maxT;
  const mins = [box.minx, box.miny, box.minz];
  const maxs = [box.maxx, box.maxy, box.maxz];
  const origin = [ox, oy, oz];
  const dir = [dx, dy, dz];
  for (let i = 0; i < 3; i += 1) {
    if (Math.abs(dir[i]) < 1e-8) {
      if (origin[i] < mins[i] || origin[i] > maxs[i]) return null;
    } else {
      let t1 = (mins[i] - origin[i]) / dir[i];
      let t2 = (maxs[i] - origin[i]) / dir[i];
      if (t1 > t2) {
        const swap = t1;
        t1 = t2;
        t2 = swap;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  if (tmax < 0) return null;
  const dist = tmin >= 0 ? tmin : tmax;
  if (dist < 0.04 || dist > maxT) return null;
  return dist;
}

function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, radius) {
  const lx = ox - cx;
  const ly = oy - cy;
  const lz = oz - cz;
  const b = lx * dx + ly * dy + lz * dz;
  const c = lx * lx + ly * ly + lz * lz - radius * radius;
  const h = b * b - c;
  if (h < 0) return null;
  const s = Math.sqrt(h);
  const near = -b - s;
  if (near > 0.04) return near;
  const far = -b + s;
  return far > 0.04 ? far : null;
}

function rayCapsule(ox, oy, oz, dx, dy, dz, x, z, y0, y1, radius) {
  let best = null;
  const a = dx * dx + dz * dz;
  const oxz = ox - x;
  const ozz = oz - z;
  const b = 2 * (oxz * dx + ozz * dz);
  const c = oxz * oxz + ozz * ozz - radius * radius;
  if (a > 1e-8) {
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const t = (-b - Math.sqrt(disc)) / (2 * a);
      if (t > 0.04) {
        const y = oy + dy * t;
        if (y >= y0 && y <= y1) best = t;
      }
    }
  }
  const capA = raySphere(ox, oy, oz, dx, dy, dz, x, y0, z, radius);
  const capB = raySphere(ox, oy, oz, dx, dy, dz, x, y1, z, radius);
  if (capA != null && (best == null || capA < best)) best = capA;
  if (capB != null && (best == null || capB < best)) best = capB;
  return best;
}

function makeMaterial(color, metal, roughness) {
  return new THREE.MeshStandardMaterial({ color, metalness: metal, roughness });
}

function darkMatterMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#07060d";
  ctx.fillRect(0, 0, 256, 256);
  const clouds = ["#5b22d6", "#c43cff", "#2f6dff", "#ff4ec8", "#140824"];
  for (let i = 0; i < 46; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const radius = 10 + Math.random() * 36;
    const paint = ctx.createRadialGradient(x, y, 0, x, y, radius);
    paint.addColorStop(0, clouds[i % clouds.length]);
    paint.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 90; i += 1) {
    ctx.globalAlpha = 0.35 + Math.random() * 0.65;
    ctx.fillStyle = i % 5 === 0 ? "#f2c9ff" : "#ffffff";
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.4, 1.4);
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({
    map: texture,
    emissive: "#4a1d86",
    emissiveMap: texture,
    emissiveIntensity: 0.62,
    metalness: 0.78,
    roughness: 0.32,
  });
}

function caseHardenedGem() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#1a62c8";
  ctx.fillRect(0, 0, 256, 256);
  const pools = [
    ["#3d92ff", 40, 36, 70],
    ["#8ae4ff", 150, 60, 58],
    ["#123f9a", 90, 150, 72],
    ["#6d5cff", 188, 150, 42],
    ["#ffd56a", 48, 190, 58],
    ["#d8f4ff", 170, 28, 36],
    ["#2f78e8", 210, 96, 50],
    ["#ffe7a0", 124, 210, 48],
    ["#49b0ff", 80, 80, 40],
  ];
  pools.forEach(([color, x, y, radius]) => {
    const paint = ctx.createRadialGradient(x, y, 0, x, y, radius);
    paint.addColorStop(0, color);
    paint.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 0.45;
  for (let i = 0; i < 7; i += 1) {
    ctx.strokeStyle = i % 3 === 0 ? "#b7e6ff" : i % 3 === 1 ? "#123f86" : "#e2b85a";
    ctx.lineWidth = 5 + (i % 2) * 3;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 12) {
      const y = 18 + i * 34 + Math.sin(x * 0.045 + i) * 12;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return new THREE.MeshStandardMaterial({
    map: texture,
    color: "#d7ecff",
    metalness: 0.92,
    roughness: 0.08,
    emissive: "#2a6dff",
    emissiveMap: texture,
    emissiveIntensity: 0.2,
  });
}

function makeKarambit() {
  const gem = caseHardenedGem();
  const steel = makeMaterial("#e8eef6", 0.94, 0.1);
  const gripMat = makeMaterial("#14161a", 0.42, 0.46);
  const scaleMat = makeMaterial("#3a2618", 0.22, 0.6);
  const knife = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0072, 12, 28), steel);
  knife.add(ring);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.026, 10), steel);
  collar.position.set(0, 0.042, 0);
  knife.add(collar);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.11, 0.016), gripMat);
  grip.position.set(0, 0.108, 0);
  knife.add(grip);
  const scaleL = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.096, 0.02), scaleMat);
  scaleL.position.set(-0.013, 0.108, 0);
  const scaleR = scaleL.clone();
  scaleR.position.x = 0.013;
  knife.add(scaleL, scaleR);
  [0.078, 0.142].forEach((y) => {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.034, 8), steel);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(0, y, 0);
    knife.add(pin);
  });
  const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 0.02), steel);
  bolster.position.set(0.004, 0.17, 0);
  knife.add(bolster);
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.006, 0.016);
  shape.lineTo(0.042, 0.05);
  shape.lineTo(0.092, 0.036);
  shape.lineTo(0.132, -0.006);
  shape.lineTo(0.146, -0.048);
  shape.lineTo(0.108, -0.086);
  shape.lineTo(0.098, -0.052);
  shape.lineTo(0.118, -0.016);
  shape.lineTo(0.078, 0.012);
  shape.lineTo(0.034, 0.018);
  shape.lineTo(0.004, 0.004);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.0016,
    bevelSize: 0.0014,
    bevelSegments: 1,
    curveSegments: 2,
  });
  geo.translate(0, 0, -0.004);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * 16 + 0.2, uv.getY(i) * 16 + 0.55);
  uv.needsUpdate = true;
  const blade = new THREE.Mesh(geo, gem);
  blade.position.set(0.008, 0.176, 0);
  knife.add(blade);
  const edge = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.192, 0.006),
      new THREE.Vector3(0.055, 0.214, 0.006),
      new THREE.Vector3(0.1, 0.198, 0.006),
      new THREE.Vector3(0.138, 0.15, 0.006),
      new THREE.Vector3(0.118, 0.1, 0.006),
    ]), 18, 0.0024, 5, false),
    steel
  );
  knife.add(edge);
  return knife;
}

function crystalMaterial() {
  const material = new THREE.MeshPhysicalMaterial({
    color: "#bff8ff",
    emissive: "#7d4dff",
    emissiveIntensity: 0.85,
    metalness: 0.05,
    roughness: 0.04,
    transmission: 0.72,
    thickness: 0.45,
    transparent: true,
    opacity: 0.92,
  });
  material.userData.crystal = true;
  return material;
}

function auraMaterial(color, opacity) {
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  material.userData.aura = true;
  return material;
}

const ORBIT_UP = new THREE.Vector3(0, 1, 0);
const ORBIT_OUT = new THREE.Vector3();

function addCrystalAura(parent, { length, centerZ, rings = 8, count = 10, scale = 1 }) {
  const aura = new THREE.Group();
  const field = auraMaterial("#d8c8ff", 0.2);
  const sheet = new THREE.PlaneGeometry(0.13 * scale, 0.07 * scale);
  for (let ring = 0; ring < rings; ring += 1) {
    const along = rings === 1 ? 0.5 : ring / (rings - 1);
    const z = centerZ + length * 0.5 - along * length;
    const radius = (0.062 + Math.sin(along * Math.PI) * 0.016) * scale;
    for (let i = 0; i < count; i += 1) {
      const mesh = new THREE.Mesh(sheet, field);
      mesh.userData.orbit = {
        field: true,
        angle: (i / count) * Math.PI * 2 + ring * 0.4,
        radius,
        z,
        spin: ring % 2 === 0 ? 0.32 : -0.24,
        phase: i * 0.55 + ring,
        size: 0.9 + (i % 4) * 0.06,
      };
      poseOrbitCrystal(mesh, ring * 0.15);
      aura.add(mesh);
    }
  }
  parent.add(aura);
  return aura;
}

function poseOrbitCrystal(mesh, time) {
  const orbit = mesh.userData.orbit;
  const angle = orbit.angle + time * orbit.spin;
  const breathe = orbit.radius * (1 + Math.sin(time * 2.3 + orbit.phase) * 0.16);
  mesh.position.set(Math.cos(angle) * breathe, Math.sin(angle) * breathe, orbit.z + Math.sin(time * 1.5 + orbit.phase) * 0.02);
  ORBIT_OUT.set(Math.cos(angle), Math.sin(angle), 0.14).normalize();
  mesh.quaternion.setFromUnitVectors(ORBIT_UP, ORBIT_OUT);
  if (!orbit.field) mesh.rotateZ(time * 1.8 + orbit.phase);
  mesh.scale.setScalar(orbit.size * (orbit.field ? 0.92 + Math.sin(time * 1.6 + orbit.phase) * 0.1 : 0.86 + Math.sin(time * 3 + orbit.phase) * 0.14));
}

function trailMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  const paint = ctx.createLinearGradient(0, 0, 128, 0);
  paint.addColorStop(0, "rgba(70,30,170,0)");
  paint.addColorStop(0.16, "rgba(150,110,255,0.05)");
  paint.addColorStop(0.38, "#d8c4ff");
  paint.addColorStop(0.5, "#ffffff");
  paint.addColorStop(0.64, "#b48cff");
  paint.addColorStop(0.84, "rgba(120,70,220,0.08)");
  paint.addColorStop(1, "rgba(40,10,90,0)");
  ctx.fillStyle = paint;
  ctx.fillRect(0, 0, 128, 32);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: "#e7d4ff",
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  material.userData.flow = true;
  return material;
}

function addBox(group, w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function addBarrel(group, radius, length, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 12), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function aimLimb(mesh, from, to, width, height) {
  const delta = to.clone().sub(from);
  const length = Math.max(0.05, delta.length());
  mesh.geometry.dispose();
  mesh.geometry = new THREE.BoxGeometry(width, height, length);
  mesh.position.copy(from).lerp(to, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), delta.normalize());
  return length;
}

function attachReload(group, parts, hand, pull, grabOffset) {
  group.userData.reload = {
    parts: parts.map((mesh) => ({ mesh, rest: mesh.position.clone() })),
    hand,
    handRest: hand.position.clone(),
    handRestRot: hand.rotation.clone(),
    pull,
    grabOffset,
  };
}

function reloadOut(progress) {
  if (progress < 0.16) return 0;
  if (progress < 0.42) return (progress - 0.16) / 0.26;
  if (progress < 0.55) return 1;
  if (progress < 0.82) return 1 - (progress - 0.55) / 0.27;
  return 0;
}

function poseReload(group, progress) {
  const rig = group.userData.reload;
  if (!rig) return 0;
  const out = reloadOut(progress);
  const reach = Math.min(1, progress / 0.16);
  const returning = progress > 0.82 ? (progress - 0.82) / 0.18 : 0;
  rig.parts.forEach(({ mesh, rest }) => {
    mesh.position.copy(rest).addScaledVector(rig.pull, out);
  });
  const magAt = rig.parts[0].rest.clone().addScaledVector(rig.pull, out);
  let node = rig.parts[0].mesh.parent;
  while (node && node !== group) {
    magAt.add(node.position);
    node = node.parent;
  }
  const grabbing = magAt.clone().add(rig.grabOffset);
  if (progress < 0.16) rig.hand.position.lerpVectors(rig.handRest, grabbing, reach);
  else if (progress > 0.82) rig.hand.position.lerpVectors(grabbing, rig.handRest, returning);
  else rig.hand.position.copy(grabbing);
  rig.hand.rotation.x = -0.7 * (progress < 0.16 ? reach : progress > 0.82 ? 1 - returning : 1);
  return out;
}

function smooth01(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

function resetReload(group) {
  const rig = group?.userData.reload;
  if (rig) {
    rig.parts.forEach(({ mesh, rest }) => mesh.position.copy(rest));
    rig.hand.position.copy(rig.handRest);
    if (rig.handRestRot) rig.hand.rotation.copy(rig.handRestRot);
    else rig.hand.rotation.set(0, 0, 0);
  }
  const myth = group?.userData.mythicReload;
  if (!myth) return;
  myth.sniper.position.copy(myth.sniperRest);
  myth.sniper.rotation.set(0, 0, 0);
  myth.mag.position.copy(myth.magRest);
  myth.mag.rotation.copy(myth.magRestRot);
  myth.mag.scale.setScalar(1);
  myth.bolt.position.copy(myth.boltRest);
  myth.bolt.rotation.set(0, 0, 0);
  myth.fx.visible = false;
  myth.glow.intensity = 0;
}

function poseSniperReload(group, progress, time) {
  const rig = group.userData.reload;
  const myth = group.userData.mythicReload;
  if (!rig || !myth) return 0;
  const { sniper, sniperRest, mag, magRest, magRestRot, bolt, boltRest, fx, sparks, ring, ring2, glow } = myth;
  const show = progress < 0.12 ? smooth01(progress / 0.12) : progress > 0.88 ? 1 - smooth01((progress - 0.88) / 0.12) : 1;
  const sway = Math.sin(progress * Math.PI * 4) * show;
  sniper.position.set(
    sniperRest.x - show * 0.05,
    sniperRest.y + show * 0.07 + sway * 0.015,
    sniperRest.z + show * 0.02
  );
  sniper.rotation.set(show * 0.22 + sway * 0.04, -show * 0.32, show * 0.26 + sway * 0.05);

  let magT = 0;
  if (progress < 0.1) magT = 0;
  else if (progress < 0.3) magT = smooth01((progress - 0.1) / 0.2);
  else if (progress < 0.52) magT = 1;
  else if (progress < 0.72) magT = 1 - smooth01((progress - 0.52) / 0.2);
  const spins = progress < 0.1 ? 0 : Math.min(1, (progress - 0.1) / 0.62);
  mag.position.set(
    magRest.x - magT * 0.1,
    magRest.y + magT * 0.04 + Math.sin(time * 16) * magT * 0.02,
    magRest.z + magT * 0.07
  );
  mag.rotation.set(
    magRestRot.x + spins * Math.PI * 6,
    magRestRot.y + spins * Math.PI * 3,
    magRestRot.z + magT * 0.8
  );
  mag.scale.setScalar(1 + magT * 0.16);

  fx.visible = show > 0.05;
  sparks.forEach((shard, index) => {
    const ang = time * (8 + index * 0.2) + index * 0.85;
    const radius = 0.045 + show * 0.07;
    shard.position.set(Math.cos(ang) * radius, Math.sin(ang * 1.5) * radius * 0.65, Math.sin(ang) * radius);
    shard.rotation.set(time * 5, time * 3.2, ang);
    shard.scale.setScalar(0.75 + show * 0.35);
  });
  const ringScale = 0.55 + show * 0.85 + Math.sin(time * 18) * 0.06;
  ring.scale.setScalar(ringScale);
  ring.rotation.set(time * 6, time * 2.4, 0.5);
  ring2.scale.setScalar(ringScale * 0.66);
  ring2.rotation.set(-time * 5, 0.8, time * 3.4);

  const rackWindow = progress > 0.7 && progress < 0.9 ? (progress - 0.7) / 0.2 : 0;
  const rack = rackWindow ? Math.sin(rackWindow * Math.PI * 2) : 0;
  bolt.position.set(boltRest.x, boltRest.y + Math.abs(rack) * 0.03, boltRest.z - Math.abs(rack) * 0.28);
  bolt.rotation.y = rack * 1.4;
  glow.intensity = show * 2.6 + magT * 3.2;

  const grab = mag.position.clone().applyQuaternion(sniper.quaternion).add(sniper.position);
  grab.x += 0.05;
  grab.y -= 0.03;
  grab.z += 0.04;
  const reach = Math.min(1, progress / 0.1);
  const back = progress > 0.86 ? smooth01((progress - 0.86) / 0.14) : 0;
  if (progress < 0.1) rig.hand.position.lerpVectors(rig.handRest, grab, reach);
  else if (progress > 0.86) rig.hand.position.lerpVectors(grab, rig.handRest, back);
  else rig.hand.position.copy(grab);
  rig.hand.rotation.set(-1.1 * show, 0.5 * magT, 0.8 * show);
  return show;
}

function riverMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 64, 256);
  const stream = ctx.createLinearGradient(0, 0, 64, 0);
  stream.addColorStop(0, "rgba(40,140,255,0)");
  stream.addColorStop(0.5, "rgba(170,235,255,0.45)");
  stream.addColorStop(1, "rgba(40,140,255,0)");
  ctx.fillStyle = stream;
  ctx.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 4; i += 1) {
    const y = 24 + i * 64;
    const glow = ctx.createRadialGradient(32, y, 2, 32, y + 10, 42);
    glow.addColorStop(0, "rgba(255,255,255,0.95)");
    glow.addColorStop(0.4, "rgba(120,220,255,0.7)");
    glow.addColorStop(1, "rgba(40,150,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, y - 36, 64, 78);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 3);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: "#d7f4ff",
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  material.userData.flow = "down";
  material.userData.flowSpeed = 1.7;
  material.userData.aura = false;
  return material;
}

function makeCrystalScythe(crystal) {
  const scythe = new THREE.Group();
  [
    [0.0, -0.4, 0.072, 0.3, 0.12, 0.2],
    [0.022, -0.16, 0.062, 0.28, -0.22, -0.18],
    [-0.016, 0.08, 0.068, 0.28, 0.2, 0.24],
    [0.018, 0.28, 0.055, 0.24, -0.16, 0.18],
  ].forEach(([x, y, w, h, rx, rz]) => {
    const chunk = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.72), crystal);
    chunk.position.set(x, y, 0);
    chunk.rotation.set(rx, 0.35, rz);
    scythe.add(chunk);
  });
  [[0.05, -0.22, 0.04], [-0.045, -0.02, 0.035], [0.04, 0.18, 0.03]].forEach(([x, y, size]) => {
    const thorn = new THREE.Mesh(new THREE.OctahedronGeometry(size, 0), crystal);
    thorn.position.set(x, y, 0.02);
    thorn.rotation.set(0.4, 0.2, 0.8);
    scythe.add(thorn);
  });
  const shape = new THREE.Shape();
  shape.moveTo(0.04, 0.0);
  shape.lineTo(0.0, 0.1);
  shape.lineTo(-0.07, 0.04);
  shape.lineTo(-0.12, 0.22);
  shape.lineTo(-0.2, 0.08);
  shape.lineTo(-0.26, 0.28);
  shape.lineTo(-0.36, 0.1);
  shape.lineTo(-0.42, 0.26);
  shape.lineTo(-0.52, 0.06);
  shape.lineTo(-0.58, 0.16);
  shape.lineTo(-0.68, -0.02);
  shape.lineTo(-0.76, -0.2);
  shape.quadraticCurveTo(-0.4, 0.02, 0.02, -0.02);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.002,
    bevelSegments: 1,
    curveSegments: 6,
  });
  geo.translate(0, 0, -0.012);
  const blade = new THREE.Mesh(geo, crystal);
  blade.position.set(-0.01, 0.32, 0);
  scythe.add(blade);
  [[-0.12, 0.22], [-0.26, 0.28], [-0.42, 0.26], [-0.58, 0.16]].forEach(([x, y]) => {
    const tooth = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), crystal);
    tooth.scale.set(0.45, 1.15, 0.4);
    tooth.position.set(x - 0.01, y + 0.32, 0);
    tooth.rotation.set(0.2, 0.4, -0.6);
    scythe.add(tooth);
  });
  const collar = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), crystal);
  collar.scale.set(0.8, 0.55, 0.7);
  collar.position.set(0.01, 0.34, 0);
  collar.rotation.set(0.4, 0.2, 0.3);
  scythe.add(collar);
  const flow = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.74, 0.1, 0.035),
    new THREE.Vector3(-0.46, 0.5, 0.04),
    new THREE.Vector3(-0.16, 0.58, 0.038),
    new THREE.Vector3(0.03, 0.36, 0.045),
    new THREE.Vector3(0.02, 0.08, 0.05),
    new THREE.Vector3(-0.015, -0.2, 0.042),
    new THREE.Vector3(0.02, -0.48, 0.03),
  ]);
  const river = new THREE.Mesh(new THREE.TubeGeometry(flow, 32, 0.012, 6, false), riverMaterial());
  const coreMat = riverMaterial();
  coreMat.opacity = 1;
  coreMat.userData.flowSpeed = 2.3;
  const core = new THREE.Mesh(new THREE.TubeGeometry(flow, 32, 0.005, 5, false), coreMat);
  scythe.add(river, core);
  return scythe;
}

function createViewModel(weaponId, skin, exclusive) {
  const group = new THREE.Group();
  const primary = makeMaterial(skin.primary, skin.metal, 0.38);
  const accent = makeMaterial(skin.accent, 0.45, 0.42);
  const dark = makeMaterial("#1a1c20", 0.25, 0.62);
  const sleeve = makeMaterial(skin.sleeve, 0.05, 0.86);
  const steel = makeMaterial("#cfd6df", 0.8, 0.25);

  const leftArm = addBox(group, 0.09, 0.09, 0.34, sleeve, -0.01, -0.1, 0.22);
  const reloadHand = weaponId === "knife" ? null : addBox(group, 0.08, 0.07, 0.22, sleeve, 0.13, -0.1, 0.2);
  if (weaponId === "sniper" && exclusive) {
    const onBarrel = new THREE.Vector3(-0.11, 0.0, -0.66);
    const reach = aimLimb(leftArm, new THREE.Vector3(-0.02, -0.15, 0.32), onBarrel, 0.062, 0.054);
    const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.048, 0.1), sleeve);
    leftHand.position.set(-0.01, 0.012, reach / 2);
    leftArm.add(leftHand);
    const onGrip = new THREE.Vector3(0.12, -0.04, 0.1);
    const rightReach = aimLimb(reloadHand, new THREE.Vector3(0.2, -0.14, 0.36), onGrip, 0.068, 0.06);
    const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.078, 0.09), sleeve);
    rightHand.position.set(0.012, -0.008, rightReach / 2);
    rightHand.rotation.z = -0.45;
    reloadHand.add(rightHand);
  }

  if (weaponId === "knife" && !exclusive) {
    const steel = makeMaterial("#c5ccd4", 0.55, 0.28);
    const edgeMat = makeMaterial("#f4f7fb", 0.9, 0.12);
    const handleMat = makeMaterial("#2a241c", 0.25, 0.72);
    const wrapMat = makeMaterial("#4a4034", 0.35, 0.62);
    const knife = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.32), steel);
    blade.position.set(0, 0.012, -0.2);
    knife.add(blade);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.008, 0.3), edgeMat);
    edge.position.set(0.006, -0.006, -0.19);
    knife.add(edge);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.05, 4), steel);
    tip.rotation.x = -Math.PI / 2;
    tip.position.set(0, 0.012, -0.38);
    knife.add(tip);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.016), steel);
    guard.position.set(0, 0, -0.03);
    knife.add(guard);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.1), handleMat);
    handle.position.set(0, -0.002, 0.04);
    knife.add(handle);
    const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.062), wrapMat);
    wrap.position.set(0, -0.002, 0.038);
    knife.add(wrap);
    const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.016), steel);
    pommel.position.set(0, -0.002, 0.1);
    knife.add(pommel);
    knife.position.set(0.12, -0.08, -0.28);
    knife.rotation.set(0.4, 0.2, -0.7);
    knife.userData.rest = knife.position.clone();
    knife.userData.restX = knife.rotation.x;
    knife.userData.restY = knife.rotation.y;
    knife.userData.restRot = knife.rotation.z;
    knife.userData.karambit = false;
    group.add(knife);
    group.userData.blade = knife;
  } else if (weaponId === "knife") {
    const knife = makeKarambit();
    knife.position.set(0.02, 0.0, -0.22);
    knife.rotation.z = 2.35;
    knife.scale.setScalar(1.85);
    leftArm.visible = false;
    knife.userData.rest = knife.position.clone();
    knife.userData.restX = 0;
    knife.userData.restY = 0;
    knife.userData.restRot = 2.35;
    knife.userData.karambit = true;
    group.add(knife);
    group.userData.blade = knife;
  } else if (weaponId === "scythe") {
    const crystal = crystalMaterial();
    crystal.color.set("#d7f6ff");
    crystal.emissive.set("#7ecfff");
    const scythe = makeCrystalScythe(crystal);
    scythe.position.set(0.05, -0.12, -0.62);
    scythe.rotation.set(0.15, -0.55, -0.72);
    scythe.scale.setScalar(0.92);
    scythe.userData.rest = scythe.position.clone();
    scythe.userData.restX = scythe.rotation.x;
    scythe.userData.restY = scythe.rotation.y;
    scythe.userData.restRot = scythe.rotation.z;
    scythe.userData.scythe = true;
    group.add(scythe);
    group.userData.blade = scythe;
  } else if (weaponId === "pistol") {
    addBarrel(group, 0.018, 0.18, dark, 0.04, -0.02, -0.08);
    addBox(group, 0.05, 0.07, 0.16, primary, 0.04, -0.03, 0.04);
    const mag = addBox(group, 0.03, 0.08, 0.05, accent, 0.04, -0.08, 0.02);
    attachReload(group, [mag], reloadHand, new THREE.Vector3(-0.1, 0.12, 0.04), new THREE.Vector3(0.04, -0.05, 0.07));
  } else if (weaponId === "revolver") {
    addBarrel(group, 0.015, 0.2, dark, 0.04, -0.015, -0.1);
    addBox(group, 0.046, 0.055, 0.1, primary, 0.04, -0.02, 0.04);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 8), accent);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0.04, -0.015, -0.01);
    group.add(drum);
    addBox(group, 0.028, 0.07, 0.04, dark, 0.04, -0.07, 0.03);
    attachReload(group, [drum], reloadHand, new THREE.Vector3(-0.08, 0.1, 0.06), new THREE.Vector3(0.03, -0.04, 0.05));
  } else if (weaponId === "smg") {
    addBarrel(group, 0.02, 0.28, dark, 0.03, 0.0, -0.12);
    addBox(group, 0.07, 0.08, 0.22, primary, 0.03, -0.01, 0.06);
    const mag = addBox(group, 0.04, 0.14, 0.05, accent, 0.03, -0.1, 0.04);
    addBox(group, 0.05, 0.04, 0.1, accent, 0.03, 0.04, 0.02);
    attachReload(group, [mag], reloadHand, new THREE.Vector3(-0.1, 0.14, 0.04), new THREE.Vector3(0.04, -0.05, 0.07));
  } else if (weaponId === "shotgun") {
    addBarrel(group, 0.028, 0.46, dark, 0.01, 0.02, -0.16);
    addBarrel(group, 0.028, 0.46, dark, 0.055, 0.02, -0.16);
    addBox(group, 0.09, 0.08, 0.22, primary, 0.03, -0.01, 0.1);
    addBox(group, 0.07, 0.06, 0.1, accent, 0.03, -0.01, -0.02);
    const mag = addBox(group, 0.04, 0.1, 0.05, dark, 0.03, -0.08, 0.08);
    attachReload(group, [mag], reloadHand, new THREE.Vector3(-0.1, 0.14, 0.04), new THREE.Vector3(0.04, -0.05, 0.07));
  } else if (weaponId === "sniper" && !exclusive) {
    addBarrel(group, 0.016, 0.72, dark, 0.02, 0.03, -0.3);
    addBox(group, 0.055, 0.07, 0.32, primary, 0.02, 0.01, 0.08);
    addBox(group, 0.04, 0.045, 0.24, accent, 0.02, 0.075, -0.04);
    addBox(group, 0.028, 0.11, 0.05, dark, 0.02, -0.07, 0.08);
    addBox(group, 0.04, 0.055, 0.24, primary, 0.02, 0.01, 0.3);
    const mag = addBox(group, 0.035, 0.1, 0.05, accent, 0.02, -0.06, -0.16);
    attachReload(group, [mag], reloadHand, new THREE.Vector3(-0.1, 0.14, 0.04), new THREE.Vector3(0.04, -0.05, 0.07));
    addBox(group, 0.012, 0.04, 0.012, steel, 0.02, 0.055, -0.64);
  } else if (weaponId === "sniper") {
    const matter = darkMatterMaterial();
    const crystal = crystalMaterial();
    const ice = crystalMaterial();
    ice.color.set("#e7fbff");
    ice.emissive.set("#b7e6ff");
    const trail = trailMaterial();
    const sniper = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.78, 6), crystal);
    barrel.rotation.x = -Math.PI / 2;
    barrel.position.set(0.02, 0.02, -0.46);
    sniper.add(barrel);
    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 0.2, 6), crystal);
    shoulder.rotation.x = -Math.PI / 2;
    shoulder.position.set(0.02, 0.015, -0.04);
    sniper.add(shoulder);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.016, 0.08, 6), ice);
    crown.rotation.x = -Math.PI / 2;
    crown.position.set(0.02, 0.02, -0.86);
    sniper.add(crown);
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.62, 5), ice);
    ridge.rotation.x = -Math.PI / 2;
    ridge.position.set(0.02, 0.046, -0.42);
    sniper.add(ridge);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), ice);
    tip.scale.set(0.7, 0.7, 1.7);
    tip.position.set(0.02, 0.02, -0.94);
    sniper.add(tip);
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), crystal);
    body.scale.set(0.72, 0.8, 1.65);
    body.position.set(0.02, 0.0, 0.1);
    sniper.add(body);
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), matter);
    heart.scale.set(0.85, 0.7, 1.4);
    heart.position.set(0.02, -0.005, 0.1);
    sniper.add(heart);
    const grip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.15, 5), crystal);
    grip.position.set(0.02, -0.09, 0.12);
    sniper.add(grip);
    const stock = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), crystal);
    stock.scale.set(0.5, 0.65, 1.45);
    stock.rotation.x = 0.45;
    stock.position.set(0.02, -0.01, 0.28);
    sniper.add(stock);
    const scope = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), ice);
    scope.scale.set(0.62, 0.7, 1.7);
    scope.position.set(0.02, 0.1, -0.02);
    sniper.add(scope);
    const lens = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), ice);
    lens.position.set(0.02, 0.1, -0.15);
    sniper.add(lens);
    const bandMat = ice.clone();
    bandMat.color.set("#f7fdff");
    bandMat.emissive.set("#d9fbff");
    bandMat.opacity = 0.96;
    bandMat.emissiveIntensity = 1.6;
    bandMat.userData.crystal = true;
    [-0.68, -0.52, -0.36, -0.2, -0.04].forEach((z) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.013, 8, 28), bandMat);
      band.position.set(0.02, 0.02, z);
      sniper.add(band);
    });
    const starMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    });
    const starIce = new THREE.MeshBasicMaterial({
      color: "#bff8ff",
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    });
    const stars = new THREE.Group();
    stars.position.set(0.02, 0.02, 0);
    const starZ = [-0.74, -0.56, -0.38, -0.2];
    for (let i = 0; i < 8; i += 1) {
      const star = new THREE.Group();
      const armA = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), i % 2 ? starMat : starIce);
      armA.scale.set(0.32, 1.8, 0.32);
      const armB = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), starMat);
      armB.scale.set(1.8, 0.32, 0.32);
      star.add(armA, armB);
      star.userData.orbit = {
        angle: (i / 8) * Math.PI * 2,
        radius: 0.092 + (i % 3) * 0.012,
        z: starZ[i % starZ.length],
        spin: i % 2 ? 1.05 : -1.25,
        phase: i * 0.65,
        size: 1.05,
      };
      poseOrbitCrystal(star, i * 0.2);
      stars.add(star);
    }
    sniper.add(stars);
    const magCrystal = crystal.clone();
    magCrystal.color.set("#dff8ff");
    magCrystal.emissive.set("#8fdfff");
    magCrystal.emissiveIntensity = 1.15;
    magCrystal.userData = { crystal: true, mag: true };
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 0.07, 6), crystal);
    well.position.set(0.02, -0.012, -0.36);
    sniper.add(well);
    const mag = new THREE.Group();
    mag.position.set(0.02, -0.05, -0.36);
    mag.rotation.x = 0.22;
    const magBody = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.1, 6), magCrystal);
    mag.add(magBody);
    const magCap = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), ice);
    magCap.scale.set(1.05, 0.4, 0.75);
    magCap.position.set(0, -0.052, 0);
    mag.add(magCap);
    const fx = new THREE.Group();
    const sparkMat = new THREE.MeshBasicMaterial({ color: "#f4fdff" });
    const sparks = [];
    for (let i = 0; i < 10; i += 1) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.016 + (i % 3) * 0.005, 0), i % 2 ? sparkMat : magCrystal);
      fx.add(shard);
      sparks.push(shard);
    }
    const ringMat = new THREE.MeshBasicMaterial({
      color: "#e7fbff",
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.005, 8, 24), ringMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.003, 6, 20), ringMat);
    fx.add(ring, ring2);
    fx.visible = false;
    mag.add(fx);
    const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), ice);
    bolt.scale.set(0.55, 0.42, 1.4);
    bolt.position.set(0.02, 0.078, -0.02);
    sniper.add(bolt);
    const glow = new THREE.PointLight("#c8fbff", 0, 1.8, 2);
    glow.position.set(-0.1, 0.0, 0.08);
    sniper.add(glow);
    sniper.add(mag);
    attachReload(group, [mag], reloadHand, new THREE.Vector3(-0.16, 0.08, 0.16), new THREE.Vector3(0.04, -0.03, 0.04));
    [[0.055, 0.055, -0.42, 0.03, 0.6], [-0.03, 0.06, -0.58, 0.024, 1.1], [0.04, -0.01, -0.22, 0.026, 0.3], [0.0, 0.15, 0.04, 0.022, 0.8]].forEach(([x, y, z, size, spin]) => {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(size, 0), crystal);
      shard.scale.set(0.7, 0.7, 1.6);
      shard.position.set(x, y, z);
      shard.rotation.set(spin, 0.4, 0.2);
      sniper.add(shard);
    });
    [
      [0.02, 0.058, -0.38, 0.034, 1.02],
      [0.046, 0.05, -0.34, 0.018, 0.86],
      [-0.006, 0.052, -0.4, 0.014, 0.74],
    ].forEach(([x, y, z, width, length]) => {
      const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(width, length), trail);
      ribbon.position.set(x, y, z);
      ribbon.rotation.x = -Math.PI / 2;
      sniper.add(ribbon);
    });
    const shield = new THREE.Group();
    shield.position.set(0.02, 0.03, -0.32);
    shield.userData.shield = true;
    const fieldMat = auraMaterial("#8ecfff", 0.18);
    fieldMat.userData.aura = false;
    const field = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), fieldMat);
    field.scale.set(0.62, 0.46, 2.35);
    shield.add(field);
    const veilMat = auraMaterial("#c9b0ff", 0.14);
    veilMat.userData.aura = false;
    const veil = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), veilMat);
    veil.scale.set(0.78, 0.56, 2.55);
    shield.add(veil);
    const rippleBlue = auraMaterial("#b7e6ff", 0.22);
    rippleBlue.userData.aura = false;
    const ripplePurple = auraMaterial("#d7c2ff", 0.22);
    ripplePurple.userData.aura = false;
    for (let i = 0; i < 3; i += 1) {
      const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.003, 6, 28), (i % 2 ? ripplePurple : rippleBlue).clone());
      ripple.userData.ripple = { offset: i / 3 };
      shield.add(ripple);
    }
    sniper.add(shield);
    const aura = addCrystalAura(sniper, { length: 0.9, centerZ: -0.32, rings: 3, count: 5, scale: 0.55 });
    aura.position.set(0.02, 0.03, 0);
    sniper.position.set(-0.04, 0.02, 0.02);
    group.add(sniper);
    group.userData.mythicReload = {
      sniper,
      sniperRest: sniper.position.clone(),
      mag,
      magRest: mag.position.clone(),
      magRestRot: mag.rotation.clone(),
      bolt,
      boltRest: bolt.position.clone(),
      fx,
      sparks,
      ring,
      ring2,
      glow,
    };
  } else {
    addBarrel(group, 0.02, 0.58, dark, 0.02, 0.025, -0.22);
    addBox(group, 0.065, 0.08, 0.3, primary, 0.02, 0.0, 0.06);
    const mag = addBox(group, 0.045, 0.14, 0.07, accent, 0.02, -0.09, 0.04);
    attachReload(group, [mag], reloadHand, new THREE.Vector3(-0.1, 0.14, 0.04), new THREE.Vector3(0.04, -0.05, 0.07));
    addBox(group, 0.05, 0.045, 0.16, accent, 0.02, 0.045, 0.12);
    addBox(group, 0.012, 0.045, 0.012, steel, 0.02, 0.07, -0.46);
  }

  return group;
}

function makeLimb(w, h, d, material) {
  const geo = new THREE.BoxGeometry(w, h, d);
  geo.translate(0, -h / 2, 0);
  return new THREE.Mesh(geo, material);
}

function makePad(color, radius) {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 28),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.05;
  return mesh;
}

function labelSprite(text, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = color;
  ctx.font = "700 40px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 80, 34);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
  sprite.scale.set(1.6, 0.64, 1);
  return sprite;
}

function addCape(group) {
  const cape = new THREE.Group();
  cape.position.set(0, 1.55, -0.18);
  const gold = makeMaterial("#f4d56a", 0.55, 0.32);
  gold.emissive = new THREE.Color("#e7b23a");
  gold.emissiveIntensity = 0.35;
  const lining = makeMaterial("#7d4dff", 0.08, 0.42);
  lining.emissive = new THREE.Color("#5a22dd");
  lining.emissiveIntensity = 0.55;
  const outer = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.62, 0.028), gold);
  outer.position.set(0, -0.84, -0.04);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.48, 0.012), lining);
  inner.position.set(0, -0.82, -0.02);
  const hem = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.04), gold);
  hem.position.set(0, -1.62, -0.04);
  cape.add(outer, inner, hem);
  group.add(cape);
  return cape;
}

const SEAL_KITS = [
  { name: "Night", cloth: "#2c415c", pants: "#24364e", vest: "#1a2430", plate: "#4a5c72", boot: "#1a120e", glove: "#14181e", helmet: "#33485f", skin: "#e0b898", pad: "#1e2a38", accent: "#8aaa4a", mask: true, nvg: true, pack: true, pattern: "weave" },
  { name: "Blue", cloth: "#3d5670", pants: "#314558", vest: "#243646", plate: "#8ea4b8", boot: "#16191e", glove: "#1c242c", helmet: "#6a849c", skin: "#e8c4a4", pad: "#2a3c50", accent: "#c45a3a", visor: true, pack: true, pattern: "weave" },
  { name: "Desert", cloth: "#6e624c", pants: "#3a4654", vest: "#2c3238", plate: "#8a784e", boot: "#3a2c20", glove: "#2a261e", helmet: "#6a5e48", skin: "#c9956c", pad: "#3a3428", accent: "#d2a15a", mask: true, nvg: true, pack: true, pattern: "camo" },
];

const TERROR_KITS = [
  { name: "Phoenix", cloth: "#d2b48a", pants: "#4e5a34", vest: "#2e261c", plate: "#6a5434", boot: "#4a3020", glove: "#2a2018", skin: "#e4c0a0", pad: "#5c4630", accent: "#b33a32", scarf: "#b33a32", shades: true, pattern: "weave" },
  { name: "Guerrilla", cloth: "#4a5c3c", pants: "#5a4634", vest: "#3a3028", plate: "#5a4a34", boot: "#2a1c14", glove: "#2a241c", skin: "#c9956c", pad: "#3a3024", accent: "#d9c7a2", scarf: "#d9c7a2", mask: true, beanie: "#2a241c", pattern: "camo" },
  { name: "Leet", cloth: "#354233", pants: "#2a3d5c", vest: "#1c1e22", plate: "#3e4a38", boot: "#121416", glove: "#101214", skin: "#d7b294", pad: "#1a1c20", accent: "#c43c3c", mask: true, pattern: "weave" },
  { name: "Balkan", cloth: "#2f4638", pants: "#4a4e54", vest: "#242820", plate: "#5a5044", boot: "#1c1814", glove: "#161412", skin: "#e4bfa0", pad: "#2a2824", accent: "#d8d4cc", mask: true, beanie: "#1a1c1e", pattern: "weave" },
];

const CIVIL_KITS = [
  { name: "Shirt", cloth: "#efe8dc", pants: "#3a4a62", vest: "#efe8dc", plate: "#efe8dc", boot: "#2a2e34", glove: "#f0c8a6", skin: "#f0c8a6", pad: "#efe8dc", hair: "#3a2a1c" },
  { name: "Jacket", cloth: "#7f8c99", pants: "#2a2e34", vest: "#5c6a78", plate: "#8a96a2", boot: "#1c2026", glove: "#e4bfa0", skin: "#e4bfa0", pad: "#5c6a78", hair: "#1a140e" },
];

const SHOWMAN_KIT = {
  name: "Showman",
  cloth: "#f7f1e6",
  pants: "#1a1028",
  vest: "#2a1248",
  plate: "#f2c14b",
  boot: "#140c18",
  glove: "#f2c14b",
  skin: "#f3c9a6",
  pad: "#7d4dff",
  accent: "#f2c14b",
  hair: "#140c18",
  showy: true,
};

function uniformMaterial(hex, pattern) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 64, 64);
  if (pattern === "camo") {
    ["#1b2616", "#6d5b38", "#24321c", "#8a7a58"].forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.55;
      for (let n = 0; n < 4; n += 1) {
        ctx.beginPath();
        ctx.ellipse((index * 18 + n * 15) % 64, (n * 17 + index * 9) % 64, 14, 8, index * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  } else {
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = "#000000";
    for (let x = 6; x < 64; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 64);
      ctx.stroke();
    }
    ctx.strokeStyle = "#ffffff";
    ctx.globalAlpha = 0.08;
    for (let y = 4; y < 64; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(64, y);
      ctx.stroke();
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 3);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0.02 });
}

function pickOperatorKit(team, flashy, variant) {
  if (flashy && team === "ct") return SHOWMAN_KIT;
  const pool = team === "hostage" ? CIVIL_KITS : team === "ct" ? SEAL_KITS : TERROR_KITS;
  const index = Number.isInteger(variant) ? Math.abs(variant) % pool.length : Math.floor(Math.random() * pool.length);
  return pool[index];
}

function hangCapsule(radius, length, material) {
  const mid = Math.max(0.02, length - radius * 2);
  const total = mid + radius * 2;
  const geo = new THREE.CapsuleGeometry(radius, mid, 2, 7);
  geo.translate(0, -total / 2, 0);
  return new THREE.Mesh(geo, material);
}

function createFighter(team, weaponId, flashy, variant) {
  const group = new THREE.Group();
  const kit = pickOperatorKit(team, flashy, variant);
  const cloth = uniformMaterial(kit.cloth, kit.pattern);
  const pants = uniformMaterial(kit.pants, kit.pattern);
  const vest = makeMaterial(kit.vest, 0.08, 0.8);
  const plate = makeMaterial(kit.plate, 0.12, 0.55);
  const skinMat = makeMaterial(kit.skin, 0.02, 0.74);
  const bootMat = makeMaterial(kit.boot, 0.16, 0.62);
  const glove = makeMaterial(kit.glove, 0.08, 0.7);
  const pad = makeMaterial(kit.pad, 0.08, 0.72);
  const accent = makeMaterial(kit.accent || kit.plate, 0.2, 0.5);
  const dark = makeMaterial("#12141a", 0.4, 0.35);

  const legL = new THREE.Group();
  const legR = new THREE.Group();
  legL.position.set(-0.1, 0.92, 0);
  legR.position.set(0.1, 0.92, 0);
  const shinL = hangCapsule(0.055, 0.38, pants);
  const shinR = hangCapsule(0.055, 0.38, pants);
  shinL.position.y = -0.4;
  shinR.position.y = -0.4;
  const bootGeo = new THREE.CapsuleGeometry(0.062, 0.16, 2, 6);
  const bootL = new THREE.Mesh(bootGeo, bootMat);
  const bootR = new THREE.Mesh(bootGeo, bootMat);
  bootL.rotation.x = Math.PI / 2;
  bootR.rotation.x = Math.PI / 2;
  bootL.position.set(0, -0.44, 0.06);
  bootR.position.set(0, -0.44, 0.06);
  const kneeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), pad);
  const kneeR = kneeL.clone();
  kneeL.scale.set(1.1, 0.7, 0.55);
  kneeR.scale.set(1.1, 0.7, 0.55);
  kneeL.position.set(0, -0.02, 0.06);
  kneeR.position.set(0, -0.02, 0.06);
  shinL.add(bootL, kneeL);
  shinR.add(bootR, kneeR);
  legL.add(hangCapsule(0.07, 0.4, pants), shinL);
  legR.add(hangCapsule(0.07, 0.4, pants), shinR);
  group.add(legL, legR);

  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), pants);
  hips.scale.set(1.35, 0.7, 0.95);
  hips.position.set(0, 0.96, 0);
  group.add(hips);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.26, 3, 8), cloth);
  torso.scale.set(1.2, 1, 0.82);
  torso.position.set(0, 1.28, 0);
  group.add(torso);
  if (team !== "hostage") {
    const carrier = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), vest);
    carrier.scale.set(1.25, 0.95, 0.38);
    carrier.position.set(0, 1.3, 0.08);
    group.add(carrier);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), plate);
    chest.scale.set(1.45, 1.2, 0.18);
    chest.position.set(0, 1.36, 0.145);
    group.add(chest);
    [-0.055, 0.055].forEach((x) => {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.07, 0.035), vest);
      pouch.position.set(x, 1.16, 0.14);
      group.add(pouch);
    });
  }
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 12), dark);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.15, 1, 0.8);
  belt.position.set(0, 1.04, 0);
  group.add(belt);
  if (kit.pack) {
    const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.2, 2, 6), vest);
    pack.scale.set(1.45, 1, 0.7);
    pack.position.set(0, 1.3, -0.15);
    group.add(pack);
  }

  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.position.set(-0.26, 1.46, 0);
  armR.position.set(0.26, 1.46, 0.02);
  const foreL = hangCapsule(0.042, 0.24, cloth);
  const foreR = hangCapsule(0.042, 0.24, cloth);
  foreL.position.y = -0.26;
  foreR.position.y = -0.26;
  foreL.rotation.x = -0.4;
  foreR.rotation.x = -0.45;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), glove);
  const handR = handL.clone();
  handL.position.set(0, -0.5, 0.01);
  handR.position.set(0, -0.5, 0.02);
  const shoulderGeo = new THREE.SphereGeometry(0.065, 8, 6);
  const shoulderL = new THREE.Mesh(shoulderGeo, vest);
  const shoulderR = new THREE.Mesh(shoulderGeo, vest);
  shoulderL.scale.set(1.15, 0.72, 1);
  shoulderR.scale.set(1.15, 0.72, 1);
  shoulderL.position.set(-0.22, 1.48, 0);
  shoulderR.position.set(0.22, 1.48, 0);
  armL.rotation.z = 0.18;
  armR.rotation.z = -0.12;
  group.add(shoulderL, shoulderR);
  armL.add(hangCapsule(0.048, 0.26, cloth), foreL, handL);
  armR.add(hangCapsule(0.048, 0.26, cloth), foreR, handR);
  group.add(armL, armR);

  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.06, 2, 6), skinMat);
  neck.position.set(0, 1.56, 0.02);
  group.add(neck);
  const headMat = kit.mask ? dark : skinMat;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 12), headMat);
  head.scale.set(0.92, 1.06, 0.96);
  head.position.set(0, 1.7, 0.02);
  group.add(head);
  const eyeMat = makeMaterial(kit.mask ? "#d7dde6" : "#1a1410", 0.1, 0.4);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), eyeMat);
  const eyeR = eye.clone();
  eye.position.set(-0.045, 1.72, 0.13);
  eyeR.position.set(0.045, 1.72, 0.13);
  group.add(eye, eyeR);
  if (!kit.mask && !kit.hair) {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), skinMat);
    nose.position.set(0, 1.68, 0.145);
    group.add(nose);
  }

  let cape = null;
  if (kit.showy) {
    const hairMat = makeMaterial(kit.hair, 0.1, 0.6);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), hairMat);
    hair.scale.set(1.05, 0.48, 1);
    hair.position.set(0, 1.82, -0.01);
    group.add(hair);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 12), plate);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.58, 0.04);
    group.add(collar);
    cape = addCape(group);
  } else if (kit.helmet) {
    const helmetMat = makeMaterial(kit.helmet, 0.28, 0.48);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.152, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), helmetMat);
    shell.position.set(0, 1.75, 0);
    group.add(shell);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.12), dark);
    rail.position.set(0, 1.88, 0);
    group.add(rail);
    const muff = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), dark);
    const muffR = muff.clone();
    muff.position.set(-0.14, 1.7, 0.02);
    muffR.position.set(0.14, 1.7, 0.02);
    group.add(muff, muffR);
    if (kit.nvg) {
      const nvg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.045), dark);
      nvg.position.set(0, 1.7, 0.15);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), accent);
      const lensR = lens.clone();
      lens.position.set(-0.03, 0, 0.02);
      lensR.position.set(0.03, 0, 0.02);
      nvg.add(lens, lensR);
      group.add(nvg);
    } else if (kit.visor) {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.02), makeMaterial("#9ec8de", 0.7, 0.15));
      visor.position.set(0, 1.71, 0.145);
      group.add(visor);
    }
  } else if (kit.beanie) {
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), makeMaterial(kit.beanie, 0.05, 0.9));
    beanie.position.set(0, 1.76, 0);
    group.add(beanie);
  } else if (kit.hair) {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), makeMaterial(kit.hair, 0.05, 0.8));
    hair.scale.set(1.02, 0.45, 1);
    hair.position.set(0, 1.82, -0.01);
    group.add(hair);
  }
  if (kit.scarf) {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.03, 6, 12), makeMaterial(kit.scarf, 0.04, 0.9));
    scarf.rotation.x = Math.PI / 2.4;
    scarf.position.set(0, 1.54, 0.05);
    group.add(scarf);
  }
  if (kit.shades) {
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.02), dark);
    shades.position.set(0, 1.72, 0.14);
    group.add(shades);
  }

  const handsUp = team === "hostage";
  if (handsUp) {
    armL.rotation.z = 2.2;
    armR.rotation.z = -2.2;
    armL.rotation.x = -0.35;
    armR.rotation.x = -0.35;
  }

  let sprite = null;
  let hpCanvas = null;
  let hpTex = null;
  if (team !== "hostage") {
    hpCanvas = document.createElement("canvas");
    hpCanvas.width = 64;
    hpCanvas.height = 8;
    hpTex = new THREE.CanvasTexture(hpCanvas);
    sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: hpTex, transparent: true }));
    sprite.position.set(0, 2.12, 0);
    sprite.scale.set(0.72, 0.09, 1);
    group.add(sprite);
  }

  group.userData = {
    legL, legR, shinL, shinR, armL, armR, handsUp, hpCanvas, hpTex, sprite, head, cape,
    kit: kit.name,
    team,
    showy: Boolean(flashy),
    variant: Number.isInteger(variant) ? variant : 0,
    weaponId: weaponId || "none",
  };
  if (weaponId && weaponId !== "none" && team !== "hostage") setFighterWeapon(group, weaponId, Boolean(flashy));
  return group;
}

function addHeldGun(weaponId, crystal) {
  const gun = new THREE.Group();
  if (weaponId === "knife" && crystal) {
    const karambit = makeKarambit();
    karambit.rotation.x = Math.PI / 2;
    karambit.scale.setScalar(0.58);
    karambit.position.set(0, 0.02, 0.18);
    gun.add(karambit);
  } else if (weaponId === "knife") {
    const steel = makeMaterial("#c5ccd4", 0.55, 0.28);
    const handleMat = makeMaterial("#2a241c", 0.25, 0.72);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.02, 0.2), steel);
    blade.position.set(0, 0.02, 0.16);
    gun.add(blade);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.07), handleMat);
    handle.position.set(0, 0.01, 0.02);
    gun.add(handle);
  } else if (weaponId === "scythe") {
    const crystal = crystalMaterial();
    crystal.color.set("#d7f6ff");
    crystal.emissive.set("#7ecfff");
    const scythe = makeCrystalScythe(crystal);
    scythe.rotation.x = Math.PI / 2;
    scythe.scale.setScalar(0.52);
    scythe.position.set(0, 0.02, 0.34);
    gun.add(scythe);
  } else if (weaponId === "sniper" && crystal) {
    const ice = crystalMaterial();
    ice.color.set("#e7fbff");
    ice.emissive.set("#9a7dff");
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.7, 6), ice);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, 0.3);
    gun.add(barrel);
    [0.05, 0.2, 0.36].forEach((z) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 6, 14), ice);
      band.position.set(0, 0.03, z);
      gun.add(band);
    });
  } else {
    const colors = { pistol: "#2a3138", revolver: "#6a5434", smg: "#3a4654", rifle: "#1c2836", shotgun: "#4a4034", sniper: "#14181c" };
    const lengths = { pistol: 0.28, revolver: 0.34, smg: 0.42, rifle: 0.55, shotgun: 0.5, sniper: 0.72 };
    const mat = makeMaterial(colors[weaponId] || "#1c1e22", 0.4, 0.45);
    const length = lengths[weaponId] || 0.42;
    addBox(gun, weaponId === "shotgun" ? 0.07 : 0.046, 0.048, length, mat, 0, 0.03, length * 0.34);
    addBox(gun, 0.04, 0.08, 0.08, mat, 0, -0.04, 0.04);
  }
  gun.position.set(0.04, -0.4, 0.14);
  return gun;
}

function setFighterWeapon(mesh, weaponId, crystal) {
  const arm = mesh?.userData?.armR;
  if (!arm) return;
  if (mesh.userData.heldGun) arm.remove(mesh.userData.heldGun);
  const gun = addHeldGun(weaponId, crystal);
  arm.add(gun);
  mesh.userData.heldGun = gun;
  mesh.userData.weaponId = weaponId;
}

function poseFighter(mesh, phase, moving, tackling) {
  if (!mesh) return;
  const swing = Math.sin(phase) * (moving ? 0.7 : 0.05);
  const parts = mesh.userData;
  if (tackling) {
    parts.legL.rotation.x = -1.25;
    parts.legR.rotation.x = -0.95;
    if (parts.shinL) parts.shinL.rotation.x = 1.15;
    if (parts.shinR) parts.shinR.rotation.x = 0.9;
    if (parts.armL && !parts.handsUp) {
      parts.armL.rotation.x = -1.55;
      parts.armL.rotation.z = 1.05;
    }
    if (parts.armR && !parts.handsUp) {
      parts.armR.rotation.x = -1.4;
      parts.armR.rotation.z = -0.7;
    }
    if (parts.cape) parts.cape.rotation.x = 0.8;
    return;
  }
  parts.legL.rotation.x = swing;
  parts.legR.rotation.x = -swing;
  if (parts.shinL) parts.shinL.rotation.x = Math.max(0, -swing) * 0.5;
  if (parts.shinR) parts.shinR.rotation.x = Math.max(0, swing) * 0.5;
  if (parts.armL && !parts.handsUp) {
    parts.armL.rotation.x = -swing * 0.62;
    parts.armL.rotation.z = 0.18;
  }
  if (parts.armR && !parts.handsUp) {
    const armed = parts.weaponId && parts.weaponId !== "none";
    parts.armR.rotation.x = armed ? -1.15 + (moving ? Math.sin(phase) * 0.06 : 0) : swing * 0.5;
    parts.armR.rotation.z = armed ? -0.18 : -0.12;
  }
  if (parts.cape) {
    parts.cape.rotation.x = 0.05 + Math.sin(phase * 1.3) * (moving ? 0.16 : 0.04);
    parts.cape.rotation.z = Math.sin(phase * 0.6) * (moving ? 0.1 : 0.03);
  }
}

function paintHealth(bot) {
  const ctx = bot.mesh.userData.hpCanvas.getContext("2d");
  ctx.clearRect(0, 0, 64, 8);
  ctx.fillStyle = "#1b1e24";
  ctx.fillRect(0, 0, 64, 8);
  ctx.fillStyle = bot.health > 45 ? "#73e08a" : "#e24b4b";
  ctx.fillRect(0, 0, 64 * clamp(bot.health, 0, 100) / 100, 5);
  if (bot.armor > 0) {
    ctx.fillStyle = "#67a7ff";
    ctx.fillRect(0, 6, 64 * clamp(bot.armor, 0, HELMET_ARMOR) / HELMET_ARMOR, 2);
  }
  if (bot.vest) {
    ctx.fillStyle = "#e0b15a";
    ctx.fillRect(0, 5, 64, 1);
  }
  bot.mesh.userData.hpTex.needsUpdate = true;
}

export class Game {
  constructor(canvas, audio) {
    this.canvas = canvas;
    this.audio = audio;
    this.mode = "menu";
    this.keys = {};
    this.lmb = false;
    this.rmb = false;
    this.aimToggle = false;
    this.scopeBreak = false;
    this.inspect = 0;
    this.inspectDur = 2.6;
    this.slash = 0;
    this.quick = 0;
    this.quickShown = false;
    this.dash = 0;
    this.dashCd = 0;
    this.dashX = 0;
    this.dashY = 0;
    this.dashZ = 0;
    this.held = false;
    this.burstLeft = 0;
    this.burstGap = 0;
    this.burstDir = null;
    this.burstSniper = false;
    this.infiniteSniper = false;
    this.autoSniper = false;
    this.nades = [];
    this.flashTime = 0;
    this.chat = [];
    this.chatting = false;
    this.playerName = "you";
    this.scene = null;
    this.solids = [];
    this.ramps = [];
    this.ladders = [];
    this.bots = [];
    this.effects = [];
    this.feed = [];
    this.baseTextures = new Set();
    this.onQuit = null;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.02, 220);
    this.camera.rotation.order = "YXZ";
    this.resize();

    this.hud = document.getElementById("hud");
    this.overlay = document.getElementById("overlay");
    this.overlayTitle = document.getElementById("overlay-title");
    this.overlayText = document.getElementById("overlay-text");
    this.overlayPrimary = document.getElementById("overlay-primary");
    this.overlaySecondary = document.getElementById("overlay-secondary");
    this.killfeedEl = document.getElementById("killfeed");
    this.chatLog = document.getElementById("chat-log");
    this.chatForm = document.getElementById("chat-form");
    this.chatInput = document.getElementById("chat-input");
    this.crosshair = document.getElementById("crosshair");
    this.hitmarker = document.getElementById("hitmarker");
    this.hurtEl = document.getElementById("hurt");
    this.flashEl = document.getElementById("flash-bang");
    this.scopeEl = document.getElementById("scope");
    this.bannerEl = document.getElementById("banner");
    this.hotbarEl = document.getElementById("hotbar");
    this.radar = document.getElementById("radar");
    this.radarCtx = this.radar.getContext("2d");

    this.loop = (now) => this.frame(now);
    window.addEventListener("keydown", (event) => this.onKeyDown(event));
    window.addEventListener("keyup", (event) => {
      this.keys[event.code] = false;
    });
    window.addEventListener("mousedown", (event) => this.onMouseDown(event));
    window.addEventListener("mouseup", (event) => this.onMouseUp(event));
    window.addEventListener("mousemove", (event) => this.onMouseMove(event));
    window.addEventListener("wheel", (event) => this.onWheel(event), { passive: true });
    window.addEventListener("contextmenu", (event) => event.preventDefault());
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("blur", () => this.releaseInput());
    document.addEventListener("pointerlockchange", () => this.onPointerLock());
    canvas.addEventListener("click", () => {
      if (this.mode === "playing" && document.pointerLockElement !== canvas) {
        canvas.requestPointerLock();
      }
    });
    this.chatInput.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.code === "Enter") {
        event.preventDefault();
        this.closeChat(true);
      } else if (event.code === "Escape") {
        event.preventDefault();
        this.closeChat(false);
      }
    });
    this.chatInput.addEventListener("keyup", (event) => event.stopPropagation());
    this.chatForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.closeChat(true);
    });
    this.overlayPrimary.addEventListener("click", () => this.onPrimary());
    this.overlaySecondary.addEventListener("click", () => this.quit());
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  start(options) {
    cancelAnimationFrame(this.raf);
    this.clearScene();
    this.options = options;
    this.mode = "playing";
    this.build(options);
    this.hud.hidden = false;
    this.overlay.hidden = true;
    this.promptLoadout();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  stop() {
    this.mode = "menu";
    this.releaseInput();
    cancelAnimationFrame(this.raf);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    this.hud.hidden = true;
    this.overlay.hidden = true;
    this.clearScene();
  }

  quit() {
    this.stop();
    if (this.onQuit) this.onQuit();
  }

  onPrimary() {
    if (this.mode === "ended") {
      const options = this.options;
      this.start(options);
    }
  }

  onPointerLock() {
    const locked = document.pointerLockElement === this.canvas;
    if (locked && this.chatting) this.closeChat(false);
    if (!locked) this.releaseInput();
    this.last = performance.now();
  }

  finish(win) {
    if (this.mode === "ended") return;
    this.mode = "ended";
    if (this.chatting) this.closeChat(false);
    this.releaseInput();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    if (win) this.grantCoins(400);
    const coins = this.matchCoins || 0;
    this.overlayTitle.textContent = win ? "You win" : this.online ? "You lose" : "Bots win";
    this.overlayText.textContent = this.mission === "gunfight"
      ? `You got ${this.youScore} eliminations. The bots got ${this.botScore}. You earned ${coins} arena coins.`
      : `Rounds ${this.youScore} to ${this.botScore}. You earned ${coins} arena coins.`;
    this.overlayPrimary.textContent = "Play again";
    this.overlay.hidden = false;
  }

  releaseInput() {
    this.keys = {};
    this.lmb = false;
    this.rmb = false;
    this.aimToggle = false;
    this.scopeBreak = false;
    this.held = false;
    this.burstLeft = 0;
    this.burstDir = null;
  }

  build(options) {
    const map = mapById(options.mapId);
    const skin = skinById(options.skinId);
    this.map = map;
    this.skin = skin;
    this.crystal = Boolean(options.crystal);
    this.burstSniper = Boolean(options.burstSniper) && this.crystal;
    this.infiniteSniper = Boolean(options.infiniteSniper) && this.crystal;
    this.autoSniper = Boolean(options.autoSniper) && this.crystal;
    this.weaponSkins = options.weaponSkins || {};
    this.youScore = 0;
    this.botScore = 0;
    this.feed = [];
    this.effects = [];
    const loadout = options.loadout || { primary: "rifle", secondary: "pistol" };
    const pickedMelee = loadout.melee === "knife" || loadout.melee === "scythe" ? loadout.melee : "scythe";
    this.meleeId = this.crystal ? pickedMelee : "knife";
    this.primaryId = loadout.primary;
    this.secondaryId = loadout.secondary;
    this.quick = 0;
    this.quickShown = false;
    this.dash = 0;
    this.dashCd = 0;
    this.choosing = false;
    this.cash = START_CASH;
    this.buyHelmet = false;
    this.buyVest = false;
    this.nades = [];
    this.flashTime = 0;
    this.chat = [];
    this.chatting = false;
    this.playerName = String(options.name || "you").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16) || "you";
    if (this.chatForm) this.chatForm.hidden = true;
    this.weaponIndex = weapons.findIndex((weapon) => weapon.id === this.primaryId);
    this.shotCooldown = 0;
    this.reloadTimer = 0;
    this.banner = map.name;
    this.bannerTime = 2.2;
    this.bob = 0;
    this.stepTime = 0;
    this.hitTime = 0;
    this.ammo = {};
    this.fillAmmo();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(map.sky);
    this.scene.fog = new THREE.Fog(map.fog, map.fogNear, map.fogFar);
    this.textures = createTextures(THREE);
    this.baseTextures = new Set(Object.values(this.textures));

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2e24, map.ambient));
    const sun = new THREE.DirectionalLight(map.sunColor, map.sun);
    sun.position.set(14, 26, 8);
    this.scene.add(sun);

    const floorTex = this.textures[map.floor].clone();
    floorTex.repeat.set(map.width / 4, map.depth / 4);
    floorTex.needsUpdate = true;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(map.width, map.depth),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 1, metalness: 0 })
    );
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    this.solids = [];
    this.ramps = [];
    this.ladders = map.ladders || [];
    for (const wall of map.walls) {
      const tex = this.textures[wall.t].clone();
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(Math.max(1, wall.s[0] / 2.2), Math.max(1, wall.s[1] / 2.2));
      tex.needsUpdate = true;
      const material = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: wall.t === "metal" ? 0.55 : 0.92,
        metalness: wall.t === "metal" ? 0.28 : 0.04,
      });
      if (wall.ramp) {
        const [w, h, d] = wall.s;
        const run = wall.ramp.startsWith("z") ? d : w;
        const length = Math.hypot(h, run);
        const angle = Math.atan2(h, run);
        const geo = wall.ramp.startsWith("z")
          ? new THREE.BoxGeometry(w, 0.22, length)
          : new THREE.BoxGeometry(length, 0.22, d);
        const mesh = new THREE.Mesh(geo, material);
        mesh.position.set(wall.p[0], wall.p[1], wall.p[2]);
        if (wall.ramp === "z+") mesh.rotation.x = -angle;
        if (wall.ramp === "z-") mesh.rotation.x = angle;
        if (wall.ramp === "x+") mesh.rotation.z = angle;
        if (wall.ramp === "x-") mesh.rotation.z = -angle;
        this.scene.add(mesh);
        const box = aabbOf(wall);
        box.ramp = wall.ramp;
        this.ramps.push(box);
        continue;
      }
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(wall.s[0], wall.s[1], wall.s[2]), material);
      mesh.position.set(wall.p[0], wall.p[1], wall.p[2]);
      this.scene.add(mesh);
      this.solids.push(aabbOf(wall));
    }
    for (const ladder of this.ladders) this.addLadderMesh(ladder);

    for (const lamp of map.lamps) {
      const light = new THREE.PointLight(lamp[3], 1.6, 11, 2);
      light.position.set(lamp[0], lamp[1], lamp[2]);
      this.scene.add(light);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 10, 10),
        new THREE.MeshBasicMaterial({ color: lamp[3] })
      );
      bulb.position.copy(light.position);
      this.scene.add(bulb);
    }

    const guest = options.spawn === "guest";
    const spawn = guest ? map.botSpawns[0] : map.playerSpawns[0];
    this.player = {
      x: spawn[0],
      y: 0,
      z: spawn[1],
      yaw: 0,
      pitch: 0,
      vx: 0,
      vz: 0,
      vy: 0,
      height: STAND_H,
      onGround: true,
      alive: true,
      health: 100,
      armor: 0,
      vest: false,
      frags: 1,
      flashes: 1,
      grace: 1.8,
      recoil: 0,
      bloom: 0,
      kick: 0,
      hurt: 0,
      deathTimer: 0,
      sinceShot: 1,
      slide: 0,
      slideX: 0,
      slideZ: 0,
    };

    this.camera.fov = 72;
    this.camera.clear();
    this.viewRoot = new THREE.Group();
    this.viewRoot.position.set(0.16, -0.1, -0.48);
    this.viewRoot.scale.setScalar(1.2);
    this.viewModels = weapons.map((weapon) => {
      const model = createViewModel(weapon.id, this.paintFor(weapon.id), this.crystal);
      model.visible = weapon.id === this.primaryId;
      this.viewRoot.add(model);
      return model;
    });
    this.camera.add(this.viewRoot);
    this.flash = new THREE.PointLight("#ffd2a2", 0, 5, 2);
    this.flash.position.set(0.12, -0.08, -0.55);
    this.camera.add(this.flash);
    this.scene.add(this.camera);

    this.online = Boolean(options.online);
    this.ownerAim = Boolean(options.ownerAim);
    this.aimbot = this.ownerAim && Boolean(options.aimbot);
    this.netAcc = 0;
    const foeLabel = document.getElementById("foe-label");
    if (foeLabel) foeLabel.textContent = this.online ? "friend" : "bots";

    this.bots = [];
    if (this.online) {
      const spot = guest ? map.playerSpawns[0] : map.botSpawns[0];
      const remote = this.makeBot({ name: "Player", style: "rifle", weapon: "rifle", rank: "medium" }, spot[0], spot[1], 0);
      remote.remote = true;
      remote.netX = remote.x;
      remote.netY = 0;
      remote.netZ = remote.z;
      remote.netYaw = 0;
      remote.netH = STAND_H;
      remote.netAlive = true;
      this.bots.push(remote);
    } else {
      const count = clamp(Number(options.botCount) || 2, 1, 8);
      const rank = options.botRank === "easy" || options.botRank === "hard" ? options.botRank : "medium";
      botRoster(rank, count).forEach((loadout, i) => {
        const spot = map.botSpawns[i % map.botSpawns.length];
        const jitter = i >= map.botSpawns.length ? 1.4 : 0;
        const bot = this.makeBot(
          { ...loadout, name: count > 1 ? `${loadout.name} ${i + 1}` : loadout.name },
          spot[0] + jitter,
          spot[1],
          i
        );
        this.rollBotGear(bot);
        this.bots.push(bot);
      });
    }

    this.mission = options.mission === "bomb" || options.mission === "hostage" ? options.mission : "gunfight";
    this.purse = options.coins || 0;
    this.matchCoins = 0;
    this.thirdPerson = Boolean(options.thirdPerson);
    this.lookVariant = this.crystal ? 0 : Math.floor(Math.random() * SEAL_KITS.length);
    this.playerMesh = createFighter("ct", this.primaryId, this.crystal, this.lookVariant);
    if (this.playerMesh.userData.sprite) this.playerMesh.userData.sprite.visible = false;
    this.playerMesh.visible = false;
    this.scene.add(this.playerMesh);
    this.layout = this.missionLayout(map);
    this.siteIndex = 0;
    this.defuseHold = 0;
    this.roundLeft = 0;
    this.objectiveOn = false;
    this.bomb = null;
    this.bombLight = null;
    this.bombSite = "A";
    this.hostages = [];
    this.markers = [];
    if (this.mission !== "gunfight") this.startObjective();

    this.paintHotbar();
    this.syncHud();
  }

  missionLayout(map) {
    if (map.sites && map.hostages && map.rescue) {
      return { sites: map.sites, hostages: map.hostages, rescue: map.rescue };
    }
    const bots = map.botSpawns;
    return {
      sites: [
        { id: "A", x: bots[0][0], z: bots[0][1] },
        { id: "B", x: bots[1] ? bots[1][0] : 4, z: bots[1] ? bots[1][1] : -4 },
      ],
      hostages: [
        { x: bots[2] ? bots[2][0] : -6, z: bots[2] ? bots[2][1] : -6 },
        { x: bots[3] ? bots[3][0] : 6, z: bots[3] ? bots[3][1] : -8 },
      ],
      rescue: { x: map.playerSpawns[0][0], z: map.playerSpawns[0][1], r: 3 },
    };
  }

  paintSites() {
    for (const site of this.layout.sites) {
      const pad = makePad(site.id === "A" ? "#e2b657" : "#f0a05a", 1.35);
      pad.position.set(site.x, 0.05, site.z);
      const tag = labelSprite(site.id, "#f2c14b");
      tag.position.set(site.x, 2.35, site.z);
      this.scene.add(pad, tag);
      this.markers.push(pad, tag);
    }
    const rescue = this.layout.rescue;
    const zone = makePad("#3dff8a", rescue.r);
    zone.position.set(rescue.x, 0.05, rescue.z);
    const tag = labelSprite("RESCUE", "#7dffb3");
    tag.position.set(rescue.x, 2.45, rescue.z);
    this.scene.add(zone, tag);
    this.markers.push(zone, tag);
  }

  startObjective() {
    this.defuseHold = 0;
    this.objectiveOn = true;
    if (this.mission === "bomb") {
      if (!this.bomb) {
        this.bomb = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.64), makeMaterial("#16181c", 0.45, 0.4));
        body.position.y = 0.16;
        this.bombLight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: "#ff3030" }));
        this.bombLight.position.set(0.12, 0.32, 0.16);
        const wire = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), makeMaterial("#c62828", 0.2, 0.5));
        wire.position.set(-0.04, 0.3, 0.18);
        this.bomb.add(body, this.bombLight, wire);
        this.scene.add(this.bomb);
      }
      this.placeBomb();
      this.roundLeft = 45;
      this.banner = `Defuse the bomb at ${this.bombSite}`;
    } else {
      if (!this.hostages.length) {
        this.hostages = this.layout.hostages.map((spot, index) => {
          const mesh = createFighter("hostage", "none", false, index);
          mesh.position.set(spot.x, 0, spot.z);
          this.scene.add(mesh);
          return {
            x: spot.x,
            z: spot.z,
            homeX: spot.x,
            homeZ: spot.z,
            mesh,
            follow: false,
            saved: false,
            phase: index,
          };
        });
      }
      this.roundLeft = 75;
      this.banner = "Rescue both hostages";
    }
    this.bannerTime = 2.4;
  }

  placeBomb() {
    const site = this.layout.sites[this.siteIndex % this.layout.sites.length];
    this.bombSite = site.id;
    this.bomb.position.set(site.x, 0.12, site.z);
    this.bomb.visible = true;
  }

  restartObjective() {
    this.defuseHold = 0;
    this.objectiveOn = true;
    if (this.mission === "bomb") {
      this.siteIndex = (this.siteIndex + 1) % this.layout.sites.length;
      this.placeBomb();
      this.roundLeft = 45;
      this.banner = `Bomb planted at ${this.bombSite}`;
    } else {
      this.hostages.forEach((hostage) => {
        hostage.x = hostage.homeX;
        hostage.z = hostage.homeZ;
        hostage.follow = false;
        hostage.saved = false;
        hostage.mesh.visible = true;
        hostage.mesh.position.set(hostage.x, 0, hostage.z);
        hostage.mesh.rotation.x = 0;
      });
      this.roundLeft = 75;
      this.banner = "Hostages are waiting";
    }
    this.bannerTime = 1.8;
  }

  scoreGoal() {
    return this.mission === "gunfight" ? WIN_SCORE : 4;
  }

  grantCoins(amount) {
    if (!amount) return;
    this.matchCoins = (this.matchCoins || 0) + amount;
    this.purse = (this.purse || 0) + amount;
    if (this.onCoins) this.onCoins(amount, this.purse);
  }

  grantCash(amount) {
    this.cash = Math.max(0, (this.cash || 0) + amount);
  }

  gearPrice(kind) {
    return kind === "helmet" ? HELMET_PRICE : VEST_PRICE;
  }

  toggleGear(kind) {
    if (!this.player || (kind !== "helmet" && kind !== "vest")) return "no";
    const price = this.gearPrice(kind);
    const wearing = kind === "helmet" ? this.player.armor > 0 : this.player.vest;
    const pending = kind === "helmet" ? this.buyHelmet : this.buyVest;
    if (wearing) return "wearing";
    if (pending) {
      this.cash += price;
      if (kind === "helmet") this.buyHelmet = false;
      else this.buyVest = false;
      return "off";
    }
    if (this.cash < price) return "poor";
    this.cash -= price;
    if (kind === "helmet") this.buyHelmet = true;
    else this.buyVest = true;
    return "on";
  }

  awardRound(win, text) {
    if (!this.objectiveOn || this.mode !== "playing") return;
    this.objectiveOn = false;
    if (win) {
      this.youScore += 1;
      this.grantCoins(200);
      this.grantCash(ROUND_WIN_CASH);
      this.banner = `${text}  +$${ROUND_WIN_CASH}`;
      this.audio.kill();
    } else {
      this.botScore += 1;
      this.grantCash(ROUND_LOSS_CASH);
      this.banner = `${text}  +$${ROUND_LOSS_CASH}`;
    }
    this.bannerTime = 2.2;
    this.pushFeed(text);
    if (this.youScore >= this.scoreGoal()) this.finish(true);
    else if (this.botScore >= this.scoreGoal()) this.finish(false);
    else {
      this.restartObjective();
      this.promptLoadout();
    }
  }

  updateMission(dt) {
    if (this.mission === "gunfight" || !this.objectiveOn || this.mode !== "playing") return;
    if (this.mission === "bomb") this.tickBomb(dt);
    else this.tickHostages(dt);
    if (!this.objectiveOn) return;
    this.roundLeft -= dt;
    if (this.roundLeft <= 0) {
      this.awardRound(false, this.mission === "bomb" ? "The bomb exploded" : "Time ran out");
    }
  }

  tickBomb(dt) {
    const site = this.layout.sites[this.siteIndex % this.layout.sites.length];
    const dist = Math.hypot(this.player.x - site.x, this.player.z - site.z);
    const holding = this.player.alive && dist < 1.85 && this.keys.KeyE;
    if (holding) this.defuseHold += dt;
    else this.defuseHold = Math.max(0, this.defuseHold - dt * 1.5);
    if (this.bombLight) {
      const on = Math.sin(performance.now() / 110) > 0;
      this.bombLight.material.color.set(on ? "#ff3030" : "#4a1010");
    }
    if (this.defuseHold >= 3.5) this.awardRound(true, "Bomb defused");
  }

  tickHostages(dt) {
    const player = this.player;
    const rescue = this.layout.rescue;
    let saved = 0;
    this.hostages.forEach((hostage, index) => {
      if (hostage.saved) {
        saved += 1;
        hostage.mesh.position.set(rescue.x + (index - 0.5) * 0.8, 0, rescue.z);
        return;
      }
      let moving = false;
      if (hostage.follow && player.alive) {
        const dx = player.x - hostage.x;
        const dz = player.z - hostage.z;
        const dist = Math.hypot(dx, dz) || 1;
        hostage.mesh.rotation.y = Math.atan2(-dx, -dz) + Math.PI;
        if (dist > 1.2) {
          moving = true;
          hostage.x += (dx / dist) * 3.5 * dt;
          hostage.z += (dz / dist) * 3.5 * dt;
        }
        if (Math.hypot(hostage.x - rescue.x, hostage.z - rescue.z) < rescue.r) {
          hostage.saved = true;
          hostage.follow = false;
          this.banner = "Hostage rescued";
          this.bannerTime = 1.2;
        }
      }
      hostage.phase += dt * (moving ? 9 : 2);
      poseFighter(hostage.mesh, hostage.phase, moving);
      hostage.mesh.position.set(hostage.x, 0, hostage.z);
      if (hostage.saved) saved += 1;
    });
    if (saved >= this.hostages.length && this.hostages.length) this.awardRound(true, "Hostages rescued");
  }

  tryUse() {
    if (this.mission === "bomb" && this.objectiveOn && this.bomb) {
      const site = this.layout.sites[this.siteIndex % this.layout.sites.length];
      if (Math.hypot(this.player.x - site.x, this.player.z - site.z) < 1.85) return true;
    }
    if (this.mission === "hostage" && this.objectiveOn) {
      let nearest = null;
      let best = 1.7;
      for (const hostage of this.hostages) {
        if (hostage.saved || hostage.follow) continue;
        const dist = Math.hypot(this.player.x - hostage.x, this.player.z - hostage.z);
        if (dist < best) {
          best = dist;
          nearest = hostage;
        }
      }
      if (nearest) {
        nearest.follow = true;
        this.banner = "Hostage is following. Take them to rescue.";
        this.bannerTime = 1.6;
        return true;
      }
    }
    return false;
  }

  posePlayerBody(moving, dt) {
    const mesh = this.playerMesh;
    if (!mesh || !this.player) return;
    const show = this.thirdPerson && this.player.alive && !this.scoping;
    mesh.visible = show || (!this.player.alive && this.thirdPerson);
    if (!mesh.visible) return;
    const tackling = this.player.alive && this.player.slide > 0;
    mesh.position.set(this.player.x, this.player.y, this.player.z);
    mesh.rotation.y = this.player.yaw + Math.PI;
    if (!this.player.alive) {
      mesh.rotation.x += (1.2 - mesh.rotation.x) * 0.2;
      return;
    }
    mesh.rotation.x = tackling ? 1.15 : 0;
    const crouch = this.player.height < STAND_H - 0.2;
    mesh.scale.y = crouch && !tackling ? this.player.height / STAND_H : 1;
    this.playerPhase = (this.playerPhase || 0) + (dt || 0.016) * (moving && !tackling ? 9 : 2);
    poseFighter(mesh, this.playerPhase, moving && !tackling, tackling);
  }

  objectiveText() {
    if (this.mission === "bomb" && this.objectiveOn) {
      const left = Math.max(0, Math.ceil(this.roundLeft));
      if (this.defuseHold > 0.08) return `Defusing ${Math.min(99, Math.round((this.defuseHold / 3.5) * 100))}%`;
      return `Defuse ${this.bombSite}  ${left}s`;
    }
    if (this.mission === "hostage" && this.objectiveOn) {
      const saved = this.hostages.filter((hostage) => hostage.saved).length;
      const left = Math.max(0, Math.ceil(this.roundLeft));
      return `Rescue ${saved}/${this.hostages.length || 2}  ${left}s`;
    }
    return "First to 12";
  }

  rollBotGear(bot) {
    bot.armor = Math.random() < 0.5 ? HELMET_ARMOR : 0;
    bot.vest = Math.random() < 0.5;
    bot.blind = 0;
    paintHealth(bot);
  }

  makeBot(loadout, x, z, index) {
    const mesh = createFighter("t", loadout.weapon);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);
    const bot = {
      ...loadout,
      x,
      y: 0,
      z,
      yaw: 0,
      health: 100,
      armor: 0,
      vest: false,
      blind: 0,
      alive: true,
      cooldown: 0.4 + index * 0.15,
      reaction: 0,
      seeing: false,
      waypoint: index % this.map.waypoints.length,
      strafe: index % 2 === 0 ? 1 : -1,
      strafeTimer: 1,
      investigate: null,
      investigateTime: 0,
      respawn: 0,
      stuck: 0,
      phase: Math.random() * 6,
      moving: false,
      burst: 0,
      mesh,
    };
    paintHealth(bot);
    return bot;
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0);
    this.last = now;
    const locked = document.pointerLockElement === this.canvas;
    if (this.mode === "playing" && locked && this.scene) this.update(dt);
    if (this.overlay && this.mode !== "ended") this.overlay.hidden = true;
    if (this.scene) this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame(this.loop);
  }

  update(dt) {
    const player = this.player;
    player.grace = Math.max(0, player.grace - dt);
    player.sinceShot += dt;
    this.inspect = Math.max(0, this.inspect - dt);
    this.slash = Math.max(0, this.slash - dt);
    this.quick = Math.max(0, this.quick - dt);
    this.dash = Math.max(0, this.dash - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    player.hurt = Math.max(0, player.hurt - dt);
    this.flashTime = Math.max(0, this.flashTime - dt);
    if (this.chat) {
      this.chat.forEach((line) => {
        line.time -= dt;
      });
      this.chat = this.chat.filter((line) => line.time > 0);
    }
    player.recoil = Math.max(0, player.recoil - dt * (this.lmb ? 0.16 : 0.9));
    player.kick = Math.max(0, player.kick - dt * 4.8);
    player.bloom = Math.max(0, player.bloom - dt * (this.lmb ? 0.03 : 0.14));
    this.shotCooldown = Math.max(0, this.shotCooldown - dt);
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) this.finishReload();
    }

    if (this.choosing) {
      this.updateNades(dt);
      this.pushNetState(dt);
      this.syncHud();
      return;
    }

    if (!player.alive) {
      this.viewRoot.visible = false;
      this.scoping = false;
      this.posePlayerBody(false, dt);
      if (!this.choosing) {
        player.deathTimer -= dt;
        if (player.deathTimer <= 0) this.respawnPlayer();
      }
    } else {
      this.updatePlayer(dt);
      this.updateTrigger(dt);
    }

    this.updateMission(dt);
    for (const bot of this.bots) this.updateBot(bot, dt);
    this.updateNades(dt);
    this.pushNetState(dt);
    this.updateEffects(dt);
    this.updateBanner(dt);
    this.syncHud();
    this.drawRadar();
  }

  poseScythe(blade, mode) {
    const rest = blade.userData.rest;
    const rx = blade.userData.restX || 0;
    const ry = blade.userData.restY || 0;
    const rz = blade.userData.restRot || 0;
    if (mode === "inspect") {
      const t = 1 - this.inspect / this.inspectDur;
      if (t < 0.38) {
        const u = t / 0.38;
        blade.rotation.set(rx + u * Math.PI * 2, ry + u * Math.PI * 4, rz + u * Math.PI * 2);
        blade.position.set(rest.x - u * 0.08, rest.y + Math.sin(u * Math.PI) * 0.16, rest.z - u * 0.06);
      } else if (t < 0.74) {
        const u = (t - 0.38) / 0.36;
        const fly = Math.sin(u * Math.PI);
        blade.rotation.set(rx + u * Math.PI * 5, ry + Math.PI + u * Math.PI * 3, rz + u * Math.PI * 6);
        blade.position.set(rest.x - fly * 0.22, rest.y + fly * 0.42, rest.z - fly * 0.7);
      } else {
        const u = (t - 0.74) / 0.26;
        blade.rotation.set(rx, ry + (1 - u) * 0.8, rz);
        blade.position.set(
          rest.x - (1 - u) * 0.1,
          rest.y + (1 - u) * 0.12,
          rest.z - (1 - u) * 0.18
        );
      }
      return;
    }
    if (mode === "slash") {
      const sweep = Math.min(1, Math.max(0, 1 - this.slash / 0.46));
      const flat = Math.sin(sweep * Math.PI);
      blade.position.set(rest.x + 0.2 - sweep * 0.5, rest.y + flat * 0.02, rest.z - flat * 0.08);
      blade.rotation.set(rx, ry + (sweep - 0.5) * 0.8, rz - flat * 0.2);
      return;
    }
    blade.rotation.set(rx, ry, rz);
    blade.position.copy(rest);
  }

  updatePlayer(dt) {
    const player = this.player;
    const weapon = weapons[this.weaponIndex];
    player.slide = Math.max(0, player.slide - dt);
    const sliding = player.slide > 0 && player.onGround;
    const crouchHeld = Boolean(this.keys.ControlLeft || this.keys.ControlRight);
    const wantsCrouch = crouchHeld || sliding || (player.height < STAND_H - 0.08 && !this.canStand(player.x, player.y, player.z));
    const targetH = sliding ? SLIDE_H : wantsCrouch ? CROUCH_H : STAND_H;
    player.height += (targetH - player.height) * Math.min(1, dt * 12);

    let ix = 0;
    let iz = 0;
    if (this.keys.KeyW) iz -= 1;
    if (this.keys.KeyS) iz += 1;
    if (this.keys.KeyA) ix -= 1;
    if (this.keys.KeyD) ix += 1;
    const input = Math.hypot(ix, iz);
    if (input > 0) {
      ix /= input;
      iz /= input;
    }

    const walking = Boolean(this.keys.ShiftLeft || this.keys.ShiftRight);
    let speed = RUN;
    if (walking) speed = 2.45;
    if (weapon.id === "knife" || weapon.id === "scythe") speed *= 1.7;
    if (wantsCrouch && !sliding) speed *= 0.62;
    if (player.sinceShot < 0.16) speed *= weapon.moveMul;
    if (this.scopeBreak && !this.rmb) this.scopeBreak = false;
    const aiming = !this.scopeBreak && (this.aimToggle || this.rmb) && weapon.id !== "knife" && weapon.id !== "scythe" && this.reloadTimer <= 0;
    this.scoping = aiming;
    if (aiming) speed *= weapon.scope ? 0.45 : 0.72;
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    const rx = Math.cos(player.yaw);
    const rz = -Math.sin(player.yaw);
    const wishX = (fx * -iz + rx * ix) * speed;
    const wishZ = (fz * -iz + rz * ix) * speed;

    if (this.dash > 0) {
      player.vx = this.dashX * DASH_SPEED;
      player.vz = this.dashZ * DASH_SPEED;
      player.vy = this.dashY * DASH_SPEED;
    } else if (sliding) {
      const fade = 0.45 + player.slide;
      player.vx = player.slideX * SLIDE_SPEED * Math.min(1.15, fade);
      player.vz = player.slideZ * SLIDE_SPEED * Math.min(1.15, fade);
    } else if (player.onGround) {
      player.vx = wishX;
      player.vz = wishZ;
      if (this.keys.Space && !wantsCrouch) {
        player.vy = JUMP;
        player.onGround = false;
      }
    } else {
      player.vx += wishX * dt * 2.2;
      player.vz += wishZ * dt * 2.2;
      const horiz = Math.hypot(player.vx, player.vz);
      const cap = Math.max(RUN, speed) * 1.05;
      if (horiz > cap) {
        player.vx = (player.vx / horiz) * cap;
        player.vz = (player.vz / horiz) * cap;
      }
    }

    const onLadder = this.dash <= 0 ? this.touchLadder(player.x, player.z, player.y) : null;
    const climbKey = Boolean(this.keys.KeyW || this.keys.KeyS || this.keys.Space);
    const sidestep = Boolean(this.keys.KeyA || this.keys.KeyD);
    if (onLadder && !sidestep && (climbKey || player.y > onLadder.y0 + 0.2)) {
      player.vx = 0;
      player.vz = 0;
    }

    player.x += player.vx * dt;
    player.z += player.vz * dt;
    const step = this.stepFloor(player.x, player.z, player.y);
    if (step > player.y + 0.01) {
      player.y = step;
      player.vy = Math.max(0, player.vy);
      player.onGround = true;
    }
    const pushed = this.pushCircle(player.x, player.z, player.y, player.height, RADIUS);
    player.x = pushed.x;
    player.z = pushed.z;
    for (const bot of this.bots) {
      if (!bot.alive) continue;
      const dx = player.x - bot.x;
      const dz = player.z - bot.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.001 && dist < 0.78) {
        player.x += (dx / dist) * (0.78 - dist);
        player.z += (dz / dist) * (0.78 - dist);
      }
    }

    if (this.dash <= 0) player.vy -= GRAVITY * dt;
    let climbing = false;
    const ladder = this.dash <= 0 ? this.touchLadder(player.x, player.z, player.y) : null;
    if (ladder) {
      const up = (this.keys.KeyW || this.keys.Space ? 1 : 0) - (this.keys.KeyS ? 1 : 0);
      if (up !== 0 || player.y > ladder.y0 + 0.12) {
        climbing = true;
        player.vy = up * 4.8;
        player.y = clamp(player.y + up * 4.8 * dt, ladder.y0, ladder.y1);
        player.onGround = player.y <= ladder.y0 + 0.05;
        if (player.y >= ladder.y1 - 0.08 && up > 0) {
          player.x += ladder.nx * 1.8;
          player.z += ladder.nz * 1.8;
          player.y = ladder.y1;
          player.vy = 0;
          player.onGround = true;
          climbing = false;
        }
      }
    }
    if (!climbing) {
      const prevY = player.y;
      player.y += player.vy * dt;
      const vertical = this.resolveVertical(player.x, player.z, player.y, prevY, player.height, player.vy);
      player.y = vertical.y;
      player.vy = vertical.vy;
      player.onGround = vertical.onGround;
    }

    const lookPitch = player.pitch + player.recoil;
    if (this.aimbot) this.snapAim();
    const eyeY = player.y + player.height - EYE_DROP;
    const faceX = -Math.sin(player.yaw);
    const faceZ = -Math.cos(player.yaw);
    let camX = player.x;
    let camY = eyeY;
    let camZ = player.z;
    const showBody = this.thirdPerson && !this.scoping;
    if (showBody) {
      let dist = 3.45;
      for (let step = 0; step < 5; step += 1) {
        camX = player.x - faceX * dist;
        camZ = player.z - faceZ * dist;
        const pushed = this.pushCircle(camX, camZ, player.y + 0.4, 1.1, 0.22);
        if (Math.hypot(pushed.x - camX, pushed.z - camZ) < 0.06) break;
        dist *= 0.72;
      }
      camY = eyeY + 0.7;
    }
    this.camera.position.set(camX, camY, camZ);
    this.camera.rotation.y = player.yaw;
    this.camera.rotation.x = lookPitch;

    const moving = input > 0 && player.onGround;
    this.bob += dt * (moving ? 10 : 2);
    const sniperScope = this.scoping && weapon.scope;
    const sniperDrop = weapon.id === "sniper" ? 0.05 : 0;
    const tackle = sliding ? 1 : 0;
    this.viewRoot.position.set(
      (sniperScope ? 0.16 : this.scoping ? 0.05 : 0.16) + Math.sin(this.bob) * (moving ? 0.008 : 0),
      -0.1 - sniperDrop + (moving ? Math.abs(Math.cos(this.bob)) * 0.008 : 0) - player.kick * 0.02 - tackle * 0.18,
      (this.scoping && !sniperScope ? -0.32 : -0.48) - player.kick * 0.04
    );
    this.viewRoot.scale.setScalar(1.2);
    this.viewRoot.rotation.x = -player.kick - tackle * 0.72;
    this.viewRoot.rotation.y = 0;
    this.viewRoot.rotation.z = tackle * 0.48;
    if (weapon.id === "scythe" && this.slash > 0 && this.inspect <= 0) {
      const sweep = Math.min(1, 1 - this.slash / 0.46);
      this.viewRoot.rotation.y = (sweep - 0.5) * 0.22;
    }
    if (weapon.id === "sniper") {
      const myth = this.viewModels[this.weaponIndex]?.userData.mythicReload;
      if (this.inspect > 0 && myth) this.poseSniperShow(myth, 1 - this.inspect / this.inspectDur);
      else if (this.inspect > 0) {
        const t = 1 - this.inspect / this.inspectDur;
        const show = Math.sin(Math.min(1, t) * Math.PI);
        this.viewRoot.rotation.z += show * 0.55;
        this.viewRoot.rotation.y = show * 0.42;
        this.viewRoot.position.y += show * 0.1;
        this.viewRoot.position.x -= show * 0.08;
      } else if (myth && this.reloadTimer <= 0) {
        myth.sniper.rotation.set(0, 0, 0);
        myth.sniper.position.copy(myth.sniperRest);
      }
    }
    const blade = this.viewModels[this.weaponIndex].userData.blade;
    if (blade && weapon.id === "knife") {
      const rest = blade.userData.rest;
      const rx = blade.userData.restX || 0;
      const ry = blade.userData.restY || 0;
      const rz = blade.userData.restRot || 0;
      if (this.inspect > 0) {
        const t = 1 - this.inspect / this.inspectDur;
        const show = Math.sin(Math.min(1, t) * Math.PI);
        const smooth = t * t * (3 - 2 * t);
        if (blade.userData.karambit) {
          blade.rotation.set(rx + show * 0.4, ry + show * 0.35, rz + t * Math.PI * 8);
          blade.position.set(rest.x - show * 0.02, rest.y + show * 0.1, rest.z - show * 0.06);
        } else {
          blade.rotation.set(rx + smooth * Math.PI * 2, ry + show * 0.35, rz);
          blade.position.set(rest.x, rest.y + show * 0.05, rest.z + show * 0.04);
        }
      } else if (this.slash > 0) {
        const u = 1 - this.slash / 0.34;
        const swing = Math.sin(u * Math.PI);
        blade.rotation.set(rx, ry, rz + swing * (blade.userData.karambit ? 2.1 : 1.3));
        blade.position.set(rest.x, rest.y + swing * 0.03, rest.z - swing * 0.05);
      } else {
        blade.rotation.set(rx, ry, rz);
        blade.position.copy(rest);
      }
    }
    const scytheIndex = weapons.findIndex((item) => item.id === "scythe");
    const scytheBlade = this.viewModels[scytheIndex]?.userData.blade;
    if (scytheBlade?.userData.scythe && (weapon.id === "scythe" || this.quick > 0)) {
      const mode = this.quick > 0 || (this.inspect <= 0 && this.slash > 0) ? "slash" : this.inspect > 0 ? "inspect" : "rest";
      this.poseScythe(scytheBlade, mode);
    }
    if (this.quick > 0) {
      this.viewModels.forEach((model, index) => {
        model.visible = index === scytheIndex;
      });
      this.quickShown = true;
    } else if (this.quickShown) {
      this.viewModels.forEach((model, index) => {
        model.visible = index === this.weaponIndex;
      });
      this.quickShown = false;
    }
    const viewModel = this.viewModels[this.weaponIndex];
    if (this.reloadTimer > 0 && viewModel.userData.reload && weapon.reload > 0) {
      const progress = 1 - this.reloadTimer / weapon.reload;
      const clamped = Math.min(1, Math.max(0, progress));
      if (weapon.id === "sniper" && viewModel.userData.mythicReload) {
        const show = poseSniperReload(viewModel, clamped, performance.now() / 1000);
        this.viewRoot.rotation.z += show * 0.26;
        this.viewRoot.rotation.y = show * 0.16;
        this.viewRoot.rotation.x += -show * 0.1;
        this.viewRoot.position.y += show * 0.03;
      } else {
        const out = poseReload(viewModel, clamped);
        this.viewRoot.rotation.x += out * 0.12;
        this.viewRoot.rotation.z -= out * 0.18;
      }
    } else {
      resetReload(viewModel);
    }
    if (sliding) this.viewRoot.position.y -= 0.05;
    if (this.dash > 0) this.viewRoot.rotation.z += 0.22;
    this.viewRoot.visible = !sniperScope && player.alive && !showBody;
    this.posePlayerBody(moving, dt);
    const glowId = this.quick > 0 ? "scythe" : weapon.id;
    if (glowId === "sniper" || glowId === "knife" || glowId === "scythe") {
      const time = performance.now() / 1000;
      const reloading = glowId === "sniper" && this.reloadTimer > 0;
      const pulse = (this.inspect > 0 ? 2.2 : reloading ? 1.85 : 0.7) + Math.sin(time * (reloading ? 14 : 6)) * (reloading ? 0.55 : 0.3);
      const glowIndex = this.quick > 0 ? weapons.findIndex((item) => item.id === "scythe") : this.weaponIndex;
      const glowRoots = [this.viewModels[glowIndex]];
      if (glowId === "scythe" && this.playerMesh?.userData.heldGun) glowRoots.push(this.playerMesh.userData.heldGun);
      glowRoots.forEach((root) => root.traverse((obj) => {
        if (obj.userData.orbit) poseOrbitCrystal(obj, time * (reloading ? 2.1 : 1));
        if (obj.userData.shield) {
          if (obj.userData.fast) {
            obj.rotation.y = time * 3.2;
            obj.rotation.z = time * 2.1;
            obj.scale.setScalar(1 + Math.sin(time * 9) * 0.05);
          } else {
            obj.rotation.y = Math.sin(time * 0.9) * 0.28;
            obj.rotation.z = time * 0.55;
            const breathe = 1 + Math.sin(time * 2.1) * 0.05;
            obj.scale.setScalar(breathe);
          }
        }
        if (obj.userData.ripple) {
          const ripple = obj.userData.ripple;
          const travel = (time * (ripple.speed || 0.38) + ripple.offset) % 1;
          if (ripple.axis === "y") obj.position.y = ripple.from + travel * ripple.span;
          else if (ripple.axis === "x") obj.position.x = ripple.from + travel * ripple.span;
          else obj.position.z = -0.46 + travel * 0.92;
          obj.material.opacity = Math.sin(travel * Math.PI) * 0.28;
        }
        const material = obj.material;
        if (!material) return;
        if (material.userData.crystal) material.emissiveIntensity = pulse;
        if (material.userData.mag) material.emissiveIntensity = (reloading ? 2.4 : 1.7) + Math.sin(time * 10) * 0.35;
        if (material.userData.aura) material.opacity = (reloading ? 0.28 : 0.14) + Math.sin(time * (reloading ? 10 : 1.8)) * 0.06;
        if (material.userData.flow && material.map) {
          const speed = time * (reloading ? 6 : material.userData.flowSpeed || 2.6);
          if (material.userData.flow === "down") material.map.offset.y = -(speed % 1);
          else material.map.offset.x = speed % 1;
        }
      }));
    }

    const fov = sniperScope ? 28 : this.scoping ? 50 : 72;
    this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 14);
    this.camera.updateProjectionMatrix();

    if (moving) {
      this.stepTime -= dt;
      if (this.stepTime <= 0) {
        this.audio.step();
        this.stepTime = walking || wantsCrouch ? 0.62 : 0.42;
      }
    }
  }

  updateTrigger(dt) {
    this.tickBurst(dt);
    const weapon = weapons[this.weaponIndex];
    const lookShot = this.sniperOnTarget();
    const pressed = this.lmb || lookShot;
    const triggered = weapon.auto ? pressed : pressed && !this.held;
    if (!pressed) this.held = false;
    if (this.burstLeft > 0) return;
    if (this.quick > 0) return;
    if (!triggered || this.shotCooldown > 0 || this.reloadTimer > 0 || this.inspect > 0 || !this.player.alive) return;
    const ammo = this.ammo[weapon.id];
    if (weapon.magSize && ammo.mag <= 0) {
      this.startReload();
      return;
    }
    if (this.burstSniper && weapon.id === "sniper") {
      this.burstLeft = Math.min(3, ammo.mag);
      this.burstGap = 0;
      this.burstDir = null;
      this.held = true;
      this.tickBurst(0);
      return;
    }
    this.fire(weapon);
    this.held = true;
    this.shotCooldown = weapon.cooldown;
  }

  tickBurst(dt) {
    if (this.burstLeft <= 0) return;
    this.burstGap -= dt;
    if (this.burstGap > 0) return;
    const weapon = weapons[this.weaponIndex];
    const ammo = this.ammo[weapon.id];
    if (weapon.id !== "sniper" || !this.burstSniper || this.reloadTimer > 0 || this.inspect > 0 || !ammo || ammo.mag <= 0) {
      this.burstLeft = 0;
      this.burstDir = null;
      if (ammo && weapon.id === "sniper" && ammo.mag <= 0) this.startReload();
      return;
    }
    this.fire(weapon, this.burstDir);
    if (this.burstLeft <= 0) return;
    this.burstLeft -= 1;
    if (this.burstLeft > 0) this.burstGap = 0.08;
    else {
      this.burstDir = null;
      this.shotCooldown = 0.38;
    }
  }

  magCap(weapon) {
    if (weapon.id === "sniper" && this.burstSniper) return 9;
    return weapon.magSize;
  }

  fillAmmo() {
    for (const weapon of weapons) {
      this.ammo[weapon.id] = { mag: this.magCap(weapon), reserve: weapon.reserve };
    }
  }

  fire(weapon, forcedDir) {
    const player = this.player;
    const ammo = this.ammo[weapon.id];
    if (weapon.magSize) ammo.mag -= 1;
    player.sinceShot = 0;
    player.kick = Math.min(0.28, player.kick + (weapon.id === "shotgun" || weapon.id === "sniper" ? 0.12 : 0.055));
    const aimedRecoil = player.recoil;
    const aimedBloom = player.bloom;
    if (!forcedDir) {
      player.recoil = Math.min(0.28, player.recoil + weapon.recoil);
      player.bloom = Math.min(0.08, player.bloom + weapon.bloom);
    }
    this.confirmedHit = false;
    const melee = weapon.id === "knife" || weapon.id === "scythe";
    this.audio.shoot(melee ? "knife" : weapon.id);
    this.flash.intensity = melee ? 0 : 3.2;
    if (weapon.id === "scythe") this.slash = 0.46;
    else if (melee) this.slash = 0.34;
    if (weapon.scope && this.scoping && this.burstLeft <= 1) {
      this.aimToggle = false;
      this.scopeBreak = true;
      this.scoping = false;
    }

    let spread = weapon.baseSpread + aimedBloom;
    const moving = Math.hypot(player.vx, player.vz) > 1.4;
    if (moving) spread += weapon.moveSpread;
    if (!player.onGround) spread += 0.035;
    if (player.height < 1.4 && player.onGround) spread *= 0.62;
    if (this.scoping && weapon.scopeSpread != null) spread = weapon.scopeSpread;
    else if (this.scoping) spread *= 0.35;

    const origin = new THREE.Vector3(player.x, player.y + player.height - EYE_DROP, player.z);
    const pellets = forcedDir ? 1 : weapon.pellets || 1;
    const sliding = player.slide > 0;
    for (let i = 0; i < pellets; i += 1) {
      let dir = forcedDir ? forcedDir.clone() : this.spreadDir(player.yaw, player.pitch + aimedRecoil, spread);
      if (!forcedDir && sliding && weapon.id !== "knife" && weapon.id !== "scythe") dir = this.correctSlideShot(origin, dir);
      if (!forcedDir && this.burstLeft > 1) this.burstDir = dir.clone();
      this.shootRay(origin, dir, weapon, null, 1, true);
    }
    for (const bot of this.bots) {
      if (!bot.alive) continue;
      const dist = Math.hypot(bot.x - player.x, bot.z - player.z);
      if (dist < 36) {
        bot.investigate = { x: player.x, z: player.z };
        bot.investigateTime = 4.5;
      }
    }
    if (weapon.magSize && ammo.mag <= 0) this.startReload();
    if ((weapon.id === "knife" || weapon.id === "scythe") && !this.confirmedHit) this.stabNearby(player, weapon);
  }

  stabNearby(player, weapon) {
    let best = null;
    let bestDist = weapon.range;
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    for (const bot of this.bots) {
      if (!bot.alive) continue;
      const dx = bot.x - player.x;
      const dz = bot.z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist > bestDist || dist < 0.15) continue;
      const facing = (fx * dx + fz * dz) / dist;
      if (facing < -0.2) continue;
      best = bot;
      bestDist = dist;
    }
    if (best) this.damageBot(best, weapon.damage, false);
  }

  headPoint(actor) {
    const height = actor.height || STAND_H;
    return new THREE.Vector3(actor.x, actor.y + height - 0.12, actor.z);
  }

  correctSlideShot(origin, dir) {
    let best = null;
    let bestDist = 1e9;
    for (const bot of this.bots) {
      if (!bot.alive) continue;
      const head = this.headPoint(bot);
      const to = head.clone().sub(origin);
      const dist = to.length();
      if (dist < 0.3 || dist > 80) continue;
      to.multiplyScalar(1 / dist);
      if (dir.dot(to) < 0.2) continue;
      const wall = this.closestBlock(origin, to, dist);
      if (wall != null && wall < dist - 0.15) continue;
      if (dist < bestDist) {
        best = to;
        bestDist = dist;
      }
    }
    return best || dir;
  }

  spreadDir(yaw, pitch, spread) {
    const dir = lookDir(yaw, pitch);
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(dir, up);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    right.normalize();
    const camUp = new THREE.Vector3().crossVectors(right, dir).normalize();
    dir.addScaledVector(right, (Math.random() - 0.5) * spread);
    dir.addScaledVector(camUp, (Math.random() - 0.5) * spread);
    return dir.normalize();
  }

  shootRay(origin, dir, weapon, ignore, damageScale, fromPlayer) {
    const wall = this.closestBlock(origin, dir, weapon.range);
    let limit = wall ?? weapon.range;
    let hit = null;
    if (fromPlayer) {
      for (const bot of this.bots) {
        if (!bot.alive) continue;
        const actorHit = this.rayActor(origin, dir, bot, weapon.id === "knife" ? 1.05 : 0, fromPlayer && weapon.id === "sniper" && this.crystal ? 2 : 1);
        if (actorHit && actorHit.dist < limit) {
          limit = actorHit.dist;
          hit = { kind: "bot", bot, head: actorHit.head, dist: actorHit.dist };
        }
      }
    } else if (this.player.alive && this.player.grace <= 0) {
      const actorHit = this.rayActor(origin, dir, this.player);
      if (actorHit && actorHit.dist < limit) {
        hit = { kind: "player", head: actorHit.head, dist: actorHit.dist };
        limit = actorHit.dist;
      }
    }

    const end = origin.clone().addScaledVector(dir, Math.max(0.2, limit));
    const muzzle = origin.clone().addScaledVector(dir, 0.35);
    const crystalShot = weapon.id === "sniper" && fromPlayer && this.crystal;
    if (crystalShot) this.addSniperTrail(muzzle, end);
    else this.addTracer(muzzle, end, fromPlayer ? this.skin.accent : "#ff8a3d");
    this.addSpark(end, crystalShot ? "#e7d4ff" : fromPlayer && hit ? "#ffd0d0" : "#ffd8a8");

    if (!hit) return;
    let damage = weapon.damage * this.falloff(hit.dist, weapon) * damageScale;
    if (hit.head) damage *= weapon.headMul;
    if (fromPlayer && weapon.id === "sniper" && this.infiniteSniper) damage = 100000;
    if (hit.kind === "bot") this.damageBot(hit.bot, damage, hit.head);
    if (hit.kind === "player") this.damagePlayer(damage, ignore);
  }

  falloff(dist, weapon) {
    if (dist <= weapon.falloffStart) return 1;
    if (dist >= weapon.falloffEnd) return weapon.minMul;
    const t = (dist - weapon.falloffStart) / (weapon.falloffEnd - weapon.falloffStart);
    return 1 - t * (1 - weapon.minMul);
  }

  quickMelee() {
    if (!this.crystal || this.mode !== "playing" || !this.player?.alive || this.quick > 0 || this.shotCooldown > 0) return;
    const weapon = weapons.find((item) => item.id === "scythe");
    const player = this.player;
    this.aimToggle = false;
    this.scopeBreak = true;
    this.scoping = false;
    this.inspect = 0;
    this.burstLeft = 0;
    this.burstDir = null;
    this.quick = 0.46;
    this.slash = 0.46;
    this.shotCooldown = 0.48;
    this.confirmedHit = false;
    this.audio.shoot("knife");
    const origin = new THREE.Vector3(player.x, player.y + player.height - EYE_DROP, player.z);
    const dir = this.spreadDir(player.yaw, player.pitch, 0.02);
    this.shootRay(origin, dir, weapon, null, 1, true);
    if (!this.confirmedHit) this.stabNearby(player, weapon);
    this.banner = "Scythe";
    this.bannerTime = 0.45;
  }

  startDash() {
    if (this.dashCd > 0 || !this.player?.alive) return;
    const player = this.player;
    let ix = 0;
    let iz = 0;
    if (this.keys.KeyW) iz -= 1;
    if (this.keys.KeyS) iz += 1;
    if (this.keys.KeyA) ix -= 1;
    if (this.keys.KeyD) ix += 1;
    const input = Math.hypot(ix, iz);
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    const rx = Math.cos(player.yaw);
    const rz = -Math.sin(player.yaw);
    const flat = Math.max(0.12, Math.cos(player.pitch));
    if (input > 0) {
      ix /= input;
      iz /= input;
      this.dashX = (fx * -iz + rx * ix) * flat;
      this.dashZ = (fz * -iz + rz * ix) * flat;
    } else {
      this.dashX = fx * flat;
      this.dashZ = fz * flat;
    }
    let vy = -Math.sin(player.pitch);
    if (this.keys.Space) vy = Math.max(vy, 0.85);
    const len = Math.hypot(this.dashX, this.dashZ, vy) || 1;
    this.dashX /= len;
    this.dashY = vy / len;
    this.dashZ /= len;
    this.dash = 0.2;
    this.dashCd = 0.85;
    this.banner = this.dashY > 0.35 ? "Dash up" : "Dash";
    this.bannerTime = 0.35;
  }

  backstab() {
    if (this.shotCooldown > 0 || !this.player.alive) return;
    const player = this.player;
    this.inspect = 0;
    this.slash = weapons[this.weaponIndex].id === "scythe" ? 0.46 : 0.34;
    this.shotCooldown = 0.55;
    const reach = weapons[this.weaponIndex].id === "scythe" ? 7.4 : 6.4;
    let best = null;
    let bestDist = reach;
    for (const bot of this.bots) {
      if (!bot.alive) continue;
      const dist = Math.hypot(player.x - bot.x, player.z - bot.z);
      if (dist < bestDist) {
        best = bot;
        bestDist = dist;
      }
    }
    if (!best) {
      this.banner = "Get closer";
      this.bannerTime = 0.5;
      return;
    }
    this.damageBot(best, 500, false);
    this.banner = weapons[this.weaponIndex].id === "scythe" ? "Slash" : "Stab";
    this.bannerTime = 0.7;
  }

  soak(actor, damage) {
    let left = damage;
    if (actor.vest) left *= 0.5;
    if (actor.armor > 0) {
      const blocked = Math.min(actor.armor, left);
      actor.armor -= blocked;
      left -= blocked;
    }
    return Math.max(0, left);
  }

  damageBot(bot, damage, head) {
    if (bot.remote) {
      if (this.netSend) this.netSend({ t: "hurt", damage, head });
      if (!this.confirmedHit) {
        this.confirmedHit = true;
        this.audio.hit(head);
        this.flashHitmarker(head);
      }
      return;
    }
    damage = this.soak(bot, damage);
    bot.health -= damage;
    paintHealth(bot);
    if (!this.confirmedHit) {
      this.confirmedHit = true;
      this.audio.hit(head);
      this.flashHitmarker(head);
    }
    bot.investigate = { x: this.player.x, z: this.player.z };
    bot.investigateTime = 5;
    if (bot.health <= 0) {
      bot.alive = false;
      bot.health = 0;
      bot.respawn = 3;
      bot.mesh.userData.sprite.visible = false;
      if (this.mission === "gunfight") {
        this.youScore += 1;
        this.grantCoins(25);
      }
      this.grantCash(KILL_CASH);
      this.audio.kill();
      this.pushFeed(`You eliminated ${bot.name}${head ? " (headshot)" : ""}  +$${KILL_CASH}`);
      if (this.mission === "gunfight" && this.youScore >= this.scoreGoal()) this.finish(true);
    } else if (head) {
      this.banner = "Headshot";
      this.bannerTime = 0.45;
    }
  }

  damagePlayer(damage, bot) {
    const player = this.player;
    if (!player.alive || this.choosing) return;
    damage = this.soak(player, damage);
    player.health -= damage;
    player.hurt = 0.55;
    this.audio.hurt();
    if (player.health <= 0) {
      player.health = 0;
      player.armor = 0;
      player.vest = false;
      player.alive = false;
      player.deathTimer = 2.1;
      player.vx = 0;
      player.vz = 0;
      if (this.mission === "gunfight") this.botScore += 1;
      this.banner = `${bot?.name ?? "A bot"} eliminated you`;
      this.bannerTime = 2;
      this.pushFeed(`${bot?.name ?? "Bot"} eliminated you`);
      if (this.online && this.netSend) this.netSend({ t: "down" });
      if (this.mission === "gunfight" && this.botScore >= this.scoreGoal()) this.finish(false);
      else this.promptLoadout();
    }
  }

  loadoutWeapons() {
    return [this.primaryId, this.secondaryId, this.meleeId].map((id) => weapons.find((weapon) => weapon.id === id));
  }

  paintHotbar() {
    this.hotbarEl.innerHTML = this.loadoutWeapons()
      .map((weapon, index) => `<span><b>${index + 1}</b>${this.weaponLabel(weapon)}</span>`)
      .join("");
  }

  applyLoadout(primaryId, secondaryId, meleeId) {
    this.primaryId = primaryId;
    this.secondaryId = secondaryId;
    if (meleeId === "knife" || meleeId === "scythe") this.meleeId = this.crystal ? meleeId : "knife";
    if (this.options) this.options.loadout = { primary: primaryId, secondary: secondaryId, melee: this.meleeId };
    this.paintHotbar();
  }

  promptLoadout() {
    this.choosing = true;
    if (this.chatting) this.closeChat(false);
    this.releaseInput();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    if (this.onLoadout) this.onLoadout();
  }

  respawnPlayer() {
    const spot = this.farthest(this.map.playerSpawns, this.averageBotPoint());
    const player = this.player;
    player.x = spot[0];
    player.y = 0;
    player.z = spot[1];
    player.vy = 0;
    player.health = 100;
    if (!player.alive) {
      player.armor = 0;
      player.vest = false;
    }
    if (this.buyHelmet) {
      player.armor = HELMET_ARMOR;
      this.buyHelmet = false;
    }
    if (this.buyVest) {
      player.vest = true;
      this.buyVest = false;
    }
    player.frags = 1;
    player.flashes = 1;
    player.alive = true;
    player.grace = 1.3;
    player.recoil = 0;
    player.bloom = 0;
    player.slide = 0;
    this.fillAmmo();
    this.burstLeft = 0;
    this.burstDir = null;
    this.reloadTimer = 0;
    this.choosing = false;
    this.viewModels.forEach((model) => resetReload(model));
    const index = weapons.findIndex((weapon) => weapon.id === this.primaryId);
    this.weaponIndex = index;
    this.viewModels.forEach((model, modelIndex) => {
      model.visible = modelIndex === index;
    });
    this.scoping = false;
    this.viewRoot.visible = true;
    this.camera.position.set(player.x, player.height - EYE_DROP, player.z);
    this.camera.rotation.y = player.yaw;
    this.camera.rotation.x = player.pitch;
    this.banner = "Back in";
    this.bannerTime = 0.8;
  }

  averageBotPoint() {
    let x = 0;
    let z = 0;
    let n = 0;
    for (const bot of this.bots) {
      if (!bot.alive) continue;
      x += bot.x;
      z += bot.z;
      n += 1;
    }
    if (!n) return { x: 0, z: 0 };
    return { x: x / n, z: z / n };
  }

  farthest(spawns, point) {
    let best = spawns[0];
    let bestD = -1;
    for (const spawn of spawns) {
      const d = (spawn[0] - point.x) ** 2 + (spawn[1] - point.z) ** 2;
      if (d > bestD) {
        bestD = d;
        best = spawn;
      }
    }
    return best;
  }

  updateBot(bot, dt) {
    if (bot.remote) {
      const k = Math.min(1, dt * 14);
      bot.x += ((bot.netX ?? bot.x) - bot.x) * k;
      bot.y += ((bot.netY ?? bot.y) - bot.y) * k;
      bot.z += ((bot.netZ ?? bot.z) - bot.z) * k;
      bot.yaw = bot.netYaw ?? bot.yaw;
      bot.height = bot.netH ?? bot.height;
      bot.alive = bot.netAlive ?? bot.alive;
      const tackling = Boolean(bot.netSlide) && bot.alive;
      bot.mesh.position.set(bot.x, bot.y, bot.z);
      bot.mesh.rotation.y = bot.yaw + Math.PI;
      bot.mesh.rotation.x = bot.alive ? (tackling ? 1.15 : 0) : 1.2;
      bot.phase += dt * (tackling ? 4 : 6);
      poseFighter(bot.mesh, bot.phase, false, tackling);
      if (bot.mesh.userData.sprite) bot.mesh.userData.sprite.visible = bot.alive;
      return;
    }
    if (bot.mesh) {
      const time = performance.now() / 1000;
      bot.mesh.traverse((obj) => {
        if (obj.userData.orbit) poseOrbitCrystal(obj, time);
      });
    }
    bot.cooldown = Math.max(0, bot.cooldown - dt);
    bot.strafeTimer -= dt;
    if (bot.strafeTimer <= 0) {
      bot.strafe *= -1;
      bot.strafeTimer = 0.7 + Math.random() * 1.1;
    }

    if (!bot.alive) {
      bot.mesh.rotation.x += (1.35 - bot.mesh.rotation.x) * Math.min(1, dt * 4);
      bot.respawn -= dt;
      if (bot.respawn <= 0) {
        const spot = this.farthest(this.map.botSpawns, { x: this.player.x, z: this.player.z });
        bot.x = spot[0];
        bot.z = spot[1];
        bot.health = 100;
        bot.alive = true;
        if (!bot.remote) this.rollBotGear(bot);
        bot.mesh.rotation.x = 0;
        bot.mesh.position.set(bot.x, 0, bot.z);
        bot.mesh.userData.sprite.visible = true;
        bot.reaction = 0.4;
        paintHealth(bot);
      }
      return;
    }

    const player = this.player;
    const dx = player.x - bot.x;
    const dz = player.z - bot.z;
    const dist = Math.hypot(dx, dz);
    bot.blind = Math.max(0, (bot.blind || 0) - dt);
    bot.seeing = player.alive && bot.blind <= 0 && this.botCanSee(bot, dist);
    if (bot.seeing) {
      bot.investigate = { x: player.x, z: player.z };
      bot.investigateTime = 3.5;
      bot.reaction = Math.max(0, bot.reaction - dt);
    } else {
      bot.reaction = bot.rank === "hard" ? 0.08 : bot.rank === "easy" ? 0.55 : 0.36;
      bot.investigateTime = Math.max(0, bot.investigateTime - dt);
    }

    let aimX = bot.x;
    let aimZ = bot.z - 1;
    let speed = bot.rank === "easy" ? 2.3 : 3.15;
    let tx = bot.x;
    let tz = bot.z;
    const weapon = weapons.find((item) => item.id === bot.weapon);

    if (bot.seeing) {
      aimX = player.x;
      aimZ = player.z;
      if (bot.style === "hold" && dist > 9) {
        speed = 1.5;
        const rx = Math.cos(bot.yaw);
        const rz = -Math.sin(bot.yaw);
        tx = bot.x + rx * bot.strafe * 4;
        tz = bot.z + rz * bot.strafe * 4;
      } else if (dist > (bot.style === "close" ? 5 : 11)) {
        speed = bot.style === "close" ? 4.3 : 3.5;
        tx = player.x;
        tz = player.z;
      } else {
        speed = 2.4;
        const rx = Math.cos(bot.yaw);
        const rz = -Math.sin(bot.yaw);
        tx = bot.x + rx * bot.strafe * 3;
        tz = bot.z + rz * bot.strafe * 3;
      }
    } else if (bot.investigateTime > 0 && bot.investigate) {
      aimX = bot.investigate.x;
      aimZ = bot.investigate.z;
      tx = bot.investigate.x;
      tz = bot.investigate.z;
      speed = 3.4;
      if (Math.hypot(bot.x - tx, bot.z - tz) < 1.2) bot.investigateTime = 0;
    } else {
      const point = this.map.waypoints[bot.waypoint];
      aimX = point[0];
      aimZ = point[1];
      tx = point[0];
      tz = point[1];
      if (Math.hypot(bot.x - tx, bot.z - tz) < 0.9) {
        bot.waypoint = (bot.waypoint + 1) % this.map.waypoints.length;
      }
    }

    const wantYaw = Math.atan2(-(aimX - bot.x), -(aimZ - bot.z));
    const turn = bot.rank === "hard" ? 8.5 : bot.rank === "easy" ? 2.6 : 4.2;
    bot.yaw += clamp(angleDiff(bot.yaw, wantYaw), -dt * turn, dt * turn);

    const mx = tx - bot.x;
    const mz = tz - bot.z;
    const md = Math.hypot(mx, mz);
    bot.moving = md > 0.4;
    if (bot.moving) {
      const stepX = (mx / md) * speed * dt;
      const stepZ = (mz / md) * speed * dt;
      const nextX = bot.x + stepX;
      const nextZ = bot.z + stepZ;
      const blockedByPlayer = player.alive && Math.hypot(nextX - player.x, nextZ - player.z) < 0.85;
      if (!blockedByPlayer) {
        bot.x = nextX;
        bot.z = nextZ;
        const pushed = this.pushCircle(bot.x, bot.z, 0, STAND_H, RADIUS);
        if (Math.hypot(pushed.x - bot.x, pushed.z - bot.z) > 0.02) bot.stuck += dt;
        else bot.stuck = 0;
        bot.x = pushed.x;
        bot.z = pushed.z;
      }
    } else bot.stuck = 0;

    if (bot.stuck > 1.1) {
      bot.waypoint = (bot.waypoint + 1) % this.map.waypoints.length;
      bot.stuck = 0;
      bot.investigateTime = 0;
    }

    for (const other of this.bots) {
      if (other === bot || !other.alive) continue;
      const ox = bot.x - other.x;
      const oz = bot.z - other.z;
      const od = Math.hypot(ox, oz);
      if (od > 0.01 && od < 0.8) {
        bot.x += (ox / od) * (0.8 - od) * 0.5;
        bot.z += (oz / od) * (0.8 - od) * 0.5;
      }
    }

    const hard = bot.rank === "hard";
    if (bot.seeing && bot.reaction <= 0 && bot.cooldown <= 0 && player.alive && player.grace <= 0 && dist < weapon.range) {
      const easy = bot.rank === "easy";
      const aimY = hard ? player.height - 0.12 : player.height * 0.55;
      const dy = player.y + aimY - 1.5;
      const pitch = Math.atan2(dy, Math.max(0.2, dist));
      const aimError = Math.abs(angleDiff(bot.yaw, wantYaw));
      if (aimError < (hard ? 0.14 : easy ? 0.38 : 0.24)) {
        let spread = hard ? 0.004 : easy ? 0.045 + dist * 0.002 : 0.02 + dist * 0.0011;
        if (Math.hypot(player.vx, player.vz) > 3) spread += hard ? 0.004 : easy ? 0.03 : 0.016;
        const origin = new THREE.Vector3(bot.x, 1.5, bot.z);
        const pellets = weapon.id === "shotgun" ? 6 : 1;
        for (let p = 0; p < pellets; p += 1) {
          const dir = this.spreadDir(bot.yaw, pitch, spread);
          this.shootRay(origin, dir, weapon, bot, hard ? 0.55 : easy ? 0.32 : 0.4, false);
        }
        this.audio.shoot(weapon.id);
        bot.cooldown = weapon.cooldown * (hard ? 1.05 : easy ? 1.7 : bot.style === "rifle" ? 1.15 : 1.45);
        bot.burst += 1;
        if (bot.style === "rifle" && bot.burst >= 4) {
          bot.cooldown = 0.75;
          bot.burst = 0;
        }
        if (weapon.id !== "rifle") bot.burst = 0;
      }
    }

    bot.mesh.position.set(bot.x, 0, bot.z);
    bot.mesh.rotation.y = bot.yaw + Math.PI;
    bot.mesh.rotation.x = 0;
    bot.phase += dt * (bot.moving ? 9 : 2);
    poseFighter(bot.mesh, bot.phase, bot.moving);
  }

  botCanSee(bot, dist) {
    if (dist > (bot.rank === "hard" ? 64 : bot.rank === "easy" ? 22 : 32)) return false;
    const eye = new THREE.Vector3(bot.x, 1.5, bot.z);
    const target = new THREE.Vector3(this.player.x, this.player.y + this.player.height * 0.65, this.player.z);
    const to = target.sub(eye);
    const length = to.length();
    if (length < 0.1) return true;
    to.multiplyScalar(1 / length);
    const facing = new THREE.Vector3(-Math.sin(bot.yaw), 0, -Math.cos(bot.yaw));
    if (dist > 3.5 && facing.dot(to) < 0.2) return false;
    const wall = this.closestBlock(eye, to, length);
    return wall == null || wall > length - 0.25;
  }

  rayActor(origin, dir, actor, extra = 0, scale = 1) {
    const feet = actor.y;
    const height = actor.height || STAND_H;
    const headPos = this.headPoint(actor);
    const head = raySphere(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, headPos.x, headPos.y, headPos.z, (0.16 + extra * 0.4) * scale);
    const body = rayCapsule(
      origin.x, origin.y, origin.z, dir.x, dir.y, dir.z,
      actor.x, actor.z, feet + 0.2, feet + height - 0.5, (0.28 + extra) * scale
    );
    if (head == null && body == null) return null;
    if (head != null && (body == null || head <= body)) return { dist: head, head: true };
    return { dist: body, head: false };
  }

  closestBlock(origin, dir, maxDist) {
    let best = null;
    for (const box of this.solids) {
      const dist = rayBox(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, box, maxDist);
      if (dist != null && (best == null || dist < best)) best = dist;
    }
    for (const box of this.ramps) {
      const dist = this.rayRamp(origin, dir, box, maxDist);
      if (dist != null && (best == null || dist < best)) best = dist;
    }
    if (dir.y < -0.0001) {
      const ground = -origin.y / dir.y;
      if (ground > 0.05 && ground < maxDist && (best == null || ground < best)) best = ground;
    }
    return best;
  }

  pushCircle(x, z, feet, height, radius) {
    for (let pass = 0; pass < 3; pass += 1) {
      for (const box of this.solids) {
        const head = feet + height;
        if (head <= box.miny + 0.05 || feet >= box.maxy - 0.05) continue;
        if (box.maxy > feet + 0.03 && box.maxy <= feet + 0.56) continue;
        const cx = clamp(x, box.minx, box.maxx);
        const cz = clamp(z, box.minz, box.maxz);
        let dx = x - cx;
        let dz = z - cz;
        const distSq = dx * dx + dz * dz;
        if (distSq >= radius * radius) continue;
        const dist = Math.sqrt(distSq);
        if (dist < 1e-5) {
          const left = x - box.minx;
          const right = box.maxx - x;
          const back = z - box.minz;
          const front = box.maxz - z;
          const min = Math.min(left, right, back, front);
          if (min === left) x = box.minx - radius;
          else if (min === right) x = box.maxx + radius;
          else if (min === back) z = box.minz - radius;
          else z = box.maxz + radius;
        } else {
          const push = radius - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        }
      }
    }
    return { x, z };
  }

  stepFloor(x, z, feet) {
    let floor = feet;
    for (const box of this.solids) {
      if (!overlapXZ(x, z, RADIUS * 0.62, box)) continue;
      const top = box.maxy;
      if (top > feet + 0.03 && top <= feet + 0.56) floor = Math.max(floor, top);
    }
    return floor;
  }

  resolveVertical(x, z, y, prevY, height, vy) {
    let onGround = false;
    let floor = 0;
    for (const box of this.solids) {
      if (!overlapXZ(x, z, RADIUS, box)) continue;
      if (vy <= 0 && prevY >= box.maxy - 0.03 && y <= box.maxy && y > box.maxy - 1.4) {
        floor = Math.max(floor, box.maxy);
      }
    }
    if (y <= floor) {
      y = floor;
      vy = 0;
      onGround = true;
    }
    const ramp = this.rampSupport(x, z, Math.max(y, prevY));
    if (ramp != null && vy <= 0.2 && y - ramp < 1.2 && ramp <= y + 0.95) {
      y = ramp;
      vy = 0;
      onGround = true;
      floor = Math.max(floor, ramp);
    }
    const head = y + height;
    const prevHead = prevY + height;
    for (const box of this.solids) {
      if (!overlapXZ(x, z, RADIUS * 0.92, box)) continue;
      if (vy > 0 && prevHead <= box.miny + 0.03 && head >= box.miny) {
        y = box.miny - height - 0.001;
        vy = 0;
      }
    }
    return { y, vy, onGround };
  }

  rampTop(box, x, z) {
    const spanZ = box.maxz - box.minz || 1;
    const spanX = box.maxx - box.minx || 1;
    let t = 0;
    if (box.ramp === "z+") t = (z - box.minz) / spanZ;
    else if (box.ramp === "z-") t = (box.maxz - z) / spanZ;
    else if (box.ramp === "x+") t = (x - box.minx) / spanX;
    else t = (box.maxx - x) / spanX;
    return box.miny + clamp(t, 0, 1) * (box.maxy - box.miny);
  }

  rampSupport(x, z, feet) {
    let support = null;
    for (const box of this.ramps) {
      if (!overlapXZ(x, z, RADIUS * 0.8, box)) continue;
      const top = this.rampTop(box, x, z);
      if (top > feet + 0.95 || top < feet - 1.25) continue;
      if (support == null || top > support) support = top;
    }
    return support;
  }

  rayRamp(origin, dir, box, maxDist) {
    const dist = rayBox(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, box, maxDist);
    if (dist == null) return null;
    const x = origin.x + dir.x * dist;
    const y = origin.y + dir.y * dist;
    const z = origin.z + dir.z * dist;
    if (y > this.rampTop(box, x, z) + 0.3) return null;
    return dist;
  }

  touchLadder(x, z, y) {
    for (const ladder of this.ladders) {
      const dx = x - ladder.x;
      const dz = z - ladder.z;
      if (dx * dx + dz * dz > 0.46 * 0.46) continue;
      if (y < ladder.y0 - 0.2 || y > ladder.y1 + 0.08) continue;
      return ladder;
    }
    return null;
  }

  addLadderMesh(ladder) {
    const tex = this.textures.metal.clone();
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.35 });
    const height = Math.max(0.4, ladder.y1 - ladder.y0);
    const group = new THREE.Group();
    const railGeo = new THREE.BoxGeometry(0.06, height, 0.06);
    const left = new THREE.Mesh(railGeo, mat);
    const right = new THREE.Mesh(railGeo, mat);
    left.position.set(-0.18, ladder.y0 + height / 2, 0);
    right.position.set(0.18, ladder.y0 + height / 2, 0);
    group.add(left, right);
    const rungs = Math.max(2, Math.floor(height / 0.42));
    for (let i = 0; i <= rungs; i += 1) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.045), mat);
      rung.position.set(0, ladder.y0 + (height * i) / rungs, 0);
      group.add(rung);
    }
    group.position.set(ladder.x, 0, ladder.z);
    if (Math.abs(ladder.nx) > Math.abs(ladder.nz)) group.rotation.y = Math.PI / 2;
    this.scene.add(group);
  }

  poseSniperShow(myth, t) {
    const rest = myth.sniperRest;
    const sniper = myth.sniper;
    const lift = t < 0.2 ? t / 0.2 : t > 0.78 ? (1 - t) / 0.22 : 1;
    const spin = t < 0.2 ? 0 : t > 0.78 ? 1 : (t - 0.2) / 0.58;
    sniper.position.set(rest.x - lift * 0.12, rest.y + lift * 0.2, rest.z + lift * 0.32);
    sniper.rotation.set(-lift * 0.35, spin * Math.PI * 2, lift * 0.2);
  }

  sniperOnTarget() {
    if (!this.autoSniper || !this.player?.alive || this.inspect > 0 || this.reloadTimer > 0) return false;
    const weapon = weapons[this.weaponIndex];
    if (weapon.id !== "sniper") return false;
    const player = this.player;
    const origin = new THREE.Vector3(player.x, player.y + player.height - EYE_DROP, player.z);
    const dir = lookDir(player.yaw, player.pitch);
    const wall = this.closestBlock(origin, dir, weapon.range);
    const limit = wall ?? weapon.range;
    for (const bot of this.bots) {
      if (!bot.alive) continue;
      const hit = this.rayActor(origin, dir, bot, 0, 2);
      if (hit && hit.dist < limit) return true;
    }
    return false;
  }

  canStand(x, y, z) {
    const head = y + STAND_H;
    for (const box of this.solids) {
      if (!overlapXZ(x, z, RADIUS * 0.9, box)) continue;
      if (box.miny < head - 0.02 && box.maxy > y + 0.4 && box.miny > y + CROUCH_H - 0.2) return false;
    }
    return true;
  }

  startReload() {
    const weapon = weapons[this.weaponIndex];
    const ammo = this.ammo[weapon.id];
    const cap = this.magCap(weapon);
    if (!cap || this.reloadTimer > 0 || ammo.mag >= cap || ammo.reserve <= 0 || this.inspect > 0) return;
    this.burstLeft = 0;
    this.burstDir = null;
    this.aimToggle = false;
    this.scopeBreak = true;
    this.scoping = false;
    this.reloadTimer = weapon.reload;
    this.audio.reload();
    this.banner = "Reloading";
    this.bannerTime = weapon.reload;
  }

  finishReload() {
    const weapon = weapons[this.weaponIndex];
    const ammo = this.ammo[weapon.id];
    const need = this.magCap(weapon) - ammo.mag;
    const take = Math.min(need, ammo.reserve);
    ammo.mag += take;
    ammo.reserve -= take;
  }

  switchTo(index) {
    if (index < 0 || index >= weapons.length || index === this.weaponIndex || this.mode !== "playing" || !this.player?.alive) return;
    this.weaponIndex = index;
    this.viewModels.forEach((model) => resetReload(model));
    this.reloadTimer = 0;
    this.inspect = 0;
    this.burstLeft = 0;
    this.burstDir = null;
    this.shotCooldown = Math.max(this.shotCooldown, 0.28);
    this.quick = 0;
    this.quickShown = false;
    this.viewModels.forEach((model, modelIndex) => {
      model.visible = modelIndex === index;
    });
    this.banner = this.weaponLabel(weapons[index]);
    this.bannerTime = 0.8;
    if (this.playerMesh) setFighterWeapon(this.playerMesh, weapons[index].id, this.crystal);
    this.netAcc = 1;
  }

  addSniperTrail(start, end) {
    const delta = end.clone().sub(start);
    const length = Math.max(0.2, delta.length());
    const direction = delta.normalize();
    const middle = start.clone().addScaledVector(direction, length * 0.5);
    const beams = [
      [0.09, "#6a22e8", 0.38, 0.36],
      [0.03, "#f7f1ff", 0.95, 0.3],
    ];
    for (const [width, color, opacity, life] of beams) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, width, length),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      mesh.position.copy(middle);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction);
      mesh.userData.life = life;
      mesh.userData.maxLife = life;
      this.scene.add(mesh);
      this.effects.push(mesh);
    }
  }

  addTracer(start, end, color) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geo, mat);
    line.userData.life = 0.055;
    line.userData.maxLife = 0.055;
    this.scene.add(line);
    this.effects.push(line);
  }

  addSpark(point, color) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 6, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 })
    );
    mesh.position.copy(point);
    mesh.userData.life = 0.12;
    mesh.userData.maxLife = 0.12;
    this.scene.add(mesh);
    this.effects.push(mesh);
  }

  throwNade(kind) {
    const player = this.player;
    if (!player?.alive || this.choosing) return;
    const stock = kind === "flash" ? player.flashes : player.frags;
    if (stock <= 0) {
      this.banner = kind === "flash" ? "No flash" : "No grenade";
      this.bannerTime = 0.6;
      return;
    }
    if (kind === "flash") player.flashes -= 1;
    else player.frags -= 1;
    const origin = new THREE.Vector3(player.x, player.y + player.height - EYE_DROP, player.z);
    const dir = lookDir(player.yaw, player.pitch);
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshBasicMaterial({ color: kind === "flash" ? "#f4f7fb" : "#3c4a30" })
    );
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.nades.push({
      kind: kind === "flash" ? "flash" : "frag",
      mesh,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: dir.x * 15,
      vy: dir.y * 15 + 3.2,
      vz: dir.z * 15,
      fuse: kind === "flash" ? 1.15 : 1.4,
    });
    this.banner = kind === "flash" ? "Flash" : "Grenade";
    this.bannerTime = 0.4;
    if (kind === "flash") this.audio.pop();
    else this.audio.shoot("shotgun");
  }

  nadeHitsSolid(x, y, z) {
    for (const box of this.solids) {
      if (x > box.minx && x < box.maxx && y > box.miny && y < box.maxy && z > box.minz && z < box.maxz) return true;
    }
    return false;
  }

  updateNades(dt) {
    if (!this.nades) return;
    for (let i = this.nades.length - 1; i >= 0; i -= 1) {
      const nade = this.nades[i];
      nade.vy -= GRAVITY * dt;
      const nextX = nade.x + nade.vx * dt;
      const nextY = nade.y + nade.vy * dt;
      const nextZ = nade.z + nade.vz * dt;
      if (this.nadeHitsSolid(nextX, nade.y, nade.z)) nade.vx *= -0.45;
      else nade.x = nextX;
      if (nextY < 0.12) {
        nade.y = 0.12;
        nade.vy = Math.abs(nade.vy) * 0.34;
        nade.vx *= 0.7;
        nade.vz *= 0.7;
      } else if (this.nadeHitsSolid(nade.x, nextY, nade.z)) nade.vy *= -0.35;
      else nade.y = nextY;
      if (this.nadeHitsSolid(nade.x, nade.y, nextZ)) nade.vz *= -0.45;
      else nade.z = nextZ;
      nade.mesh.position.set(nade.x, nade.y, nade.z);
      nade.fuse -= dt;
      if (nade.fuse <= 0) {
        this.explodeNade(nade);
        this.nades.splice(i, 1);
      }
    }
  }

  lineBlocked(from, to) {
    const dir = to.clone().sub(from);
    const dist = dir.length();
    if (dist < 0.08) return false;
    dir.multiplyScalar(1 / dist);
    const wall = this.closestBlock(from, dir, dist);
    return wall != null && wall < dist - 0.25;
  }

  explodeNade(nade) {
    const pos = new THREE.Vector3(nade.x, nade.y, nade.z);
    this.scene.remove(nade.mesh);
    nade.mesh.geometry.dispose();
    nade.mesh.material.dispose();
    if (nade.kind === "flash") {
      this.audio.pop();
      this.addBurst(pos, "#ffffff", 1.15);
      this.blindPlayer(pos);
      for (const bot of this.bots) {
        if (!bot.alive || bot.remote) continue;
        const spot = new THREE.Vector3(bot.x, 1.45, bot.z);
        const dist = pos.distanceTo(spot);
        if (dist > 11 || this.lineBlocked(pos, spot)) continue;
        bot.blind = Math.max(bot.blind, 2.8 * (1 - dist / 11));
      }
      if (this.online && this.netSend) this.netSend({ t: "flash", x: pos.x, y: pos.y, z: pos.z });
      return;
    }
    this.audio.boom();
    this.addBurst(pos, "#ff9a3c", 1.6);
    const radius = 5.4;
    this.confirmedHit = false;
    for (const bot of this.bots) {
      if (!bot.alive) continue;
      const spot = new THREE.Vector3(bot.x, 1.05, bot.z);
      const dist = pos.distanceTo(spot);
      if (dist > radius || this.lineBlocked(pos, spot)) continue;
      this.damageBot(bot, 140 * (1 - dist / radius), false);
    }
    const player = this.player;
    if (player?.alive && !this.choosing) {
      const body = new THREE.Vector3(player.x, player.y + player.height * 0.5, player.z);
      const dist = pos.distanceTo(body);
      if (dist <= radius && !this.lineBlocked(pos, body)) {
        this.damagePlayer(120 * (1 - dist / radius), { name: "Grenade" });
      }
    }
  }

  blindPlayer(pos) {
    const player = this.player;
    if (!player?.alive || this.choosing) return;
    const eye = new THREE.Vector3(player.x, player.y + player.height - EYE_DROP, player.z);
    const to = pos.clone().sub(eye);
    const dist = to.length();
    if (dist > 12 || dist < 0.15) return;
    to.multiplyScalar(1 / dist);
    if (lookDir(player.yaw, player.pitch).dot(to) < 0.2) return;
    if (this.lineBlocked(eye, pos)) return;
    const power = (1 - dist / 12) * lookDir(player.yaw, player.pitch).dot(to);
    this.flashTime = Math.max(this.flashTime, 0.35 + power * 2.5);
  }

  addBurst(point, color, size) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(size, 12, 12),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 })
    );
    mesh.position.copy(point);
    mesh.userData.life = 0.24;
    mesh.userData.maxLife = 0.24;
    this.scene.add(mesh);
    this.effects.push(mesh);
  }

  updateEffects(dt) {
    this.flash.intensity = Math.max(0, this.flash.intensity - dt * 70);
    for (let i = this.effects.length - 1; i >= 0; i -= 1) {
      const effect = this.effects[i];
      effect.userData.life -= dt;
      if (effect.material) effect.material.opacity = Math.max(0, effect.userData.life / effect.userData.maxLife);
      if (effect.userData.life <= 0) {
        this.scene.remove(effect);
        effect.geometry?.dispose();
        effect.material?.dispose();
        this.effects.splice(i, 1);
      }
    }
  }

  updateBanner(dt) {
    this.feed.forEach((entry) => {
      entry.time -= dt;
    });
    this.feed = this.feed.filter((entry) => entry.time > 0).slice(-5);
    if (this.bannerTime > 0) this.bannerTime -= dt;
  }

  pushFeed(text) {
    this.feed.push({ text, time: 6 });
  }

  openChat() {
    if (this.chatting || this.mode !== "playing") return;
    this.chatting = true;
    this.releaseInput();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    this.chatForm.hidden = false;
    this.chatInput.value = "";
    this.chatInput.focus();
  }

  closeChat(send) {
    if (!this.chatting && this.chatForm.hidden) return;
    const text = this.chatInput.value;
    this.chatting = false;
    this.chatForm.hidden = true;
    this.chatInput.value = "";
    this.chatInput.blur();
    if (send) this.say(text);
    if (this.mode === "playing" && !this.choosing && document.pointerLockElement !== this.canvas) {
      this.canvas.requestPointerLock();
    }
  }

  say(text) {
    const clean = String(text || "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (!clean) return;
    const name = this.playerName || "you";
    this.addChat(name, clean);
    if (this.online && this.netSend) this.netSend({ t: "chat", name, text: clean });
  }

  addChat(name, text) {
    this.chat.push({ name, text, time: 14 });
    if (this.chat.length > 8) this.chat.shift();
    this.paintChat();
  }

  paintChat() {
    if (!this.chatLog) return;
    this.chatLog.replaceChildren();
    for (const line of this.chat || []) {
      const item = document.createElement("li");
      const who = document.createElement("b");
      who.textContent = line.name;
      item.append(who, document.createTextNode(` ${line.text}`));
      this.chatLog.appendChild(item);
    }
  }

  flashHitmarker(head) {
    this.hitTime = 0.08;
    this.hitmarker.classList.add("show");
    this.hitmarker.classList.toggle("head", head);
    clearTimeout(this.hitTimer);
    this.hitTimer = setTimeout(() => this.hitmarker.classList.remove("show", "head"), 80);
  }

  snapAim() {
    const player = this.player;
    let best = null;
    let bestDist = 1e9;
    for (const bot of this.bots) {
      if (!bot.alive) continue;
      const dist = Math.hypot(bot.x - player.x, bot.z - player.z);
      if (dist < bestDist) {
        best = bot;
        bestDist = dist;
      }
    }
    if (!best || bestDist < 0.2) return;
    const dx = best.x - player.x;
    const dz = best.z - player.z;
    const eye = player.y + player.height - EYE_DROP;
    const targetY = best.y + (best.height || STAND_H) - 0.12;
    player.yaw = Math.atan2(-dx, -dz);
    player.pitch = clamp(Math.atan2(targetY - eye, bestDist), -1.15, 1.15);
  }

  pushNetState(dt) {
    if (!this.online || !this.netSend || !this.player) return;
    this.netAcc += dt;
    if (this.netAcc < 0.05) return;
    this.netAcc = 0;
    const player = this.player;
    this.netSend({
      t: "state",
      x: player.x,
      y: player.y,
      z: player.z,
      yaw: player.yaw,
      h: player.height,
      alive: player.alive,
      health: player.health,
      w: this.quick > 0 ? "scythe" : weapons[this.weaponIndex].id,
      slide: player.slide > 0.05 ? 1 : 0,
      showy: this.crystal ? 1 : 0,
      v: this.lookVariant || 0,
    });
  }

  applyRemoteLook(bot) {
    const weaponId = bot.netWeapon || "rifle";
    const showy = Boolean(bot.netShowy);
    const variant = Number.isInteger(bot.netVariant) ? bot.netVariant : 0;
    const mesh = bot.mesh;
    if (!mesh) return;
    const same = mesh.userData.team === "ct"
      && mesh.userData.showy === showy
      && mesh.userData.variant === variant
      && mesh.userData.weaponId === weaponId;
    if (same) return;
    const spot = mesh.position.clone();
    const rotY = mesh.rotation.y;
    const rotX = mesh.rotation.x;
    this.scene.remove(mesh);
    const next = createFighter("ct", weaponId, showy, variant);
    next.position.copy(spot);
    next.rotation.y = rotY;
    next.rotation.x = rotX;
    this.scene.add(next);
    bot.mesh = next;
    paintHealth(bot);
  }

  onNet(msg) {
    if (!msg) return;
    if (msg.t === "chat") {
      const name = String(msg.name || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16) || "friend";
      const text = String(msg.text || "").replace(/\s+/g, " ").trim().slice(0, 80);
      if (text) this.addChat(name, text);
      return;
    }
    const bot = this.bots.find((entry) => entry.remote);
    if (!bot) return;
    if (msg.t === "state") {
      bot.netX = msg.x;
      bot.netY = msg.y;
      bot.netZ = msg.z;
      bot.netYaw = msg.yaw;
      bot.netH = msg.h;
      bot.netAlive = msg.alive;
      bot.netSlide = msg.slide ? 1 : 0;
      bot.health = msg.health ?? bot.health;
      if (msg.w) bot.netWeapon = msg.w;
      if (msg.showy != null) bot.netShowy = Boolean(msg.showy);
      if (Number.isInteger(msg.v)) bot.netVariant = msg.v;
      this.applyRemoteLook(bot);
      paintHealth(bot);
      return;
    }
    if (msg.t === "flash") {
      this.blindPlayer(new THREE.Vector3(msg.x, msg.y, msg.z));
      return;
    }
    if (msg.t === "hurt") {
      this.damagePlayer(msg.damage, { name: "Player" });
      return;
    }
    if (msg.t === "down") {
      bot.alive = false;
      bot.netAlive = false;
      bot.health = 0;
      bot.mesh.userData.sprite.visible = false;
      this.youScore += 1;
      this.audio.kill();
      this.pushFeed("You eliminated Player");
      if (this.youScore >= this.scoreGoal()) this.finish(true);
    }
  }

  paintFor(weaponId) {
    if (weaponId === "sniper" || weaponId === "knife" || weaponId === "scythe") return this.skin;
    return skinById(this.weaponSkins[weaponId]);
  }

  weaponLabel(weapon) {
    if (weapon.id === "knife") return this.crystal ? "Karambit" : "Knife";
    if (weapon.id === "scythe") return "Scythe";
    return weapon.name;
  }

  skinLabel(weaponId) {
    if (weaponId === "sniper") return this.crystal ? "Dark Matter" : "Field";
    if (weaponId === "knife") return this.crystal ? "Crystal" : "Steel";
    if (weaponId === "scythe") return "Crystal";
    return this.paintFor(weaponId).name;
  }

  syncHud() {
    const weapon = weapons[this.weaponIndex];
    const ammo = this.ammo[weapon.id];
    document.getElementById("score-you").textContent = String(this.youScore);
    document.getElementById("score-bots").textContent = String(this.botScore);
    const objective = document.getElementById("objective");
    if (objective) objective.textContent = this.objectiveText();
    const coinHud = document.getElementById("coin-hud");
    if (coinHud) coinHud.textContent = String(this.purse || 0);
    const cashHud = document.getElementById("cash-hud");
    if (cashHud) cashHud.textContent = `$${this.cash || 0}`;
    document.getElementById("hp-num").textContent = String(Math.ceil(this.player.health));
    document.getElementById("armor-num").textContent = String(Math.ceil(this.player.armor));
    document.getElementById("hp-fill").style.width = `${clamp(this.player.health, 0, 100)}%`;
    document.getElementById("armor-fill").style.width = `${clamp(this.player.armor, 0, 100)}%`;
    document.getElementById("weapon-name").textContent = this.weaponLabel(weapon);
    document.getElementById("skin-name").textContent = this.skinLabel(weapon.id);
    const cap = this.magCap(weapon);
    document.getElementById("mag").textContent = cap ? String(ammo.mag) : "—";
    document.getElementById("reserve").textContent = cap ? `/ ${ammo.reserve}` : "";
    const fragCount = document.getElementById("frag-count");
    const flashCount = document.getElementById("flash-count");
    if (fragCount) fragCount.textContent = String(this.player.frags || 0);
    if (flashCount) flashCount.textContent = String(this.player.flashes || 0);
    if (this.flashEl) this.flashEl.style.opacity = String(clamp(this.flashTime / 0.9, 0, 1));
    this.bannerEl.textContent = this.bannerTime > 0 ? this.banner : "";
    const spread = weapon.baseSpread + this.player.bloom + (this.scoping ? 0 : 0.004);
    this.crosshair.style.setProperty("--gap", `${8 + spread * 1100}px`);
    const sniperScope = this.scoping && weapons[this.weaponIndex].scope;
    this.crosshair.style.display = sniperScope || !this.player.alive ? "none" : "block";
    this.scopeEl.hidden = !sniperScope;
    const hurt = Math.max(this.player.hurt, this.player.health < 35 ? (35 - this.player.health) / 70 : 0);
    this.hurtEl.style.opacity = String(clamp(hurt, 0, 0.85));
    const heldId = weapons[this.weaponIndex].id;
    [...this.hotbarEl.children].forEach((slot, index) => {
      slot.classList.toggle("on", this.loadoutWeapons()[index]?.id === heldId);
    });
    this.paintChat();
    this.killfeedEl.replaceChildren();
    for (const entry of this.feed) {
      const item = document.createElement("li");
      item.textContent = entry.text;
      this.killfeedEl.appendChild(item);
    }
  }

  drawRadar() {
    const ctx = this.radarCtx;
    const map = this.map;
    const size = 168;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "rgba(12, 16, 22, 0.2)";
    ctx.fillRect(0, 0, size, size);
    const scale = 148 / Math.max(map.width, map.depth);
    const toX = (x) => size / 2 + x * scale;
    const toY = (z) => size / 2 + z * scale;
    ctx.fillStyle = "rgba(214, 206, 190, 0.85)";
    for (const box of this.solids) {
      if (box.maxy - box.miny < 0.4 && box.miny > 3) continue;
      ctx.fillRect(toX(box.minx), toY(box.minz), (box.maxx - box.minx) * scale, (box.maxz - box.minz) * scale);
    }
    for (const hostage of this.hostages || []) {
      if (hostage.saved) continue;
      ctx.fillStyle = "#9ecbff";
      ctx.fillRect(toX(hostage.x) - 2, toY(hostage.z) - 2, 4, 4);
    }
    for (const bot of this.bots) {
      if (!bot.alive) continue;
      ctx.fillStyle = "#ff5a3c";
      ctx.beginPath();
      ctx.arc(toX(bot.x), toY(bot.z), 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(toX(this.player.x), toY(this.player.z));
    ctx.rotate(-this.player.yaw);
    ctx.fillStyle = "#7dffb3";
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 5);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  onKeyDown(event) {
    if (this.chatting) {
      if (event.code === "Escape") this.closeChat(false);
      return;
    }
    if (event.code === "Enter" && this.mode === "playing") {
      event.preventDefault();
      this.openChat();
      return;
    }
    if (event.code === "Escape") return;
    if (this.mode !== "playing" || !this.player?.alive) return;
    if (document.pointerLockElement !== this.canvas) return;
    if (event.repeat) return;
    this.keys[event.code] = true;
    if (event.code.startsWith("Digit")) {
      const picked = this.loadoutWeapons()[Number(event.code.slice(5)) - 1];
      if (picked) this.switchTo(weapons.findIndex((weapon) => weapon.id === picked.id));
    }
    if (event.code === "KeyG") this.throwNade("frag");
    if (event.code === "KeyQ") this.throwNade("flash");
    if (event.code === "KeyT") {
      this.thirdPerson = !this.thirdPerson;
      if (this.options) this.options.thirdPerson = this.thirdPerson;
      this.banner = this.thirdPerson ? "Third person" : "First person";
      this.bannerTime = 0.8;
      if (this.onThird) this.onThird(this.thirdPerson);
    }
    if (event.code === "KeyB" && this.ownerAim) {
      this.aimbot = !this.aimbot;
      if (this.options) this.options.aimbot = this.aimbot;
      this.banner = this.aimbot ? "Aim help on" : "Aim help off";
      this.bannerTime = 0.8;
      if (this.onAimbot) this.onAimbot(this.aimbot);
    }
    if (event.code === "KeyC" && this.player.onGround && this.player.slide <= 0) {
      let ix = 0;
      let iz = 0;
      if (this.keys.KeyW) iz -= 1;
      if (this.keys.KeyS) iz += 1;
      if (this.keys.KeyA) ix -= 1;
      if (this.keys.KeyD) ix += 1;
      const moving = Math.hypot(ix, iz);
      if (moving > 0) {
        ix /= moving;
        iz /= moving;
        const yaw = this.player.yaw;
        const fx = -Math.sin(yaw);
        const fz = -Math.cos(yaw);
        const rx = Math.cos(yaw);
        const rz = -Math.sin(yaw);
        this.player.slide = 0.72;
        this.player.slideX = fx * -iz + rx * ix;
        this.player.slideZ = fz * -iz + rz * ix;
        this.banner = "Tackle";
        this.bannerTime = 0.45;
      }
    }
    const heldId = weapons[this.weaponIndex].id;
    if (event.code === "KeyF" && this.inspect <= 0) {
      if (this.crystal) this.quickMelee();
      else if (heldId === "sniper" && this.reloadTimer <= 0) {
        this.aimToggle = false;
        this.scopeBreak = true;
        this.scoping = false;
        this.inspect = 2.6;
        this.inspectDur = 2.6;
        this.banner = "Mythic";
        this.bannerTime = 1;
      }
    }
    if (event.code === "KeyV" && heldId === "sniper" && this.inspect <= 0 && this.reloadTimer <= 0) {
      this.aimToggle = false;
      this.scopeBreak = true;
      this.scoping = false;
      this.inspect = 2.6;
      this.inspectDur = 2.6;
      this.banner = "Mythic";
      this.bannerTime = 1;
    }
    if (event.code === "KeyV" && heldId === "scythe" && this.inspect <= 0) {
      this.inspect = 2.4;
      this.inspectDur = 2.4;
      this.quick = 0;
      this.banner = "Scythe";
      this.bannerTime = 1;
    }
    if (event.code === "KeyV" && heldId === "knife" && this.inspect <= 0) {
      this.inspect = 2.2;
      this.inspectDur = 2.2;
      this.banner = this.crystal ? "Karambit" : "Knife";
      this.bannerTime = 1;
    }
    if (event.code === "KeyE") {
      if (this.tryUse()) {
        /* hold E on a bomb, or tap E to grab a hostage */
      } else if (weapons[this.weaponIndex].id === "knife" || weapons[this.weaponIndex].id === "scythe") this.backstab();
      else this.aimToggle = !this.aimToggle;
    }
    if (event.code === "KeyR") this.startReload();
    if (event.code === "Space") event.preventDefault();
  }

  onMouseDown(event) {
    if (this.mode !== "playing") return;
    if (document.pointerLockElement !== this.canvas) return;
    if (event.button === 0) this.lmb = true;
    if (event.button === 2) {
      const held = weapons[this.weaponIndex].id;
      if (held === "scythe") this.startDash();
      else if (held === "knife") this.backstab();
      else this.rmb = true;
    }
  }

  onMouseUp(event) {
    if (event.button === 0) {
      this.lmb = false;
      this.held = false;
    }
    if (event.button === 2) this.rmb = false;
  }

  onMouseMove(event) {
    if (this.mode !== "playing" || !this.player?.alive) return;
    if (document.pointerLockElement !== this.canvas) return;
    const sens = this.scoping ? 0.00065 : 0.00155;
    this.player.yaw -= event.movementX * sens;
    this.player.pitch -= event.movementY * sens;
    this.player.pitch = clamp(this.player.pitch, -1.35, 1.35);
  }

  onWheel(event) {
    if (this.mode !== "playing" || !this.player?.alive) return;
    if (document.pointerLockElement !== this.canvas) return;
    const dir = event.deltaY > 0 ? 1 : -1;
    const list = this.loadoutWeapons();
    const current = Math.max(0, list.findIndex((weapon) => weapon.id === weapons[this.weaponIndex].id));
    const next = list[(current + dir + list.length) % list.length];
    this.switchTo(weapons.findIndex((weapon) => weapon.id === next.id));
  }

  clearScene() {
    if (!this.scene) return;
    const objects = [];
    this.scene.traverse((object) => objects.push(object));
    const geometries = new Set();
    const materials = new Set();
    for (const object of objects) {
      if (object.geometry && !geometries.has(object.geometry)) {
        geometries.add(object.geometry);
        object.geometry.dispose();
      }
      const list = object.material ? [].concat(object.material) : [];
      for (const material of list) {
        if (materials.has(material)) continue;
        materials.add(material);
        if (material.map && !this.baseTextures.has(material.map)) material.map.dispose();
        material.dispose();
      }
    }
    for (const texture of this.baseTextures) texture.dispose();
    this.camera.clear();
    this.scene = null;
    this.solids = [];
    this.ramps = [];
    this.ladders = [];
    this.bots = [];
    this.effects = [];
    this.nades = [];
    this.baseTextures = new Set();
  }
}
