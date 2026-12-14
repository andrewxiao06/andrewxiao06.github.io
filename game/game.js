import * as THREE from "three";
import { NPCS, BOSS_INTRO } from "./story.js";
import { sound, unlockAudio, setMuted, createEffects } from "./fx.js";
import { binds, keyName, actionFor, normalise, createSettings } from "./settings.js";

const $ = (id) => document.getElementById(id);
const clamp = THREE.MathUtils.clamp;
const rand = (a, b) => a + Math.random() * (b - a);
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const SAVE_KEY = "legend-of-andrew";

const GATE_Z = -38;
const ARENA = { x: 0, z: -58, r: 15 };
const MAX_HP = 10; // half hearts
const BOSS_HP = 380;

// ================= renderer and scene =================
const canvas = $("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fd3ff);
scene.fog = new THREE.Fog(0x8fd3ff, 40, 90);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);

scene.add(new THREE.HemisphereLight(0xffffff, 0x4f8f4a, 1.6));
const sun = new THREE.DirectionalLight(0xfff2cc, 1.8);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 60 });
scene.add(sun, sun.target);

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = camera.aspect < 1 ? 70 : 55;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

// toon shading with three flat bands
const ramp = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
ramp.needsUpdate = true;
const toon = (color) => new THREE.MeshToonMaterial({ color, gradientMap: ramp });

function mesh(geo, color, x = 0, y = 0, z = 0, parent = scene) {
  const m = new THREE.Mesh(geo, typeof color === "number" ? toon(color) : color);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}
const box = (w, h, d, c, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, p);
const ball = (r, c, x, y, z, p) => mesh(new THREE.SphereGeometry(r, 14, 10), c, x, y, z, p);
const cyl = (a, b, h, c, x, y, z, p, seg = 10) => mesh(new THREE.CylinderGeometry(a, b, h, seg), c, x, y, z, p);

// ================= world =================
const obstacles = []; // circles {x, z, r}

function ground(w, d, color, x, z, y = 0) {
  const g = mesh(new THREE.PlaneGeometry(w, d), color, x, y, z);
  g.rotation.x = -Math.PI / 2;
  g.castShadow = false;
  g.receiveShadow = true;
  return g;
}
ground(120, 140, 0x6cc25a, 0, -25);
ground(5, 58, 0xd8b877, 0, -10, 0.01); // path

const floor = mesh(new THREE.CircleGeometry(ARENA.r, 48), 0xb9a98a, ARENA.x, 0.02, ARENA.z);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
for (let i = 0; i < 28; i++) {
  const a = (i / 28) * Math.PI * 2;
  if (Math.cos(a) > 0.93) continue; // doorway faces the village
  const x = ARENA.x + Math.sin(a) * (ARENA.r + 0.6);
  const z = ARENA.z + Math.cos(a) * (ARENA.r + 0.6);
  cyl(0.55, 0.7, 3, 0x8d8a99, x, 1.5, z);
  box(1.2, 0.35, 1.2, 0xaaa7b8, x, 3.15, z);
}

function tree(x, z, s = 1) {
  cyl(0.25 * s, 0.35 * s, 1.4 * s, 0x8a5a34, x, 0.7 * s, z);
  mesh(new THREE.ConeGeometry(1.4 * s, 2.2 * s, 8), 0x2f8f4e, x, 2.2 * s, z);
  mesh(new THREE.ConeGeometry(1.05 * s, 1.7 * s, 8), 0x3fa862, x, 3.2 * s, z);
  obstacles.push({ x, z, r: 0.5 * s });
}
for (let z = 22; z > -38; z -= 4.5) {
  tree(-12 - rand(0, 4), z + rand(-1, 1), rand(0.9, 1.4));
  tree(12 + rand(0, 4), z + rand(-1, 1), rand(0.9, 1.4));
}
for (let x = -10; x <= 10; x += 4) tree(x, 25, 1.2);

function house(x, z, roof, turn) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = turn;
  scene.add(g);
  box(3, 2.2, 2.8, 0xf4e3c1, 0, 1.1, 0, g);
  const top = mesh(new THREE.ConeGeometry(2.7, 1.6, 4), roof, 0, 3, 0, g);
  top.rotation.y = Math.PI / 4;
  box(0.8, 1.3, 0.1, 0x8a5a34, 0, 0.65, 1.42, g);
  obstacles.push({ x, z, r: 2 });
}
house(-9, 8, 0xc4473a, Math.PI / 2);
house(9.5, 0, 0x3a6ac4, -Math.PI / 2);
house(-9.5, -7, 0xd99a2b, Math.PI / 2);
house(9.5, -13, 0x7a4fb0, -Math.PI / 2);
house(-9, -20, 0x2f9c95, Math.PI / 2);

for (let i = 0; i < 140; i++) {
  const x = rand(-11, 11);
  if (Math.abs(x) < 3) continue;
  ball(0.09, [0xffffff, 0xffe066, 0xff8fb1][i % 3], x, 0.1, rand(-35, 22)).castShadow = false;
}

// walls and gate between village and arena
for (const side of [-1, 1]) box(22, 3, 1, 0x8d8a99, side * 14, 1.5, GATE_Z);
const gate = new THREE.Group();
scene.add(gate);
for (let x = -2.6; x <= 2.7; x += 0.75) box(0.25, 3.2, 0.25, 0x4a4458, x, 1.6, GATE_Z, gate);
box(6, 0.3, 0.4, 0x4a4458, 0, 2.6, GATE_Z, gate);
for (const side of [-3.3, 3.3]) box(0.9, 4.2, 1.3, 0xaaa7b8, side, 2.1, GATE_Z);

// training dummy
const dummy = new THREE.Group();
dummy.position.set(3.5, 0, 14);
scene.add(dummy);
cyl(0.1, 0.1, 1.2, 0x8a5a34, 0, 0.6, 0, dummy);
cyl(0.45, 0.45, 0.9, 0xd8b877, 0, 1.4, 0, dummy);
ball(0.35, 0xd8b877, 0, 2.15, 0, dummy);
obstacles.push({ x: 3.5, z: 14, r: 0.55 });

// ================= characters =================
function sprite(text, { size = 0.5, color = "#fff", bg = "#2a2140" } = {}) {
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  const font = "700 44px 'Pixelify Sans', monospace";
  ctx.font = font;
  c.width = Math.ceil(ctx.measureText(text).width) + 36;
  c.height = 64;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, c.width / 2, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  s.scale.set((size * c.width) / c.height, size, 1);
  return s;
}

