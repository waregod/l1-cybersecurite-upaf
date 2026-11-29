const CONFIG = {
  FILIERE: "L1 Cybersécurité",
  ECOLE: "UPAF",
  SUPABASE_URL: "https://fpzbkwvuktvtqxyuqtbt.supabase.co",
  SUPABASE_KEY: "sb_publishable_39GIoxLEBIGr3Xexv998Zg_IX8UWgsE",
};

const FORMATIONS = [
  {
    t: "Licence 1",
    d: "Réseaux, systèmes Linux, bases de la programmation et premiers réflexes de sécurité.",
  },
  {
    t: "Licence 2",
    d: "Cryptographie, sécurité web, scripts d’automatisation et travaux pratiques en laboratoire.",
  },
  {
    t: "Licence 3",
    d: "Tests d’intrusion, supervision de sécurité, réponse aux incidents et projet de fin d’études.",
  },
];
const PROJETS = [
  {
    t: "Mini SOC",
    d: "Collecte de logs, détection et alertes sur un tableau de bord.",
    g: "Réseau",
  },
  {
    t: "Outil de pentest ESP32",
    d: "Un boîtier de test d’intrusion Wi-Fi construit sur microcontrôleur.",
    g: "Matériel",
  },
  {
    t: "Cartes de révision",
    d: "Fiches interactives pour réviser réseau, Linux et cryptographie.",
    g: "Web",
  },
  {
    t: "Laboratoire de vulnérabilités",
    d: "Un site volontairement faillible pour s’entraîner à l’attaque web.",
    g: "Web",
  },
];
const EVENTS = [
  {
    d: "À venir",
    t: "Hackathon de la filière",
    p: "Trois jours, des équipes, un défi de sécurité à relever.",
    k: "Hackathon",
  },
  {
    d: "À venir",
    t: "CTF inter-promotions",
    p: "Épreuves de cryptographie, web et forensic, classement en direct.",
    k: "CTF",
  },
];
const DEMO_ANN = [
  { titre: "Les inscriptions au prochain CTF sont ouvertes", texte: "" },
];

const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const ready = CONFIG.SUPABASE_URL && CONFIG.SUPABASE_KEY;

