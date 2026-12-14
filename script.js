// ============ Theme toggle ============
const root = document.documentElement;
const toggle = document.getElementById("theme-toggle");

const savedTheme = localStorage.getItem("theme");
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
if (savedTheme === "dark" || (!savedTheme && prefersDark)) {
  root.setAttribute("data-theme", "dark");
}

toggle.addEventListener("click", () => {
  const isDark = root.getAttribute("data-theme") === "dark";
  if (isDark) {
    root.removeAttribute("data-theme");
    localStorage.setItem("theme", "light");
  } else {
    root.setAttribute("data-theme", "dark");
    localStorage.setItem("theme", "dark");
  }
});

// ============ Scroll reveal ============
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// ============ Active nav link on scroll ============
const sections = document.querySelectorAll("section[id]");
const navLinks = document.querySelectorAll(".nav-links a[href^='#']");

const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navLinks.forEach((link) => {
          link.classList.toggle(
            "active",
            link.getAttribute("href") === `#${entry.target.id}`
          );
        });
      }
    });
  },
  { rootMargin: "-40% 0px -55% 0px" }
);

sections.forEach((section) => sectionObserver.observe(section));

// ============ HUD hearts fill as you scroll ============
const heartBar = document.getElementById("hearts");
const heartShape = "M1 0h5v2h2V0h5v2h2v5h-2v2h-2v2H9v2H5v-2H3V9H1V7h-1V2h1z";
heartBar.innerHTML = `<svg viewBox="0 0 14 13"><path d="${heartShape}"/></svg>`.repeat(5);

function fillHearts() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const progress = max > 0 ? window.scrollY / max : 1;
  [...heartBar.children].forEach((heart, i) => {
    heart.classList.toggle("full", i === 0 || progress >= i / 4 - 0.02);
  });
}
window.addEventListener("scroll", fillHearts, { passive: true });
window.addEventListener("resize", fillHearts);
fillHearts();

// ============ Little hero sprite ============
// Each character is one pixel; "." is transparent.
const palette = {
  k: "#1b1426", h: "#f6cf3a", s: "#f2c29b", r: "#d63c3c",
  b: "#35b3a3", g: "#ffc93c", w: "#ffffff", n: "#9a6a3a",
  m: "#6a4fc0", d: "#2b3566",
};
// the game's hero, fresh out of bed: sleep mask, pajamas, slippers
const body = [
  "......h.........",
  "....hhhhhh......",
  "...hhhhhhhh.....",
  "..mmmmmmmmmm....",
  "..hmgmmmmgmh....",
  "..hsksssskssh...",
  "...ssssssss.....",
  "....ssssss......",
  "...bbbwwbbb.....",
  "..bbbwwwwbbb....",
  "..s.bbwwbbbss...",
  "....bbrrbb......",
  "....dddddd......",
  "....dd..dd......",
  "....ss..ss......",
  "...nnn..nnn.....",
];
const sword = [
  [12, 3, "w"], [12, 4, "w"], [12, 5, "w"], [12, 6, "w"], [12, 7, "w"],
  [12, 8, "w"], [11, 9, "g"], [12, 9, "g"], [13, 9, "g"], [12, 10, "n"], [12, 11, "n"],
];
const px = (x, y, c) => `<rect x="${x}" y="${y}" width="1" height="1" fill="${palette[c]}"/>`;
const bodyPixels = body
  .flatMap((row, y) => [...row].map((c, x) => (c === "." ? "" : px(x, y, c))))
  .join("");

const sprite = document.getElementById("sprite");
sprite.innerHTML = `<svg viewBox="0 0 16 16">${bodyPixels}<g class="sword">${sword
  .map(([x, y, c]) => px(x, y, c))
  .join("")}</g></svg>`;

sprite.addEventListener("click", () => {
  sprite.classList.remove("swing");
  void sprite.offsetWidth; // restart the animation
  sprite.classList.add("swing");
});

// ============ Teleport into the game ============
const warp = document.getElementById("warp");
const warpFlash = document.getElementById("warp-flash");

warp.addEventListener("click", (e) => {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || e.metaKey || e.ctrlKey || e.shiftKey) return; // normal link
  e.preventDefault();
  const box = warp.getBoundingClientRect();
  warpFlash.style.setProperty("--x", `${box.left + box.width / 2}px`);
  warpFlash.style.setProperty("--y", `${box.top + box.height / 2}px`);
  warpFlash.classList.add("on");
  setTimeout(() => (window.location.href = warp.href), 600);
});
// clear the flash when returning with the back button
window.addEventListener("pageshow", () => warpFlash.classList.remove("on"));