function humanoid({ tunic, legs = 0x24397d, hair = 0x2b1d1a, hat, sword, shield, beard, old, pajamas, drip }) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  scene.add(root);
  const skin = 0xf2c29b;
  if (pajamas) { tunic = 0x35b3a3; legs = 0x2b3566; } // tee and shorts
  if (drip) tunic = legs = 0x17171d;

  const limb = (x, y, len, color, w, isLeg) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    body.add(pivot);
    if (pajamas) { // short sleeves and shorts, bare below
      box(w, len, w, skin, 0, -len / 2, 0, pivot);
      box(w + 0.04, len * 0.55, w + 0.04, color, 0, -len * 0.27, 0, pivot);
      if (isLeg) box(w + 0.05, 0.05, w + 0.05, 0xffffff, 0, -len * 0.4, 0, pivot); // stripe
    } else box(w, len, w, color, 0, -len / 2, 0, pivot);
    if (!isLeg) {
      box(w + 0.03, 0.16, w + 0.03, skin, 0, -len - 0.04, 0, pivot);
    } else if (pajamas) { // sandals
      box(w, 0.12, w, skin, 0, -len - 0.02, 0, pivot);
      box(w + 0.08, 0.07, w + 0.2, 0x9a6a3a, 0, -len - 0.1, 0.07, pivot);
      box(w + 0.04, 0.05, 0.07, 0x6b4226, 0, -len - 0.02, 0.13, pivot);
    } else if (drip) { // fresh high-tops
      box(w + 0.07, 0.2, w + 0.18, 0xffffff, 0, -len - 0.03, 0.06, pivot);
      box(w + 0.09, 0.06, w + 0.2, 0xd63c3c, 0, -len - 0.1, 0.06, pivot);
    } else box(w + 0.03, 0.16, w + 0.12, 0x6b4226, 0, -len - 0.04, 0.04, pivot);
    return pivot;
  };
  const legL = limb(-0.17, 0.62, 0.5, legs, 0.24, true);
  const legR = limb(0.17, 0.62, 0.5, legs, 0.24, true);
  const armL = limb(-0.45, 1.3, 0.55, tunic, 0.2);
  const armR = limb(0.45, 1.3, 0.55, tunic, 0.2);
  armL.rotation.order = armR.rotation.order = "YXZ";

  box(0.68, 0.72, 0.4, tunic, 0, 1, 0, body);
  if (pajamas) {
    // one big shuttlecock on the front and back of the tee
    for (const side of [1, -1]) {
      const bird = mesh(new THREE.ConeGeometry(0.19, 0.3, 10), 0xffffff, 0, 1.08, side * 0.205, body);
      bird.scale.z = 0.2;
      ball(0.075, 0xd63c3c, 0, 0.89, side * 0.215, body).scale.z = 0.4;
    }
    box(0.3, 0.06, 0.42, 0xffffff, 0, 1.34, 0, body); // neckline
  } else if (drip) {
    box(0.24, 0.52, 0.04, 0xffffff, 0, 1.1, 0.21, body);
    for (const s of [-1, 1]) {
      box(0.09, 0.5, 0.05, 0x2c2c38, s * 0.15, 1.12, 0.23, body).rotation.z = s * 0.22;
      box(0.05, 0.34, 0.04, 0xffc93c, s * 0.1, 1.14, 0.25, body).rotation.z = s * 0.5; // gold chain
    }
    ball(0.085, 0xffc93c, 0, 0.98, 0.26, body);
    box(0.12, 0.08, 0.03, 0xd63c3c, 0.23, 1.2, 0.22, body); // pocket square
    box(0.71, 0.1, 0.43, 0xffc93c, 0, 0.68, 0, body);
  } else {
    box(0.71, 0.12, 0.43, 0xffc93c, 0, 0.72, 0, body);
  }

  box(0.62, 0.56, 0.56, skin, 0, 1.7, 0, body);
  if (drip) { // shades
    for (const s of [-1, 1]) box(0.22, 0.13, 0.05, 0x0b0b10, s * 0.15, 1.73, 0.31, body);
    box(0.1, 0.035, 0.04, 0xffc93c, 0, 1.77, 0.31, body);
    for (const s of [-1, 1]) box(0.03, 0.04, 0.34, 0xffc93c, s * 0.325, 1.75, 0.15, body);
  } else {
    for (const s of [-1, 1]) box(0.08, old ? 0.05 : 0.11, 0.03, 0x1b1426, s * 0.14, 1.7, 0.29, body);
  }
  if (old) { // bald crown, bushy brows, long white beard and a cane
    for (const s of [-1, 1]) {
      box(0.2, 0.3, 0.6, hair, s * 0.34, 1.76, -0.02, body);
      box(0.18, 0.07, 0.06, hair, s * 0.15, 1.8, 0.3, body);
      box(0.2, 0.09, 0.08, hair, s * 0.11, 1.56, 0.32, body).rotation.z = s * -0.25;
    }
    box(0.7, 0.3, 0.14, hair, 0, 1.68, -0.3, body);
    box(0.46, 0.22, 0.14, hair, 0, 1.43, 0.28, body);
    box(0.32, 0.22, 0.12, hair, 0, 1.23, 0.29, body);
    box(0.18, 0.18, 0.1, hair, 0, 1.06, 0.3, body);
    cyl(0.04, 0.04, 1.35, 0x6b4226, 0.62, 0.68, 0.22, body);
    ball(0.09, 0x6b4226, 0.62, 1.38, 0.22, body);
  } else {
    box(0.7, 0.22, 0.66, hair, 0, 2.02, -0.02, body);
    box(0.7, 0.42, 0.14, hair, 0, 1.78, -0.31, body);
    box(0.3, 0.14, 0.08, hair, -0.18, 1.9, 0.29, body);
    box(0.24, 0.1, 0.08, hair, 0.2, 1.93, 0.29, body);
  }
  if (beard !== undefined) box(0.5, 0.24, 0.12, beard, 0, 1.48, 0.27, body);
  if (pajamas) { // bed head, and a sleep mask pushed up on the forehead
    box(0.12, 0.26, 0.12, hair, 0.12, 2.22, -0.05, body).rotation.z = -0.5;
    box(0.1, 0.2, 0.1, hair, -0.15, 2.19, -0.12, body).rotation.z = 0.6;
    box(0.73, 0.07, 0.69, 0x6a4fc0, 0, 2.02, -0.02, body);
    for (const s of [-1, 1]) box(0.24, 0.16, 0.06, 0x6a4fc0, s * 0.14, 2.05, 0.34, body);
    for (const s of [-1, 1]) box(0.11, 0.025, 0.02, 0xffc93c, s * 0.14, 2.05, 0.38, body);
  }
  if (hat !== undefined) {
    cyl(0.5, 0.5, 0.08, hat, 0, 2.15, 0, body);
    cyl(0.28, 0.34, 0.3, hat, 0, 2.32, 0, body);
  }

  let cape;
  if (drip) {
    cape = new THREE.Group();
    cape.position.set(0, 1.36, -0.24);
    body.add(cape);
    box(0.84, 1.1, 0.05, 0xb3202e, 0, -0.55, 0, cape);
    box(0.86, 0.09, 0.07, 0xffc93c, 0, -1.08, 0, cape);
    box(0.8, 0.14, 0.5, 0xb3202e, 0, 1.38, -0.02, body);
  }

  let blade, guard;
  if (sword) {
    blade = new THREE.Group();
    blade.position.set(0, -0.6, 0);
    armR.add(blade);
    box(0.1, sword.len, 0.05, sword.color, 0, -sword.len / 2 - 0.1, 0, blade);
    box(0.36, 0.08, 0.12, 0xffc93c, 0, -0.1, 0, blade);
    box(0.08, 0.22, 0.08, 0x6b4226, 0, 0.02, 0, blade);
  }
  if (shield) {
    guard = new THREE.Group();
    guard.position.set(-0.05, -0.45, 0.14);
    armL.add(guard);
    box(0.55, 0.62, 0.09, 0x6a4fc0, 0, 0, 0, guard);
    box(0.2, 0.2, 0.11, 0xffc93c, 0, 0, 0, guard).rotation.z = Math.PI / 4;
  }
  return { root, body, legL, legR, armL, armR, blade, cape };
}

