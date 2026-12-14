// Key bindings: view them, change them, remembered in this browser.
const STORE = "legend-of-andrew-keys";

export const ACTIONS = [
  ["forward", "Move forward", "KeyW"],
  ["back", "Move back", "KeyS"],
  ["left", "Move left", "KeyA"],
  ["right", "Move right", "KeyD"],
  ["camLeft", "Camera left", "ArrowLeft"],
  ["camRight", "Camera right", "ArrowRight"],
  ["attack", "Sword (hold for spin)", "KeyJ"],
  ["shield", "Shield", "KeyK"],
  ["jump", "Jump", "Space"],
  ["roll", "Dodge roll", "ShiftLeft"],
  ["lock", "Lock on", "KeyL"],
  ["talk", "Talk", "KeyE"],
];
const defaults = () => Object.fromEntries(ACTIONS.map(([id, , code]) => [id, code]));
export const binds = defaults();

try {
  const saved = JSON.parse(localStorage.getItem(STORE)) || {};
  for (const [id] of ACTIONS) if (typeof saved[id] === "string") binds[id] = saved[id];
} catch { /* bad save: keep the defaults */ }

export const normalise = (code) => code.replace(/^(Shift|Alt)Right$/, "$1Left");
export const actionFor = (code) => ACTIONS.find(([id]) => binds[id] === code)?.[0];

const NAMES = { ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", ShiftLeft: "Shift", AltLeft: "Alt", Space: "Space" };
export const keyName = (code) => NAMES[code] || code.replace(/^(Key|Digit)/, "").replace(/^Numpad/, "Num ");

// giving a key that is already in use swaps the two actions
export function rebind(id, code) {
  const other = actionFor(code);
  if (other && other !== id) binds[other] = binds[id];
  binds[id] = code;
  localStorage.setItem(STORE, JSON.stringify(binds));
}
export function resetBinds() {
  Object.assign(binds, defaults());
  localStorage.removeItem(STORE);
}

export function createSettings({ onOpen, onClose, onChange }) {
  const panel = document.getElementById("settings");
  const list = document.getElementById("bind-list");
  let waiting = null; // action waiting for a key

  function draw() {
    list.innerHTML = "";
    for (const [id, label] of ACTIONS) {
      const row = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = label;
      const key = document.createElement("button");
      key.type = "button";
      key.dataset.action = id;
      key.textContent = waiting === id ? "Press a key..." : keyName(binds[id]);
      key.classList.toggle("waiting", waiting === id);
      key.addEventListener("click", () => { waiting = id; draw(); });
      row.append(name, key);
      list.append(row);
    }
  }
  function open() {
    waiting = null;
    panel.hidden = false;
    draw();
    onOpen();
  }
  function close() {
    waiting = null;
    panel.hidden = true;
    onClose();
  }

  // capture phase, so the game never sees keys typed into this panel
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey) return;
    if (panel.hidden) {
      if (e.code === "Escape") open();
      return;
    }
    e.stopImmediatePropagation();
    if (e.code === "Tab") return;
    e.preventDefault();
    if (e.code === "Escape") {
      if (waiting) { waiting = null; draw(); } else close();
      return;
    }
    if (!waiting || e.repeat) return;
    rebind(waiting, normalise(e.code));
    waiting = null;
    draw();
    onChange();
  }, true);

  document.getElementById("open-settings").addEventListener("click", (e) => { e.target.blur(); open(); });
  document.getElementById("close-settings").addEventListener("click", close);
  document.getElementById("reset-binds").addEventListener("click", () => {
    resetBinds();
    waiting = null;
    draw();
    onChange();
  });
  return { open, close, get isOpen() { return !panel.hidden; } };
}