async function api(path, opts = {}) {
  const r = await fetch(CONFIG.SUPABASE_URL + "/rest/v1/" + path, {
    ...opts,
    headers: {
      apikey: CONFIG.SUPABASE_KEY,
      Authorization: "Bearer " + CONFIG.SUPABASE_KEY,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
  if (!r.ok) throw new Error(r.status);
  const txt = await r.text();
  return txt ? JSON.parse(txt) : null;
}

document.title = CONFIG.FILIERE + " · " + CONFIG.ECOLE;
$("#logo").textContent = CONFIG.FILIERE;
$("#foot").textContent =
  CONFIG.FILIERE + " — " + CONFIG.ECOLE + " — " + new Date().getFullYear();

$("#gform").innerHTML = FORMATIONS.map(
  (f) => `<div class="card f"><h3>${esc(f.t)}</h3><p>${esc(f.d)}</p></div>`,
).join("");
$("#gproj").innerHTML = PROJETS.map(
  (p) =>
    `<div class="card"><span class="tag">${esc(p.g)}</span><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p></div>`,
).join("");
function renderEv(list) {
  $("#gev").innerHTML = list.length
    ? list
        .map(
          (e) =>
            `<div class="ev"><div class="d">${esc(e.d)}</div><div><span class="tag r">${esc(e.k)}</span><h3>${esc(e.t)}</h3><p>${esc(e.p)}</p></div></div>`,
        )
        .join("")
    : `<p class="sub">Aucun événement annoncé pour le moment.</p>`;
}
renderEv(EVENTS);
(async () => {
  if (!ready) return;
  try {
    const rows = await api("evenements?select=*&order=date_evt.asc.nullslast");
    renderEv(
      rows.map((r) => ({
        d: r.date_evt
          ? new Date(r.date_evt + "T00:00:00").toLocaleDateString("fr-FR", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })
          : "À venir",
        t: r.titre,
        p: r.description || "",
        k: r.type || "Événement",
      })),
    );
  } catch (e) {}
})();

(async () => {
  let list = DEMO_ANN;
  if (ready) {
    try {
      list = await api(
        "annonces?select=titre,texte&order=cree_le.desc&limit=1",
      );
    } catch (e) {
      list = [];
    }
  }
  if (list && list.length) {
    $("#ann").textContent = "Annonce : " + list[0].titre;
    $("#annwrap").hidden = false;
  }
})();

$("#go").onclick = async () => {
  const code = $("#code").value.trim();
  const m = $("#gmsg"),
    out = $("#res");
  m.className = "msg";
  out.innerHTML = "";
  if (!code) {
    m.className = "msg e";
    m.textContent = "Entre ton code d’accès.";
    return;
  }
  if (!ready) {
    m.className = "msg e";
    m.textContent = "La base de données n’est pas encore connectée.";
    return;
  }
  m.textContent = "Vérification…";
  try {
    const nom = await api("rpc/verifier_code", {
      method: "POST",
      body: JSON.stringify({ p_code: code }),
    });
    if (!nom) {
      m.className = "msg e";
      m.textContent = "Code invalide. Vérifie ton code et réessaie.";
      return;
    }
    sessionStorage.setItem("studentVerified", "1");
    revealCommunautes();
    m.className = "msg g";
    m.textContent = "Bienvenue " + nom + ".";
    const rows = await api("rpc/lister_ressources", {
      method: "POST",
      body: JSON.stringify({ p_code: code }),
    });
    out.innerHTML = rows.length
      ? rows
          .map(
            (r) =>
              `<div class="res"><div>${esc(r.titre)}<br><span>${esc(r.matiere)}</span></div><a class="btn ghost" href="${esc(r.lien)}" target="_blank" rel="noopener">Ouvrir</a></div>`,
          )
          .join("")
      : `<p class="sub">Aucune ressource pour le moment.</p>`;
  } catch (e) {
    m.className = "msg e";
    m.textContent = "Connexion impossible. Réessaie dans un instant.";
  }
};
$("#code").addEventListener("keydown", (e) => {
  if (e.key === "Enter") $("#go").click();
});

function revealCommunautes() {
  $("#communautes-lock").hidden = true;
  $("#communautes-grid").hidden = false;
}

async function verifierCommunautes() {
  const code = $("#communautes-code").value.trim();
  const m = $("#communautes-msg");
  m.className = "msg";
  if (!code) {
    m.className = "msg e";
    m.textContent = "Entre ton code d’accès étudiant.";
    return;
  }
  if (!ready) {
    m.className = "msg e";
    m.textContent = "La base de données n’est pas encore connectée.";
    return;
  }
  m.textContent = "Vérification…";
  try {
    const nom = await api("rpc/verifier_code", {
      method: "POST",
      body: JSON.stringify({ p_code: code }),
    });
    if (!nom) {
      m.className = "msg e";
      m.textContent = "Code invalide. Vérifie ton code et réessaie.";
      return;
    }
    sessionStorage.setItem("studentVerified", "1");
    revealCommunautes();
  } catch (e) {
    m.className = "msg e";
    m.textContent = "Connexion impossible. Réessaie dans un instant.";
  }
}

$("#communautes-go").addEventListener("click", verifierCommunautes);
$("#communautes-code").addEventListener("keydown", (e) => {
  if (e.key === "Enter") verifierCommunautes();
});
if (sessionStorage.getItem("studentVerified") === "1") revealCommunautes();

const standalone =
  matchMedia("(display-mode: standalone)").matches || navigator.standalone;
let dp = null;
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  dp = e;
  if (standalone) return;
  $("#inst").hidden = false;
  $("#inst").innerHTML =
    '<button class="btn ghost" id="ib" type="button">Installer l’application</button>';
  $("#ib").onclick = async () => {
    dp.prompt();
    await dp.userChoice;
    dp = null;
    $("#inst").hidden = true;
  };
});
if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone) {
  $("#inst").hidden = false;
  $("#inst").innerHTML =
    '<p style="font-size:14px">Pour installer l’application sur iPhone : touche Partager, puis « Sur l’écran d’accueil ».</p>';
}
const tabs = [...document.querySelectorAll(".tabbar a")];
const io = new IntersectionObserver(
  (es) =>
    es.forEach((en) => {
      if (en.isIntersecting)
        tabs.forEach((a) =>
          a.classList.toggle("on", a.dataset.s === en.target.id),
        );
    }),
  { rootMargin: "-45% 0px -50% 0px" },
);
document.querySelectorAll("main section[id]").forEach((x) => io.observe(x));
if ("serviceWorker" in navigator)
  addEventListener("load", () =>
    navigator.serviceWorker.register("sw.js").catch(() => {}),
  );
const LINES = [
  ["$ nmap -sV serveur-filiere", ""],
  ["3 services exposés détectés", "bad"],
  ["$ ./audit --web --ssh", ""],
  ["injection SQL trouvée sur /login", "bad"],
  ["$ ./corriger --patch", ""],
  ["requêtes préparées en place", "ok"],
  ["$ ./rescan", ""],
  ["0 faille critique", "ok"],
];
(function type() {
  const log = $("#log");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    log.innerHTML = LINES.map(
      (l) => `<div class="${l[1]}">${esc(l[0])}</div>`,
    ).join("");
    return;
  }
  let i = 0;
  (function next() {
    if (i >= LINES.length) return;
    const d = document.createElement("div");
    d.className = LINES[i][1];
    log.appendChild(d);
    const s = LINES[i][0];
    let c = 0;
    i++;
    const t = setInterval(() => {
      d.textContent = s.slice(0, ++c);
      if (c >= s.length) {
        clearInterval(t);
        setTimeout(next, 380);
      }
    }, 28);
  })();
})();