const player = {
  rig: humanoid({ pajamas: true, hair: 0xf6cf3a, sword: { len: 0.85, color: 0xe8eef7 }, shield: true }),
  pos: new THREE.Vector3(0, 0, 18),
  yaw: Math.PI,
  vy: 0,
  hp: MAX_HP,
  state: "free", // free | attack | spin | jumpAttack | roll | hurt | dead
  t: 0,
  combo: 0,
  queued: false,
  charge: 0,
  shieldTime: -1,
  invuln: 0,
  hit: false,
};

const boss = {
  rig: humanoid({ drip: true, sword: { len: 1.15, color: 0xffd34d } }),
  pos: new THREE.Vector3(ARENA.x, 0, ARENA.z - 5),
  yaw: 0,
  hp: BOSS_HP,
  state: "wait",
  t: 0,
  attack: null,
  hits: 0,
  strikes: 0,
  cooldown: 1,
  phase: 1,
  side: 1,
};
boss.rig.root.scale.setScalar(1.35);
const bossMats = [];
boss.rig.root.traverse((o) => { if (o.isMesh) bossMats.push(o.material); });
const flash = (hex) => bossMats.forEach((m) => m.emissive.setHex(hex));

const npcs = NPCS.map((data) => {
  const rig = humanoid({ legs: 0x4a4458, ...data.look });
  rig.root.position.set(data.pos[0], 0, data.pos[1]);
  const tag = sprite(data.name, { size: 0.4 });
  tag.position.y = 2.75;
  const mark = sprite("!", { size: 0.75, color: "#2a2140", bg: "#ffc93c" });
  mark.position.y = 3.45;
  rig.root.add(tag, mark);
  obstacles.push({ x: data.pos[0], z: data.pos[1], r: 0.6 });
  return { ...data, rig, mark, met: false };
});
const bossTag = sprite("Andrew", { size: 0.32 });
bossTag.position.y = 2.6;
boss.rig.root.add(bossTag);

const fx = createEffects(scene);
let hitStop = 0; // tiny freeze that makes hits feel solid
const above = (v, y) => new THREE.Vector3(v.x, v.y + y, v.z);
// a point just in front of the player, where the shield is
const shieldPoint = () => above(player.pos, 1.1).addScaledVector(forwardOf(player.yaw), 0.6);

const shuttles = [];
function spawnShuttle() {
  const g = new THREE.Group();
  const cone = cyl(0.28, 0.08, 0.45, 0xffffff, 0, 0, 0, g);
  cone.rotation.x = -Math.PI / 2;
  ball(0.13, 0xd63c3c, 0, 0, 0.25, g);
  scene.add(g);
  g.position.copy(boss.pos).setY(1.5);
  const dir = player.pos.clone().sub(boss.pos).setY(0).normalize();
  shuttles.push({ mesh: g, vel: dir.multiplyScalar(boss.phase === 3 ? 14 : 11), back: false, life: 4 });
  sound.serve();
  fx.burst(g.position, 0xffffff, { count: 5, speed: 3, size: 0.09, life: 0.25 });
}

// ================= UI =================
let mode = "title"; // title | play | talk | dead | won
let talk = null;
let lockOn = false;
let camYaw = Math.PI;
let fightOn = false;
let toastTime = 0;

const heart = "M12 21C5 16 2 12.5 2 8.5C2 5.5 4.5 3 7.5 3c2 0 3.600 1 4.500 2.600C12.900 4 14.500 3 16.500 3C19.500 3 22 5.500 22 8.500C22 12.500 19 16 12 21z";
function drawHearts() {
  $("hearts").innerHTML = Array.from({ length: MAX_HP / 2 }, (_, i) => {
    const fill = clamp(player.hp - i * 2, 0, 2) * 50;
    return `<svg viewBox="0 0 24 24"><defs><linearGradient id="h${i}"><stop offset="${fill}%" stop-color="#e5484d"/><stop offset="${fill}%" stop-color="#3b3557"/></linearGradient></defs><path d="${heart}" fill="url(#h${i})"/></svg>`;
  }).join("");
}
const metCount = () => npcs.filter((n) => n.met).length;
const gateOpen = () => metCount() === npcs.length;
function drawQuest() {
  $("quest").textContent = fightOn ? "Defeat Andrew!"
    : gateOpen() ? "The gate is open. Head north!"
    : `Villagers met: ${metCount()} / ${npcs.length}`;
}
function toast(text, seconds = 3) {
  $("toast").textContent = text;
  $("toast").hidden = false;
  toastTime = seconds;
}
function save() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(npcs.filter((n) => n.met).map((n) => n.name)));
}
function load() {
  let names = [];
  try { names = JSON.parse(localStorage.getItem(SAVE_KEY)) || []; } catch { /* bad save */ }
  npcs.forEach((n) => { n.met = names.includes(n.name); n.mark.visible = !n.met; });
}

function say(speaker, lines, done) {
  talk = { lines, i: 0, done };
  mode = "talk";
  keys.clear();
  player.charge = 0;
  sound.talk();
  $("speaker").textContent = speaker;
  $("line").textContent = lines[0];
  $("dialogue").hidden = false;
  $("prompt").hidden = true;
}
function advance() {
  if (!talk) return;
  talk.i += 1;
  sound.talk();
  if (talk.i < talk.lines.length) {
    $("line").textContent = talk.lines[talk.i];
    return;
  }
  const done = talk.done;
  talk = null;
  $("dialogue").hidden = true;
  mode = "play";
  if (done) done();
}

const nearestNpc = () => npcs.find((n) => Math.hypot(n.pos[0] - player.pos.x, n.pos[1] - player.pos.z) < 2.2);
function talkTo(npc) {
  npc.rig.root.rotation.y = Math.atan2(player.pos.x - npc.pos[0], player.pos.z - npc.pos[1]);
  say(`${npc.name}, ${npc.role}`, npc.lines, () => {
    if (npc.met) return;
    npc.met = true;
    npc.mark.visible = false;
    save();
    drawQuest();
    if (gateOpen()) {
      toast("The northern gate rumbles open...", 4);
      sound.gate();
    }
  });
}

function showScreen(text, button, showControls = false) {
  $("screen-text").textContent = text;
  $("start").textContent = button;
  $("controls").hidden = !showControls;
  $("reset").hidden = metCount() === 0;
  $("screen").hidden = false;
}

