if ("serviceWorker" in navigator)
  addEventListener("load", () =>
    navigator.serviceWorker.register("sw.js").catch(() => {}),
  );
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const btn = document.getElementById("enter");

const cv = document.getElementById("rain"),
  cx = cv.getContext("2d");
const CH = "01アイウエオカキクケコサシスセソ<>/{}#$%".split("");
let cols = [],
  fs = 16;
function size() {
  cv.width = innerWidth;
  cv.height = innerHeight;
  cols = Array.from(
    { length: Math.ceil(cv.width / fs) },
    () => (Math.random() * cv.height) / fs,
  );
}
size();
addEventListener("resize", size);
function draw() {
  cx.fillStyle = "rgba(11,7,9,.12)";
  cx.fillRect(0, 0, cv.width, cv.height);
  cx.font = fs + "px monospace";
  cols.forEach((y, i) => {
    cx.fillStyle = Math.random() < 0.08 ? "#2fd36b" : "#d8232a";
    cx.fillText(CH[Math.floor(Math.random() * CH.length)], i * fs, y * fs);
    cols[i] = y * fs > cv.height && Math.random() > 0.975 ? 0 : y + 1;
  });
}
if (reduce) {
  for (let k = 0; k < 40; k++) draw();
} else {
  setInterval(draw, 60);
}

const L = [
  ["Initialisation du système", "OK"],
  ["Chargement de l’espace étudiants", "OK"],
  ["Accès à la promotion L1", "OK"],
];
const boot = document.getElementById("boot");
function show() {
  btn.classList.add("on");
  btn.focus({ preventScroll: true });
}
if (reduce) {
  boot.innerHTML = L.map(
    (l) => `[ <span class="ok">${l[1]}</span> ] ${l[0]}`,
  ).join("<br>");
  show();
} else {
  let i = 0;
  (function next() {
    if (i >= L.length) {
      setTimeout(show, 250);
      return;
    }
    const row = document.createElement("div");
    boot.appendChild(row);
    const s = L[i][0];
    let c = 0;
    const ok = L[i][1];
    i++;
    const t = setInterval(() => {
      row.textContent = "[ .. ] " + s.slice(0, ++c);
      if (c >= s.length) {
        clearInterval(t);
        row.innerHTML = `[ <span class="ok">${ok}</span> ] ${s}`;
        setTimeout(next, 260);
      }
    }, 24);
  })();
}
