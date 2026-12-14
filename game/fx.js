// Sound and visual effects. Every sound is synthesised here, no audio files.
import * as THREE from "three";

// ---------------- sound ----------------
let ctx = null;
let noiseBuffer = null;
let muted = false;

export function unlockAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
}
export const setMuted = (value) => { muted = value; };

function envelope(volume, length, delay) {
  const gain = ctx.createGain();
  const at = ctx.currentTime + delay;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(ctx.destination);
  return { gain, at };
}
function tone(freq, length, { to = freq, type = "sine", volume = 0.08, delay = 0 } = {}) {
  if (muted || !ctx) return;
  const { gain, at } = envelope(volume, length, delay);
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  osc.connect(gain);
  osc.start(at);
  osc.stop(at + length + 0.02);
}
function noise(length, freq, { to = freq, type = "bandpass", q = 1, volume = 0.15, delay = 0 } = {}) {
  if (muted || !ctx) return;
  const { gain, at } = envelope(volume, length, delay);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + length);
  src.connect(filter).connect(gain);
  src.start(at);
  src.stop(at + length + 0.02);
}
// a struck piece of metal: a few clashing high partials that ring out
function clang(base, length, volume) {
  [1, 1.47, 2.09, 2.76].forEach((ratio, i) =>
    tone(base * ratio, length / (1 + i * 0.3), { type: "triangle", volume: volume / (1 + i * 0.4) }));
  noise(0.04, 5000, { type: "highpass", volume: volume * 1.5 });
}

export const sound = {
  swing: (step = 0) => noise(0.16, 500 + step * 150, { to: 2600 + step * 400, q: 2, volume: 0.12 }),
  bossSwing: () => noise(0.22, 220, { to: 1100, q: 2, volume: 0.18 }),
  spin: () => { noise(0.45, 300, { to: 3200, q: 3, volume: 0.2 }); tone(300, 0.45, { to: 900, volume: 0.04 }); },
  charged: () => [880, 1320, 1760].forEach((f, i) => tone(f, 0.18, { delay: i * 0.06, volume: 0.05 })),
  // your shield stopping a blade or a shuttlecock
  block: () => clang(620, 0.25, 0.09),
  parry: () => { clang(980, 0.7, 0.1); tone(1960, 0.5, { volume: 0.05, delay: 0.05 }); },
  crack: () => { clang(280, 0.2, 0.08); noise(0.2, 1800, { to: 300, volume: 0.2 }); },
  bossGuard: () => clang(430, 0.22, 0.08),
  // a body hit is dull and low, nothing like the shield
  hurt: () => { noise(0.18, 500, { to: 120, type: "lowpass", volume: 0.4 }); tone(240, 0.3, { to: 70, type: "sawtooth", volume: 0.07 }); },
  hitBoss: () => { noise(0.09, 1400, { to: 500, volume: 0.25 }); tone(180, 0.14, { to: 60, volume: 0.18 }); },
  serve: () => { tone(900, 0.07, { to: 420, type: "triangle", volume: 0.12 }); noise(0.03, 2500, { volume: 0.1 }); },
  smashBack: () => { tone(1500, 0.09, { to: 700, type: "triangle", volume: 0.16 }); noise(0.05, 3500, { volume: 0.2 }); },
  thud: () => { tone(120, 0.25, { to: 45, volume: 0.2 }); noise(0.15, 300, { type: "lowpass", volume: 0.2 }); },
  jump: () => tone(260, 0.14, { to: 520, volume: 0.05 }),
  roll: () => noise(0.3, 700, { to: 150, type: "lowpass", volume: 0.18 }),
  talk: () => tone(440 + Math.random() * 220, 0.07, { type: "triangle", volume: 0.06 }),
  gate: () => { noise(1.4, 140, { to: 80, type: "lowpass", volume: 0.5 }); [392, 523, 659].forEach((f, i) => tone(f, 0.3, { delay: 0.5 + i * 0.14, type: "triangle", volume: 0.06 })); },
  roar: () => { tone(90, 0.8, { to: 180, type: "sawtooth", volume: 0.1 }); noise(0.8, 200, { to: 900, volume: 0.15 }); },
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, { delay: i * 0.22, type: "triangle", volume: 0.07 })),
  win: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { delay: i * 0.14, type: "triangle", volume: 0.07 })),
};

// ---------------- visuals ----------------
export function createEffects(scene) {
  const live = [];
  const bit = new THREE.BoxGeometry(1, 1, 1);

  function add(mesh, life, update) {
    scene.add(mesh);
    live.push({ mesh, life, age: 0, update });
  }
  const glow = (color, opacity = 1) =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });

  // little cubes flying out of a point
  function burst(pos, color, { count = 10, speed = 5, size = 0.12, life = 0.4, gravity = 12 } = {}) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(bit, glow(color));
      mesh.position.copy(pos);
      mesh.scale.setScalar(size * (0.6 + Math.random() * 0.8));
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5)
        .normalize().multiplyScalar(speed * (0.5 + Math.random()));
      add(mesh, life, (dt, k) => {
        v.y -= gravity * dt;
        mesh.position.addScaledVector(v, dt);
        mesh.rotation.x += dt * 9;
        mesh.material.opacity = 1 - k;
      });
    }
  }

  // the crescent a blade leaves behind. vertical = overhead chop
  function slash(pos, yaw, { radius = 2, color = 0xffffff, dir = 1, vertical = false, height = 1.1, life = 0.18 } = {}) {
    const sweep = Math.PI * 0.85;
    const geo = new THREE.RingGeometry(radius * 0.55, radius, 24, 1, -Math.PI / 2 - sweep / 2, sweep);
    const mesh = new THREE.Mesh(geo, glow(color, 0.75));
    mesh.rotation.x = -Math.PI / 2; // lay flat, open side toward local +z
    const holder = new THREE.Group();
    holder.add(mesh);
    holder.position.set(pos.x, pos.y + height, pos.z);
    holder.rotation.order = "YXZ";
    holder.rotation.y = yaw;
    if (vertical) holder.rotation.z = Math.PI / 2;
    add(holder, life, (dt, k) => {
      mesh.material.opacity = 0.75 * (1 - k);
      holder.scale.setScalar(0.85 + k * 0.25);
      if (!vertical) holder.rotation.y = yaw + dir * (k - 0.5) * 0.9;
    });
  }

  // expanding ring on the ground
  function ring(pos, radius, color, life = 0.4) {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48), glow(color));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, 0.15, pos.z);
    add(mesh, life, (dt, k) => {
      mesh.scale.setScalar(radius * (0.2 + 0.8 * k));
      mesh.material.opacity = 1 - k * k;
    });
  }

  function update(dt) {
    for (let i = live.length - 1; i >= 0; i--) {
      const e = live[i];
      e.age += dt;
      e.update(dt, Math.min(1, e.age / e.life));
      if (e.age < e.life) continue;
      scene.remove(e.mesh);
      e.mesh.traverse((o) => {
        if (!o.isMesh) return;
        o.material.dispose();
        if (o.geometry !== bit) o.geometry.dispose();
      });
      live.splice(i, 1);
    }
  }

  // full screen colour flash (red when hurt, white on a perfect block)
  const veil = document.getElementById("veil");
  function screenFlash(kind) {
    veil.className = "";
    void veil.offsetWidth; // restart the animation
    veil.className = kind;
  }

  return { burst, slash, ring, update, screenFlash };
}