function resetBoss() {
  Object.assign(boss, { hp: BOSS_HP, state: "wait", t: 0, attack: null, hits: 0, strikes: 0, cooldown: 1.2, phase: 1, yaw: 0 });
  boss.pos.set(ARENA.x, 0, ARENA.z - 5);
  boss.rig.body.rotation.set(0, 0, 0);
  boss.rig.body.position.y = 0;
  flash(0);
  shuttles.splice(0).forEach((s) => scene.remove(s.mesh));
  fightOn = false;
  $("bossbar").hidden = true;
  $("bossbar").querySelector("i").style.width = "100%";
}
function respawn(z) {
  Object.assign(player, { hp: MAX_HP, state: "free", t: 0, vy: 0, charge: 0, invuln: 1, shieldTime: -1 });
  player.pos.set(0, 0, z);
  player.yaw = camYaw = Math.PI;
  lockOn = false;
  player.rig.body.rotation.set(0, 0, 0);
  drawHearts();
  drawQuest();
}

function start() {
  unlockAudio();
  $("screen").hidden = true;
  $("hud").hidden = false;
  if (mode === "dead") { resetBoss(); respawn(GATE_Z + 4); }
  if (mode === "won") { resetBoss(); respawn(18); }
  mode = "play";
  canvas.focus();
}

// ================= input =================
const keys = new Set();
const stick = { x: 0, y: 0 };

function press(act) {
  if (mode === "talk") return advance();
  if (mode !== "play") return;
  if (act === "talk") {
    const n = nearestNpc();
    if (n && !fightOn) talkTo(n);
  }
  if (act === "lock") {
    lockOn = fightOn && !lockOn;
    if (!fightOn) camYaw = player.yaw; // recentre the camera
    else sound.talk();
  }
  const p = player;
  if (act === "attack") {
    if (p.state === "attack" && p.combo < 2) p.queued = true;
    else if (p.state === "free") {
      if (p.pos.y > 0.05) { p.state = "jumpAttack"; p.vy = 2; }
      else { p.state = "attack"; p.combo = 0; }
      p.t = 0; p.hit = false; faceTarget();
      if (p.state === "attack") swingEffect(0);
      else sound.swing(2);
    }
  }
  if (act === "jump" && p.state === "free" && p.pos.y === 0) {
    p.vy = 8.5; sound.jump();
    fx.ring(p.pos, 0.9, 0xffffff, 0.25);
  }
  if (act === "roll" && (p.state === "free" || p.state === "attack") && p.pos.y === 0) {
    const m = moveInput();
    if (m.lengthSq() > 0.01) p.yaw = Math.atan2(m.x, m.z);
    p.state = "roll"; p.t = 0; p.charge = 0;
    sound.roll();
    fx.burst(above(p.pos, 0.15), 0xe8d9b0, { count: 8, speed: 2.5, size: 0.18, life: 0.35, gravity: 2 });
  }
}
function release(act) {
  if (act !== "attack") return;
  const p = player;
  if (p.charge >= 0.8 && p.state === "free" && p.pos.y === 0) {
    p.state = "spin"; p.t = 0; p.hit = false;
    fx.ring(p.pos, 3.4, 0x6fc3ff);
    fx.slash(p.pos, p.yaw, { radius: 3, color: 0x9fdcff, life: 0.4, dir: -5 });
    fx.slash(p.pos, p.yaw + Math.PI, { radius: 3, color: 0x9fdcff, life: 0.4, dir: -5 });
    sound.spin();
  }
  p.charge = 0;
}

const TAPS = ["attack", "jump", "roll", "talk", "lock"];
window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey) return;
  if (mode === "title" || mode === "dead" || mode === "won") return;
  if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
  const code = normalise(e.code);
  const action = actionFor(code);
  if (mode === "talk") {
    if (!e.repeat && (action === "talk" || action === "jump" || code === "Enter")) advance();
    return;
  }
  keys.add(code);
  if (!e.repeat && TAPS.includes(action)) press(action);
  else if (!e.repeat && code === "Enter") press("talk");
});
window.addEventListener("keyup", (e) => {
  const code = normalise(e.code);
  keys.delete(code);
  if (actionFor(code)) release(actionFor(code));
});
window.addEventListener("blur", () => { keys.clear(); player.charge = 0; });

let drag = null;
canvas.tabIndex = 0;
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("pointerdown", (e) => {
  if (e.button === 2) return keys.add("Mouse2");
  drag = { id: e.pointerId, x: e.clientX, moved: 0, mouse: e.pointerType === "mouse" };
  if (drag.mouse) { keys.add("Mouse0"); }
});
window.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  drag.x = e.clientX;
  drag.moved += Math.abs(dx);
  if (drag.moved > 6 && !lockOn) camYaw -= dx * 0.008;
});
window.addEventListener("pointerup", (e) => {
  if (e.button === 2) return keys.delete("Mouse2");
  if (!drag || e.pointerId !== drag.id) return;
  keys.delete("Mouse0");
  if (drag.mouse && drag.moved <= 6 && mode === "play") {
    const charged = player.charge >= 0.8;
    if (charged) release("attack");
    else { player.charge = 0; press("attack"); }
  } else player.charge = 0;
  drag = null;
});

$("dialogue").addEventListener("click", advance);
$("start").addEventListener("click", (e) => { e.target.blur(); start(); });
$("reset").addEventListener("click", () => { localStorage.removeItem(SAVE_KEY); location.reload(); });
let muted = false;
$("mute").addEventListener("click", (e) => {
  muted = !muted;
  setMuted(muted);
  e.target.textContent = `Sound: ${muted ? "off" : "on"}`;
  e.target.blur();
});

if (window.matchMedia("(pointer: coarse)").matches) {
  $("touch").hidden = false;
  const base = $("stick");
  const knob = base.querySelector("i");
  let id = null;
  const move = (e) => {
    const r = base.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / 45;
    let y = (e.clientY - r.top - r.height / 2) / 45;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    stick.x = x; stick.y = y;
    knob.style.translate = `${x * 35}px ${y * 35}px`;
  };
  const end = () => { id = null; stick.x = stick.y = 0; knob.style.translate = "0 0"; };
  base.addEventListener("pointerdown", (e) => { id = e.pointerId; base.setPointerCapture(id); move(e); });
  base.addEventListener("pointermove", (e) => { if (e.pointerId === id) move(e); });
  base.addEventListener("pointerup", end);
  base.addEventListener("pointercancel", end);
  document.querySelectorAll("#buttons button").forEach((b) => {
    const act = b.dataset.act;
    const up = () => { keys.delete(`touch-${act}`); release(act); };
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); keys.add(`touch-${act}`); press(act); });
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
  });
}

const forwardOf = (yaw) => new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
const SPARE = { forward: "ArrowUp", back: "ArrowDown" }; // arrows also walk
const held = (action) => keys.has(binds[action]) || keys.has(`touch-${action}`)
  || (SPARE[action] && !actionFor(SPARE[action]) && keys.has(SPARE[action]));

function moveInput() {
  const f = (held("forward") ? 1 : 0) - (held("back") ? 1 : 0) - stick.y;
  const r = (held("right") ? 1 : 0) - (held("left") ? 1 : 0) + stick.x;
  const v = forwardOf(camYaw).multiplyScalar(f);
  v.x -= Math.cos(camYaw) * r;
  v.z += Math.sin(camYaw) * r;
  return v.lengthSq() > 1 ? v.normalize() : v;
}

function faceTarget() {
  if (lockOn) player.yaw = Math.atan2(boss.pos.x - player.pos.x, boss.pos.z - player.pos.z);
}

// ================= combat =================
const SWINGS = [
  { len: 0.32, hit: 0.14, dmg: 8 },
  { len: 0.32, hit: 0.14, dmg: 8 },
  { len: 0.5, hit: 0.24, dmg: 14 },
];

function inReach(from, yaw, target, reach, arc) {
  const dx = target.x - from.x;
  const dz = target.z - from.z;
  const d = Math.hypot(dx, dz);
  return d < reach && (arc >= Math.PI || d < 0.8 || Math.abs(angleDiff(Math.atan2(dx, dz), yaw)) < arc);
}

function swingEffect(combo) {
  const p = player;
  sound.swing(combo);
  if (combo === 2) fx.slash(p.pos, p.yaw, { radius: 2.1, color: 0xfff2a8, vertical: true });
  else fx.slash(p.pos, p.yaw, { radius: 2, dir: combo === 0 ? -1 : 1 });
}

let dummyWobble = 0;
function strike(dmg, reach, arc, unblockable = false) {
  if (inReach(player.pos, player.yaw, dummy.position, reach, arc)) {
    dummyWobble = 0.5;
    sound.thud();
    fx.burst(above(dummy.position, 1.5), 0xd8b877, { count: 8, speed: 4 });
  }
  for (const s of shuttles) {
    if (!s.back && inReach(player.pos, player.yaw, s.mesh.position, reach + 0.6, Math.max(arc, 1.4))) deflect(s);
  }
  if (fightOn && inReach(player.pos, player.yaw, boss.pos, reach + 0.4, arc)) damageBoss(dmg, unblockable);
}

function deflect(s) {
  s.back = true;
  s.life = 4;
  s.vel.copy(boss.pos).sub(s.mesh.position).setY(0).normalize().multiplyScalar(18);
  sound.smashBack();
  fx.burst(s.mesh.position, 0xfff2a8, { count: 12, speed: 6 });
  hitStop = 0.07;}

function setBoss(state, t = 0) {
  boss.state = state;
  boss.t = t;
  flash(0);
}

function damageBoss(dmg, unblockable = false) {
  if (!fightOn || ["dodge", "roar", "dead"].includes(boss.state)) return;
  const open = boss.state === "recover" || boss.state === "stagger";
  const fromFront = Math.abs(angleDiff(Math.atan2(player.pos.x - boss.pos.x, player.pos.z - boss.pos.z), boss.yaw)) < 1.6;
  const guardChance = [0.65, 0.78, 0.88][boss.phase - 1];
  if (!unblockable && !open && fromFront && Math.random() < guardChance) {
    setBoss("guard");
    player.state = "hurt";
    player.t = 0.1;
    player.pos.addScaledVector(forwardOf(player.yaw), -0.7);
    sound.bossGuard();
    fx.burst(above(boss.pos, 1.6).addScaledVector(forwardOf(boss.yaw), 0.7), 0xffd34d, { count: 9, speed: 5, size: 0.09 });    return;
  }
  boss.hp = Math.max(0, boss.hp - dmg);
  boss.hits += 1;
  $("bossbar").querySelector("i").style.width = `${(boss.hp / BOSS_HP) * 100}%`;
  flash(0x661111);
  setTimeout(() => flash(0), 90);
  sound.hitBoss();
  fx.burst(above(boss.pos, 1.5), 0xffffff, { count: 12, speed: 6 });
  hitStop = 0.06;
  if (boss.hp === 0) return win();
  const phase = boss.hp > BOSS_HP * 0.66 ? 1 : boss.hp > BOSS_HP * 0.33 ? 2 : 3;
  if (phase !== boss.phase) {
    boss.phase = phase;
    boss.hits = 0;
    setBoss("roar");
    sound.roar();
    fx.ring(boss.pos, 5, 0xffa53c, 0.7);
    toast(phase === 2 ? "Andrew: \"Let's play badminton!\"" : "Andrew: \"Okay. No more warm up.\"", 2.5);
  } else if (boss.hits >= 3) {
    boss.hits = 0;
    setBoss("dodge"); // no infinite combos
  }
}

function hurtPlayer(dmg, from, blockable, crush = 0) {
  const p = player;
  if (p.invuln > 0 || p.state === "dead" || (p.state === "roll" && p.t < 0.38)) return;
  const facing = Math.abs(angleDiff(Math.atan2(from.x - p.pos.x, from.z - p.pos.z), p.yaw)) < 1.4;
  const away = p.pos.clone().sub(from).setY(0).normalize();
  if (blockable && p.shieldTime >= 0 && facing) {
    const perfect = p.shieldTime < 0.22;
    p.pos.addScaledVector(away, perfect ? 0.2 : 0.8);
    p.invuln = 0.15;
    const at = shieldPoint();
    if (perfect) {
      sound.parry();
      fx.burst(at, 0xfff7c2, { count: 22, speed: 7, gravity: 4 });
      fx.ring(p.pos, 2, 0xfff2a8, 0.3);
      fx.screenFlash("parry");
      hitStop = 0.1;
    } else if (crush) {
      sound.crack();
      fx.burst(at, 0x6a4fc0, { count: 14, speed: 5, size: 0.14 });
      fx.screenFlash("hurt");
    } else {
      sound.block();
      fx.burst(at, 0xffd34d, { count: 8, speed: 4, size: 0.08, life: 0.25 });
    }
    if (perfect && from === boss.pos) {
      boss.hits = 0;
      setBoss("stagger", -0.3);
      toast("Perfect block!", 1);
    } else if (crush && !perfect) {
      p.hp = Math.max(0, p.hp - crush);
      drawHearts();
      toast("Your shield cracks!", 1);
      if (p.hp === 0) lose();
    }
    return;
  }
  p.hp = Math.max(0, p.hp - dmg);
  p.invuln = 0.8;
  p.charge = 0;
  p.state = "hurt";
  p.t = 0;
  p.pos.addScaledVector(away, 1.1);
  drawHearts();
  sound.hurt();
  fx.burst(above(p.pos, 1.2), 0xe5484d, { count: 12, speed: 5 });
  fx.screenFlash("hurt");
  if (p.hp === 0) lose();
}

function lose() {
  player.state = "dead";
  mode = "dead";
  lockOn = false;
  animatePlayer(0, false, false);
  sound.lose();
  showScreen(`Andrew wins with ${Math.ceil((boss.hp / BOSS_HP) * 100)}% health left. Block on the white flash, roll on the red.`, "Try again");
}

function win() {
  setBoss("dead");
  mode = "won";
  lockOn = false;
  shuttles.splice(0).forEach((s) => scene.remove(s.mesh));
  $("bossbar").hidden = true;
  sound.win();
  fx.burst(above(boss.pos, 2), 0xffc93c, { count: 60, speed: 8, life: 1.4, size: 0.18 });
  showScreen("You beat Andrew! You are the true legend. Now go hire him: asx3@scarletmail.rutgers.edu", "Play again");
}

// attacks the boss can pick
const ATTACKS = {
  slash: { wind: 0.5, hits: 3, gap: 0.36, dmg: 2, reach: 2.9, arc: 1.2, lunge: 4, rest: 0.8, block: true },
  heavy: { wind: 0.85, hits: 1, gap: 0.4, dmg: 4, reach: 3.3, arc: 0.8, lunge: 3, rest: 1.25, block: true, crush: 2 },
  dash: { wind: 0.55, hits: 1, gap: 0.55, dmg: 3, reach: 2.4, arc: 1.3, lunge: 17, rest: 0.85, block: true, crush: 1 },
  spin: { wind: 0.8, hits: 1, gap: 0.45, dmg: 3, reach: 4.6, arc: Math.PI, lunge: 0, rest: 1.1, block: false },
  serve: { wind: 0.7, hits: 3, gap: 0.55, rest: 0.6, block: true },
};

function chooseAttack(dist) {
  const options = dist < 3.6 ? ["slash", "slash", "heavy"] : ["dash", "dash", "heavy"];
  if (boss.phase >= 2) options.push("serve", ...(dist > 4 ? ["serve"] : []));
  if (boss.phase === 3 || (dist < 3.6 && boss.phase === 2)) options.push("spin");
  return options[Math.floor(Math.random() * options.length)];
}

function updateBoss(dt) {
  const b = boss;
  b.t += dt;
  const dx = player.pos.x - b.pos.x;
  const dz = player.pos.z - b.pos.z;
  const dist = Math.hypot(dx, dz);
  const want = Math.atan2(dx, dz);
  const speed = 1 + (b.phase - 1) * 0.16;
  const turn = (rate) => { b.yaw += clamp(angleDiff(want, b.yaw), -rate * dt, rate * dt); };
  let walking = false;

  if (b.state === "idle" || b.state === "guard") {
    turn(8);
    b.cooldown -= dt;
    if (dist > 2.6) {
      b.pos.addScaledVector(forwardOf(want), 3.4 * speed * dt);
      walking = true;
    } else {
      b.pos.x += Math.cos(want) * b.side * 1.8 * dt;
      b.pos.z -= Math.sin(want) * b.side * 1.8 * dt;
      walking = true;
    }
    if (b.state === "guard" && b.t > 0.3) {
      // counter-attack after blocking
      if (Math.random() < 0.35 * b.phase) b.cooldown = 0;
      setBoss("idle");
    }
    if (b.cooldown <= 0) {
      b.attack = chooseAttack(dist);
      b.strikes = 0;
      b.windScale = rand(0.8, 1.35);
      setBoss("wind");
    }
  } else if (b.state === "wind") {
    const a = ATTACKS[b.attack];
    turn(7);
    flash(a.block ? 0x777777 : 0x991111);
    if (b.t >= (a.wind * b.windScale) / speed) {
      setBoss("strike");
      b.hits = 0;
    }
  } else if (b.state === "strike") {
    const a = ATTACKS[b.attack];
    const gap = a.gap / speed;
    const n = Math.floor(b.t / gap);
    if (a.lunge && (b.attack !== "dash" || dist > 1.6)) {
      if (b.attack === "dash" || (b.t % gap) < 0.12) b.pos.addScaledVector(forwardOf(b.yaw), a.lunge * dt);
    }
    if (b.attack !== "dash") turn(3);
    // each swing lands a little after it starts
    if (b.strikes < a.hits && b.t >= b.strikes * gap + gap * 0.45) {
      b.strikes += 1;
      if (b.attack === "serve") spawnShuttle();
      else {
        sound.bossSwing();
        if (b.attack === "spin") {
          fx.ring(b.pos, a.reach, 0xff5555);
          if (dist < a.reach && player.pos.y < 0.9) hurtPlayer(a.dmg, b.pos, false);
        } else {
          fx.slash(b.pos, b.yaw, { radius: a.reach, color: 0xffd34d, height: 1.4, vertical: b.attack === "heavy", dir: b.strikes % 2 ? -1 : 1 });
          if (b.attack === "heavy") {
            const at = b.pos.clone().addScaledVector(forwardOf(b.yaw), 2);
            sound.thud();
            fx.ring(at, 1.6, 0xd8c9a0, 0.35);
            fx.burst(above(at, 0.1), 0x9a8a66, { count: 14, speed: 5 });
          }
          if (inReach(b.pos, b.yaw, player.pos, a.reach, a.arc) && player.pos.y < 1.6) {
            hurtPlayer(a.dmg, b.pos, true, a.crush);
          }
        }
      }
    }
    if (b.state === "strike" && n >= a.hits) setBoss("recover");
  } else if (b.state === "recover") {
    if (b.t >= ATTACKS[b.attack].rest / speed) {
      b.cooldown = rand(0.15, 0.7) / b.phase;
      b.side = Math.random() < 0.5 ? -1 : 1;
      b.hits = 0;
      setBoss("idle");
    }
  } else if (b.state === "stagger") {
    if (b.t > 1.5) { b.cooldown = 0.3; setBoss("idle"); }
  } else if (b.state === "dodge") {
    b.pos.addScaledVector(forwardOf(want), -11 * dt);
    if (b.t > 0.35) { b.cooldown = rand(0, 0.25); setBoss("idle"); }
  } else if (b.state === "roar") {
    flash(0x664400);
    if (dist < 3) player.pos.addScaledVector(forwardOf(want), 8 * dt);
    if (b.t > 1.1) { b.cooldown = 0; setBoss("idle"); }
  }

  // stay in the arena and do not overlap the player
  if (dist < 1.1 && player.pos.y < 1) {
    player.pos.x += (dx / (dist || 1)) * (1.1 - dist);
    player.pos.z += (dz / (dist || 1)) * (1.1 - dist);
  }
  keepInArena(b.pos, 0.8);
  animateBoss(dt, walking);
}

function updateShuttles(dt) {
  for (let i = shuttles.length - 1; i >= 0; i--) {
    const s = shuttles[i];
    s.life -= dt;
    s.mesh.position.addScaledVector(s.vel, dt);
    s.mesh.lookAt(s.mesh.position.clone().add(s.vel));
    let gone = s.life <= 0;
    const target = s.back ? boss.pos : player.pos;
    const near = Math.hypot(s.mesh.position.x - target.x, s.mesh.position.z - target.z) < (s.back ? 1 : 0.7);
    if (near && s.back) {
      gone = true;
      boss.hits = 0;
      boss.hp = Math.max(1, boss.hp - 10);
      $("bossbar").querySelector("i").style.width = `${(boss.hp / BOSS_HP) * 100}%`;
      setBoss("stagger", -0.5);
      toast("Smash returned! He's stunned!", 1.2);
      sound.hitBoss();
      fx.burst(s.mesh.position, 0xffffff, { count: 24, speed: 7 });
      hitStop = 0.09;
    } else if (near && player.pos.y < 1.6) {
      const from = s.mesh.position.clone().addScaledVector(s.vel, -0.2);
      hurtPlayer(1, from, true);
      gone = true;
    }
    if (gone) {
      scene.remove(s.mesh);
      shuttles.splice(i, 1);
    }
  }
}

// ================= movement =================
function keepInArena(pos, pad) {
  const dx = pos.x - ARENA.x;
  const dz = pos.z - ARENA.z;
  const d = Math.hypot(dx, dz);
  const max = ARENA.r - pad;
  if (d > max) { pos.x = ARENA.x + (dx / d) * max; pos.z = ARENA.z + (dz / d) * max; }
}

function collide() {
  const p = player.pos;
  if (fightOn) return keepInArena(p, 0.5);
  for (const o of obstacles) {
    const dx = p.x - o.x;
    const dz = p.z - o.z;
    const d = Math.hypot(dx, dz);
    const min = o.r + 0.4;
    if (d < min && d > 0) { p.x = o.x + (dx / d) * min; p.z = o.z + (dz / d) * min; }
  }
  if (p.z > GATE_Z + 0.8) {
    p.x = clamp(p.x, -14, 14);
    p.z = Math.min(p.z, 23);
  } else if (p.z > GATE_Z - 3) {
    // the gateway
    if (!gateOpen()) p.z = Math.max(p.z, GATE_Z + 0.8);
    else p.x = clamp(p.x, -2.4, 2.4);
  } else {
    keepInArena(p, 0.5);
  }
}

function updatePlayer(dt) {
  const p = player;
  p.t += dt;
  p.invuln = Math.max(0, p.invuln - dt);
  const move = moveInput();
  const moving = move.lengthSq() > 0.01;
  const shielding = (held("shield") || keys.has("Mouse2")) && p.state === "free" && p.pos.y === 0;
  p.shieldTime = shielding ? (p.shieldTime < 0 ? 0 : p.shieldTime + dt) : -1;
  if ((held("attack") || keys.has("Mouse0")) && p.state === "free") {
    const before = p.charge;
    p.charge += dt;
    if (before < 0.8 && p.charge >= 0.8) {
      sound.charged();
      fx.burst(above(p.pos, 1.3), 0x6fc3ff, { count: 14, speed: 3, size: 0.1, gravity: 0 });
    }
  }

  let speed = 0;
  if (p.state === "free") {
    speed = shielding ? 2.2 : p.charge > 0.3 ? 3 : 6;
    if (lockOn) faceTarget();
    else if (moving) p.yaw += angleDiff(Math.atan2(move.x, move.z), p.yaw) * Math.min(1, 14 * dt);
    p.pos.addScaledVector(move, speed * dt);
  } else if (p.state === "attack") {
    const s = SWINGS[p.combo];
    if (p.t < s.hit) p.pos.addScaledVector(forwardOf(p.yaw), 2.5 * dt);
    if (!p.hit && p.t >= s.hit) { p.hit = true; strike(s.dmg, 2.2, p.combo === 2 ? 0.9 : 1.3); }
    if (p.t >= s.len) {
      if (p.queued && p.combo < 2) {
        p.combo += 1; p.t = 0; p.hit = false; faceTarget();
        swingEffect(p.combo);
      } else p.state = "free";
      p.queued = false;
    }
  } else if (p.state === "spin") {
    if (!p.hit && p.t >= 0.12) { p.hit = true; strike(22, 3.2, Math.PI, true); }
    if (p.t >= 0.55) p.state = "free";
  } else if (p.state === "jumpAttack") {
    p.pos.addScaledVector(forwardOf(p.yaw), 5 * dt);
    if (!p.hit && p.vy < 0 && p.pos.y < 0.7) { p.hit = true; strike(18, 2.6, 1.3); }
    if (p.pos.y === 0 && p.t > 0.25) p.state = "free";
  } else if (p.state === "roll") {
    p.pos.addScaledVector(forwardOf(p.yaw), 11 * dt);
    if (p.t >= 0.45) p.state = "free";
  } else if (p.state === "hurt") {
    if (p.t >= 0.3) p.state = "free";
  }

  p.vy -= 24 * dt;
  p.pos.y = Math.max(0, p.pos.y + p.vy * dt);
  if (p.pos.y === 0) p.vy = 0;
  collide();
  animatePlayer(dt, moving && speed > 0, shielding);
}

// ================= animation =================
let walk = 0;
function legsWalk(rig, amount) {
  rig.legL.rotation.x = Math.sin(walk) * amount;
  rig.legR.rotation.x = -Math.sin(walk) * amount;
}

// pose the sword arm: swing 0..1 from one side to the other
function slashPose(rig, k, dir) {
  rig.armR.rotation.set(-1.45, dir * (1.5 - 2.8 * k), 0);
  rig.blade.rotation.x = 0;
}
function chopPose(rig, k) {
  rig.armR.rotation.set(-3.0 + 2.4 * k, 0, 0);
  rig.blade.rotation.x = -0.2;
}
function restPose(rig) {
  rig.armR.rotation.set(-0.25, 0, 0.3);
  rig.blade.rotation.x = -2.55;
}

function animatePlayer(dt, walking, shielding) {
  const p = player;
  const r = p.rig;
  walk += dt * 12;
  legsWalk(r, walking ? 0.7 : 0);
  restPose(r);
  r.armL.rotation.set(walking ? Math.sin(walk) * 0.5 : 0, 0, 0);
  r.body.rotation.set(0, 0, 0);
  r.body.position.y = 0;

  if (shielding) r.armL.rotation.set(-0.9, 0.55, 0);
  if (p.state === "attack") {
    const k = clamp(p.t / SWINGS[p.combo].hit, 0, 1);
    if (p.combo === 2) chopPose(r, k);
    else slashPose(r, k, p.combo === 0 ? 1 : -1);
  } else if (p.state === "spin") {
    slashPose(r, 0.5, 1);
    r.body.rotation.y = -clamp(p.t / 0.35, 0, 1) * Math.PI * 2;
  } else if (p.state === "jumpAttack") {
    chopPose(r, p.vy > -1 ? 0 : 1);
  } else if (p.state === "roll") {
    const a = (p.t / 0.45) * Math.PI * 2;
    r.body.rotation.x = a;
    // turn around the middle of the body, not the feet
    r.body.position.set(0, 1 - Math.cos(a), -Math.sin(a));
  } else if (p.state === "dead") {
    r.body.rotation.x = -Math.PI / 2;
    r.body.position.y = 0.3;
  } else if (p.charge > 0.3) {
    slashPose(r, 0, 1);
    r.blade.children[0].material.emissive.setHex(p.charge >= 0.8 ? 0x2277ff : 0);
  }
  if (p.charge < 0.8) r.blade.children[0].material.emissive.setHex(0);

  r.root.position.copy(p.pos);
  r.root.rotation.y = p.yaw;
  r.root.visible = p.invuln <= 0 || p.state === "dead" || Math.floor(p.invuln * 16) % 2 === 0;
}

function animateBoss(dt, walking) {
  const b = boss;
  const r = b.rig;
  legsWalk(r, walking ? 0.6 : 0);
  r.cape.rotation.x = (walking || b.state === "strike" ? 0.45 : 0.1) + Math.sin(walk * 0.5) * 0.08;
  restPose(r);
  r.armL.rotation.set(0, 0, 0);
  r.body.rotation.set(0, 0, 0);
  r.body.position.y = 0;
  const a = ATTACKS[b.attack];

  if (b.state === "guard") {
    r.armR.rotation.set(-1.4, -0.8, 0);
    r.blade.rotation.x = -1.4;
  } else if (b.state === "wind") {
    if (b.attack === "heavy") chopPose(r, 0);
    else if (b.attack === "serve") r.armL.rotation.x = -2.8;
    else slashPose(r, 0, 1);
  } else if (b.state === "strike") {
    const gap = a.gap / (1 + (b.phase - 1) * 0.16);
    const k = clamp((b.t % gap) / (gap * 0.45), 0, 1);
    if (b.attack === "heavy") chopPose(r, k);
    else if (b.attack === "spin") {
      slashPose(r, 0.5, 1);
      r.body.rotation.y = -(b.t / gap) * Math.PI * 2;
    } else slashPose(r, k, b.strikes % 2 === 0 ? -1 : 1);
  } else if (b.state === "recover") {
    r.body.rotation.x = 0.2;
  } else if (b.state === "stagger") {
    r.body.rotation.x = -0.25;
    r.body.rotation.z = Math.sin(b.t * 14) * 0.12;
  } else if (b.state === "roar") {
    r.armR.rotation.set(-3, 0, 0);
    r.armL.rotation.set(-3, 0, 0);
    r.blade.rotation.x = 0;
  }
}

// ================= main loop =================
function beginFight() {
  fightOn = true;
  drawQuest();
  say("ANDREW", BOSS_INTRO, () => {
    $("bossbar").hidden = false;
    boss.state = "idle";
    boss.t = 0;
    lockOn = true;
    toast(`Press ${keyName(binds.lock)} to toggle lock-on`, 2.5);
  });
}

function step(dt) {
  if (toastTime > 0 && (toastTime -= dt) <= 0) $("toast").hidden = true;
  if (mode !== "play" || settings.isOpen) return;

  if (held("camLeft") && !lockOn) camYaw += 2.2 * dt;
  if (held("camRight") && !lockOn) camYaw -= 2.2 * dt;

  updatePlayer(dt);
  if (fightOn && mode === "play") {
    updateShuttles(dt);
    updateBoss(dt);
  }
  boss.rig.root.position.copy(boss.pos);
  boss.rig.root.rotation.y = boss.yaw;

  if (!fightOn && gateOpen() && player.pos.z < ARENA.z + ARENA.r - 2.5) beginFight();

  const near = !fightOn && nearestNpc();
  $("prompt").hidden = !near || mode !== "play";
  if (near) $("prompt").textContent = `${keyName(binds.talk)}: talk to ${near.name}`;
  if (!fightOn && !gateOpen() && player.pos.z < GATE_Z + 2 && toastTime <= 0) {
    toast(`The gate is sealed. ${npcs.length - metCount()} villagers left to meet.`, 2);
  }
}

function render(dt, time) {
  gate.position.y = THREE.MathUtils.lerp(gate.position.y, gateOpen() && !fightOn ? -3.4 : 0, Math.min(1, dt * 2));
  dummyWobble = Math.max(0, dummyWobble - dt);
  dummy.rotation.z = Math.sin(dummyWobble * 30) * dummyWobble * 0.6;
  npcs.forEach((n, i) => {
    n.mark.position.y = 3.45 + Math.sin(time * 4 + i) * 0.1;
    n.rig.body.position.y = Math.sin(time * 2 + i) * 0.03;
  });
  fx.update(dt);
  player.rig.root.position.copy(player.pos);
  player.rig.root.rotation.y = player.yaw;
  boss.rig.root.position.copy(boss.pos);
  boss.rig.root.rotation.y = boss.yaw;
  bossTag.visible = fightOn;

  if (lockOn && fightOn) {
    const want = Math.atan2(boss.pos.x - player.pos.x, boss.pos.z - player.pos.z);
    camYaw += angleDiff(want, camYaw) * Math.min(1, 8 * dt);
  }
  const dist = fightOn ? 8.5 : 7.5;
  const target = player.pos.clone().addScaledVector(forwardOf(camYaw), -dist);
  target.y = player.pos.y * 0.5 + (fightOn ? 5 : 4);
  camera.position.lerp(target, Math.min(1, dt * 10));
  camera.lookAt(player.pos.x, player.pos.y * 0.5 + 1.4, player.pos.z);

  sun.position.set(player.pos.x + 8, 16, player.pos.z + 6);
  sun.target.position.copy(player.pos);
  renderer.render(scene, camera);
}

function drawControls() {
  const k = (id) => `<kbd>${keyName(binds[id])}</kbd>`;
  $("controls").innerHTML = [
    `${k("forward")} ${k("left")} ${k("back")} ${k("right")} move`,
    `<kbd>drag</kbd> or ${k("camLeft")} ${k("camRight")} camera`,
    `${k("attack")} or <kbd>click</kbd> slash, 3-hit combo`,
    `hold ${k("attack")} then release: spin attack`,
    `${k("jump")} jump, then slash to jump attack`,
    `${k("roll")} dodge roll`,
    `${k("shield")} or <kbd>right click</kbd> shield`,
    `${k("lock")} lock on`,
    `${k("talk")} talk`,
  ].map((line) => `<li>${line}</li>`).join("");
  $("continue-hint").textContent = `${keyName(binds.talk)} / ${keyName(binds.jump)} / tap to continue`;
}
const settings = createSettings({
  onOpen: () => { keys.clear(); player.charge = 0; drag = null; },
  onClose: () => canvas.focus(),
  onChange: drawControls,
});
drawControls();

await document.fonts.load("700 44px 'Pixelify Sans'").catch(() => {});

load();
respawn(18);
camera.position.set(0, 4, 25.5);
showScreen("Meet the eight villagers, open the gate, then face Andrew himself.", metCount() ? "Continue" : "Press start", true);

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (hitStop > 0) hitStop -= dt;
  else step(dt);
  render(settings.isOpen ? 0 : dt, now / 1000);
});

// used by automated tests only
if (location.hash === "#test") {
  window.__legend = {
    player, boss, npcs, keys, press, release, start, advance, step, talkTo,
    get mode() { return mode; },
    get fightOn() { return fightOn; },
  };
}
