const CONFIG = {
  SUPABASE_URL: "https://fpzbkwvuktvtqxyuqtbt.supabase.co",
  SUPABASE_KEY: "sb_publishable_39GIoxLEBIGr3Xexv998Zg_IX8UWgsE",
};
const U = CONFIG.SUPABASE_URL,
  K = CONFIG.SUPABASE_KEY;
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const say = (el, t, c = "") => {
  el.className = "msg " + c;
  el.textContent = t;
};
let tok = sessionStorage.getItem("tok") || "";
const edit = {};

async function api(path, opts = {}) {
  const r = await fetch(U + "/rest/v1/" + path, {
    ...opts,
    headers: {
      apikey: K,
      Authorization: "Bearer " + tok,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
  if (r.status === 401) {
    logout("Session expirée. Reconnecte-toi.");
    throw new Error("401");
  }
  if (!r.ok) throw new Error(await r.text());
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
function logout(m) {
  tok = "";
  sessionStorage.removeItem("tok");
  $("#app").hidden = true;
  $("#login").hidden = false;
  if (m) say($("#lm"), m, "e");
}
async function enter() {
  try {
    const ok = await api("rpc/is_admin", { method: "POST", body: "{}" });
    if (ok !== true) {
      logout("Ce compte n’a pas les droits d’administration.");
      return;
    }
  } catch (e) {
    return;
  }
  $("#login").hidden = true;
  $("#app").hidden = false;
  show("annonces");
}
$("#in").onclick = async () => {
  const m = $("#lm");
  if (!U || !K) {
    say(m, "Renseigne SUPABASE_URL et SUPABASE_KEY dans le fichier.", "e");
    return;
  }
  say(m, "Connexion…");
  try {
    const r = await fetch(U + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { apikey: K, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: $("#em").value.trim(),
        password: $("#pw").value,
      }),
    });
    const d = await r.json();
    if (!r.ok) {
      say(m, "E-mail ou mot de passe incorrect.", "e");
      return;
    }
    tok = d.access_token;
    sessionStorage.setItem("tok", tok);
    $("#pw").value = "";
    say(m, "");
    enter();
  } catch (e) {
    say(m, "Connexion impossible. Réessaie dans un instant.", "e");
  }
};
$("#pw").addEventListener("keydown", (e) => {
  if (e.key === "Enter") $("#in").click();
});
$("#out").onclick = () => logout("");

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  let copied;
  try {
    copied = document.execCommand("copy");
  } finally {
    field.remove();
  }
  if (!copied) throw new Error("Clipboard copy failed");
}

function list(rows, fn, key, canEdit, copyValue = false) {
  if (!rows.length) return `<p class="sub">Rien pour le moment.</p>`;
  return rows
    .map((r) => {
      const [a, b, cls] = fn(r);
      return `<div class="row"><div class="t">${esc(a)}<span class="${cls || ""}">${esc(b)}</span></div><div class="act">${copyValue ? `<button class="btn ghost sm" type="button" data-copy="${esc(b)}" aria-label="Copier le code de ${esc(a)}">Copier</button>` : ""}${canEdit ? `<button class="btn ghost sm" data-e="${esc(r[key])}">Modifier</button>` : ""}<button class="btn ghost sm" data-d="${esc(r[key])}">Supprimer</button></div></div>`;
    })
    .join("");
}
function wire(b, table, key) {
  b.querySelectorAll("[data-copy]").forEach(
    (x) =>
      (x.onclick = async () => {
        try {
          await copyText(x.dataset.copy);
          say($("#m"), "Code copié dans le presse-papiers.", "g");
        } catch (e) {
          say(
            $("#m"),
            "Copie impossible. Sélectionne le code affiché pour le copier.",
            "e",
          );
        }
      }),
  );
  b.querySelectorAll("[data-e]").forEach(
    (x) =>
      (x.onclick = () => {
        edit[table] = x.dataset.e;
        show(table);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }),
  );
  b.querySelectorAll("[data-d]").forEach(
    (x) =>
      (x.onclick = async () => {
        if (!confirm("Supprimer cet élément ? Cette action est définitive."))
          return;
        try {
          await api(
            table + "?" + key + "=eq." + encodeURIComponent(x.dataset.d),
            { method: "DELETE" },
          );
          show(
            { student_codes: "codes", inscriptions: "messages" }[table] ||
              table,
          );
        } catch (e) {
          alert("Suppression impossible.");
        }
      }),
  );
  const c = b.querySelector("#x");
  if (c)
    c.onclick = () => {
      edit[table] = null;
      show(table);
    };
}

const AL = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const gen = () => {
  const a = new Uint32Array(8);
  crypto.getRandomValues(a);
  const s = [...a].map((n) => AL[n % 32]).join("");
  return s.slice(0, 4) + "-" + s.slice(4);
};
const dayNames = {
  1: "Lundi",
  2: "Mardi",
  3: "Mercredi",
  4: "Jeudi",
  5: "Vendredi",
  6: "Samedi",
};
const mondayOf = (value) => {
  const date = new Date(value + "T00:00:00");
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};
const now = new Date();
let selectedScheduleWeek = mondayOf(
  [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-"),
);
let selectedScheduleClass = "A";

const P = {
  async annonces(b) {
    const rows = await api("annonces?select=*&order=cree_le.desc");
    const ed = edit.annonces ? rows.find((r) => r.id == edit.annonces) : null;
    b.innerHTML =
      `<div class="card"><form id="f"><input name="titre" placeholder="Titre de l’annonce" required value="${esc(ed?.titre)}"><textarea name="texte" rows="3" placeholder="Détails (facultatif)">${esc(ed?.texte)}</textarea><div class="btns"><button class="btn">${ed ? "Enregistrer" : "Publier l’annonce"}</button>${ed ? '<button type="button" class="btn ghost" id="x">Annuler</button>' : ""}</div><div class="msg" id="m"></div></form></div>` +
      list(
        rows,
        (r) => [r.titre, new Date(r.cree_le).toLocaleDateString("fr-FR")],
        "id",
        true,
      );
    $("#f").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target,
        body = JSON.stringify({ titre: f.titre.value, texte: f.texte.value });
      try {
        await (ed
          ? api("annonces?id=eq." + ed.id, { method: "PATCH", body })
          : api("annonces", { method: "POST", body }));
        edit.annonces = null;
        show("annonces");
      } catch (err) {
        say($("#m"), "Enregistrement impossible.", "e");
      }
    };
    wire(b, "annonces", "id");
  },
  async ressources(b) {
    const rows = await api("ressources?select=*&order=id.desc");
    const ed = edit.ressources
      ? rows.find((r) => r.id == edit.ressources)
      : null;
    b.innerHTML =
      `<div class="card"><form id="f"><input name="titre" placeholder="Titre du cours" required value="${esc(ed?.titre)}"><input name="matiere" placeholder="Matière" value="${esc(ed?.matiere)}"><input name="lien" type="url" placeholder="Lien (https://…)" value="${esc(ed?.lien)}"><label class="l" for="file">Ou envoie un fichier (PDF, image…)</label><input id="file" name="file" type="file"><div class="btns"><button class="btn">${ed ? "Enregistrer" : "Ajouter la ressource"}</button>${ed ? '<button type="button" class="btn ghost" id="x">Annuler</button>' : ""}</div><div class="msg" id="m"></div></form></div>` +
      list(rows, (r) => [r.titre, r.matiere || "Sans matière"], "id", true);
    $("#f").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target,
        m = $("#m");
      let lien = f.lien.value.trim();
      try {
        const file = f.file.files[0];
        if (file) {
          say(m, "Envoi du fichier…");
          const path =
            Date.now() +
            "-" +
            file.name.normalize("NFD").replace(/[^\w.\-]+/g, "_");
          const r = await fetch(U + "/storage/v1/object/cours/" + path, {
            method: "POST",
            headers: {
              apikey: K,
              Authorization: "Bearer " + tok,
              "Content-Type": file.type || "application/octet-stream",
            },
            body: file,
          });
          if (!r.ok) throw new Error("upload");
          lien = U + "/storage/v1/object/public/cours/" + path;
        }
        if (!lien) {
          say(m, "Ajoute un lien ou un fichier.", "e");
          return;
        }
        const body = JSON.stringify({
          titre: f.titre.value,
          matiere: f.matiere.value,
          lien,
        });
        await (ed
          ? api("ressources?id=eq." + ed.id, { method: "PATCH", body })
          : api("ressources", { method: "POST", body }));
        edit.ressources = null;
        show("ressources");
      } catch (err) {
        say(
          m,
          "Enregistrement impossible. Vérifie le fichier et réessaie.",
          "e",
        );
      }
    };
    wire(b, "ressources", "id");
  },
  async codes(b) {
    const rows = await api("student_codes?select=*&order=nom.asc");
    b.innerHTML =
      `<div class="card"><p class="sub" style="margin-top:0">${rows.length} code(s) actif(s). Colle les noms des étudiants, un par ligne : chacun reçoit un code unique.</p><form id="f"><label class="l" for="new-code-class">Classe attribuée aux nouveaux codes</label><select id="new-code-class" name="classe" required><option value="" selected disabled>Choisir la classe</option><option value="A">Classe A</option><option value="B">Classe B</option></select><textarea name="noms" rows="5" placeholder="Kouassi Aya&#10;Traoré Ibrahim" required></textarea><div class="btns"><button class="btn">Générer les codes</button><button type="button" class="btn ghost" id="csv">Exporter en CSV</button></div><div class="msg" id="m"></div></form></div>` +
      (rows.length
        ? rows
            .map(
              (r) =>
                `<div class="row"><div class="t">${esc(r.nom)}<span class="code">${esc(r.code)}</span><span data-class-label="${esc(r.code)}">Classe ${esc(r.classe || "non attribuée")}</span></div><div class="act"><button class="btn ghost sm" type="button" data-copy="${esc(r.code)}" aria-label="Copier le code de ${esc(r.nom)}">Copier</button><select data-student-class="${esc(r.code)}" aria-label="Classe de ${esc(r.nom)}" required><option value="" disabled${r.classe ? "" : " selected"}>Classe…</option><option value="A"${r.classe === "A" ? " selected" : ""}>Classe A</option><option value="B"${r.classe === "B" ? " selected" : ""}>Classe B</option></select><button class="btn ghost sm" type="button" data-save-class="${esc(r.code)}">Enregistrer</button><button class="btn ghost sm" type="button" data-d="${esc(r.code)}">Supprimer</button></div></div>`,
            )
            .join("")
        : `<p class="sub">Aucun code étudiant pour le moment.</p>`);
    $("#f").onsubmit = async (e) => {
      e.preventDefault();
      const m = $("#m");
      const classe = e.target.classe.value;
      const noms = e.target.noms.value
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      if (classe !== "A" && classe !== "B") {
        say(m, "Choisis la classe des nouveaux codes.", "e");
        return;
      }
      if (!noms.length) {
        say(m, "Entre au moins un nom.", "e");
        return;
      }
      for (let t = 0; t < 3; t++) {
        try {
          await api("student_codes", {
            method: "POST",
            body: JSON.stringify(
              noms.map((nom) => ({ nom, code: gen(), classe })),
            ),
            headers: { Prefer: "return=minimal" },
          });
          show("codes");
          return;
        } catch (err) {
          if (t === 2) say(m, "Génération impossible. Réessaie.", "e");
        }
      }
    };
    $("#csv").onclick = () => {
      const csv =
        "\ufeffnom;code;classe\n" +
        rows
          .map(
            (r) =>
              `"${r.nom.replace(/"/g, '""')}";${r.code};${r.classe || "Non attribuée"}`,
          )
          .join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      a.download = "codes-etudiants.csv";
      a.click();
    };
    wire(b, "student_codes", "code");
    b.querySelectorAll("[data-save-class]").forEach(
      (button) =>
        (button.onclick = async () => {
          const code = button.dataset.saveClass;
          const select = Array.from(
            b.querySelectorAll("[data-student-class]"),
          ).find((field) => field.dataset.studentClass === code);
          if (!select || !["A", "B"].includes(select.value)) {
            say($("#m"), "Choisis la classe à attribuer au code.", "e");
            return;
          }
          button.disabled = true;
          try {
            await api("student_codes?code=eq." + encodeURIComponent(code), {
              method: "PATCH",
              body: JSON.stringify({ classe: select.value }),
            });
            const label = Array.from(
              b.querySelectorAll("[data-class-label]"),
            ).find((field) => field.dataset.classLabel === code);
            if (label) label.textContent = "Classe " + select.value;
            say($("#m"), "Code affecté à la classe " + select.value + ".", "g");
          } catch (error) {
            say($("#m"), "Modification de la classe impossible.", "e");
          } finally {
            button.disabled = false;
          }
        }),
    );
  },
  async liens_communautes(b) {
    const rows = await api("liens_communautes?select=*&order=id.asc");
    const ed = edit.liens_communautes
      ? rows.find((r) => r.id == edit.liens_communautes)
      : null;
    b.innerHTML =
      `<div class="card"><form id="f"><input name="plateforme" placeholder="Nom du groupe (WhatsApp, Discord…)" required value="${esc(ed?.plateforme)}"><input name="description" placeholder="Description (facultatif)" value="${esc(ed?.description)}"><input name="lien" type="url" placeholder="Lien HTTPS d’invitation" required value="${esc(ed?.lien)}"><div class="btns"><button class="btn">${ed ? "Enregistrer" : "Ajouter le groupe"}</button>${ed ? '<button type="button" class="btn ghost" id="x">Annuler</button>' : ""}</div><div class="msg" id="m"></div></form></div>` +
      list(
        rows,
        (r) => [r.plateforme, r.description || r.lien],
        "id",
        true,
      );
    $("#f").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target,
        m = $("#m"),
        lien = f.lien.value.trim();
      let url;
      try {
        url = new URL(lien);
      } catch (err) {
        say(m, "Entre un lien HTTPS valide.", "e");
        return;
      }
      if (url.protocol !== "https:") {
        say(m, "Le lien doit utiliser HTTPS.", "e");
        return;
      }
      const body = JSON.stringify({
        plateforme: f.plateforme.value.trim(),
        description: f.description.value.trim(),
        lien,
      });
      try {
        await (ed
          ? api("liens_communautes?id=eq." + ed.id, { method: "PATCH", body })
          : api("liens_communautes", { method: "POST", body }));
        edit.liens_communautes = null;
        show("liens_communautes");
      } catch (err) {
        say(m, "Enregistrement impossible.", "e");
      }
    };
    wire(b, "liens_communautes", "id");
  },
  async emplois_du_temps(b) {
    let rows = await api(
      "emplois_du_temps?select=*&semaine_debut=eq." +
        encodeURIComponent(selectedScheduleWeek) +
        "&classe=eq." +
        encodeURIComponent(selectedScheduleClass) +
        "&order=jour.asc",
    );
    rows = rows.sort(
      (a, c) =>
        a.jour - c.jour ||
        (a.periode === "matin" ? -1 : 1) -
          (c.periode === "matin" ? -1 : 1),
    );
    const ed = edit.emplois_du_temps
      ? rows.find((r) => r.id == edit.emplois_du_temps)
      : null;
    const dayOptions = Object.entries(dayNames)
      .map(
        ([day, label]) =>
          `<option value="${day}"${Number(ed?.jour) === Number(day) ? " selected" : ""}>${label}</option>`,
      )
      .join("");
    const periods = [
      ["matin", "Matin · 08 h–12 h"],
      ["apres_midi", "Après-midi · 13 h–17 h"],
    ];
    const periodOptions = periods
      .map(
        ([value, label]) =>
          `<option value="${value}"${(ed?.periode || "matin") === value ? " selected" : ""}>${label}</option>`,
      )
      .join("");
    b.innerHTML =
      `<div class="card"><label class="l" for="schedule-class">Classe</label><select id="schedule-class" name="classe"><option value="A"${selectedScheduleClass === "A" ? " selected" : ""}>Classe A</option><option value="B"${selectedScheduleClass === "B" ? " selected" : ""}>Classe B</option></select><label class="l" for="schedule-week">Date de la semaine (du lundi au samedi)</label><input id="schedule-week" name="week" type="date" value="${esc(selectedScheduleWeek)}"><button class="btn" id="apply-schedule-week" type="button">Afficher cette semaine</button><div class="msg" id="week-msg" role="status"></div></div>` +
      `<div class="card"><form id="f"><label class="l" for="schedule-day">Jour</label><select id="schedule-day" name="jour">${dayOptions}</select><label class="l" for="schedule-period">Créneau</label><select id="schedule-period" name="periode">${periodOptions}</select><input name="matiere" placeholder="Cours ou activité" required value="${esc(ed?.matiere)}"><input name="salle" placeholder="Salle (facultatif)" value="${esc(ed?.salle)}"><textarea name="details" rows="2" placeholder="Précisions (facultatif)">${esc(ed?.details)}</textarea><div class="btns"><button class="btn">${ed ? "Enregistrer" : "Ajouter au planning"}</button>${ed ? '<button type="button" class="btn ghost" id="x">Annuler</button>' : ""}</div><div class="msg" id="m"></div></form></div>` +
      list(
        rows,
        (r) => [
          dayNames[r.jour] +
            " · " +
            (r.periode === "matin" ? "08 h–12 h" : "13 h–17 h"),
          r.matiere +
            (r.salle ? " · " + r.salle : "") +
            (r.details ? " · " + r.details : ""),
        ],
        "id",
        true,
      );
    $("#schedule-class").onchange = (event) => {
      selectedScheduleClass = event.target.value;
      edit.emplois_du_temps = null;
      show("emplois_du_temps");
    };
    $("#apply-schedule-week").onclick = () => {
      const week = mondayOf($("#schedule-week").value);
      if (!week) {
        say($("#week-msg"), "Choisis une date pour afficher la semaine.", "e");
        return;
      }
      selectedScheduleWeek = week;
      edit.emplois_du_temps = null;
      show("emplois_du_temps");
    };
    $("#f").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target,
        m = $("#m");
      const body = JSON.stringify({
        semaine_debut: selectedScheduleWeek,
        classe: selectedScheduleClass,
        jour: Number(f.jour.value),
        periode: f.periode.value,
        matiere: f.matiere.value.trim(),
        salle: f.salle.value.trim() || null,
        details: f.details.value.trim() || null,
      });
      try {
        await (ed
          ? api("emplois_du_temps?id=eq." + ed.id, {
              method: "PATCH",
              body,
            })
          : api("emplois_du_temps", { method: "POST", body }));
        edit.emplois_du_temps = null;
        show("emplois_du_temps");
      } catch (err) {
        say(
          m,
          "Enregistrement impossible. Vérifie que le créneau est libre et réessaie.",
          "e",
        );
      }
    };
    wire(b, "emplois_du_temps", "id");
  },
  async evenements(b) {
    const rows = await api(
      "evenements?select=*&order=date_evt.desc.nullsfirst",
    );
    const ed = edit.evenements
      ? rows.find((r) => r.id == edit.evenements)
      : null;
    const types = ["Hackathon", "CTF", "Conférence", "Atelier", "Autre"];
    const opts = types
      .map(
        (t) =>
          `<option${(ed?.type || "Hackathon") === t ? " selected" : ""}>${t}</option>`,
      )
      .join("");
    b.innerHTML =
      `<div class="card"><form id="f"><input name="titre" placeholder="Titre de l’événement" required value="${esc(ed?.titre)}"><label class="l" for="ty">Type</label><select id="ty" name="type">${opts}</select><label class="l" for="dt">Date (laisse vide si elle n’est pas fixée)</label><input id="dt" name="date" type="date" value="${esc(ed?.date_evt)}"><textarea name="description" rows="3" placeholder="Description (lieu, programme, conditions…)">${esc(ed?.description)}</textarea><div class="btns"><button class="btn">${ed ? "Enregistrer" : "Ajouter l’événement"}</button>${ed ? '<button type="button" class="btn ghost" id="x">Annuler</button>' : ""}</div><div class="msg" id="m"></div></form></div>` +
      list(
        rows,
        (r) => [
          r.titre,
          (r.type || "Événement") +
            " · " +
            (r.date_evt
              ? new Date(r.date_evt + "T00:00:00").toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : "date à venir"),
        ],
        "id",
        true,
      );
    $("#f").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      const body = JSON.stringify({
        titre: f.titre.value,
        type: f.type.value,
        date_evt: f.date.value || null,
        description: f.description.value,
      });
      try {
        await (ed
          ? api("evenements?id=eq." + ed.id, { method: "PATCH", body })
          : api("evenements", { method: "POST", body }));
        edit.evenements = null;
        show("evenements");
      } catch (err) {
        say($("#m"), "Enregistrement impossible.", "e");
      }
    };
    wire(b, "evenements", "id");
  },
  async messages(b) {
    const rows = await api("inscriptions?select=*&order=cree_le.desc");
    b.innerHTML =
      `<p class="sub">${rows.length} message(s) reçu(s) par le formulaire de contact.</p>` +
      (rows.length
        ? rows
            .map(
              (r) =>
                `<div class="row"><div class="t">${esc(r.nom)} · <a style="color:var(--red2)" href="mailto:${esc(r.email)}">${esc(r.email)}</a><span>${esc(r.message)}</span><span>${new Date(r.cree_le).toLocaleDateString("fr-FR")}</span></div><div class="act"><button class="btn ghost sm" data-d="${esc(r.id)}">Supprimer</button></div></div>`,
            )
            .join("")
        : "");
    wire(b, "inscriptions", "id");
  },
};
async function show(t) {
  document
    .querySelectorAll(".tab")
    .forEach((x) => x.classList.toggle("on", x.dataset.t === t));
  const b = $("#box");
  b.innerHTML = `<p class="sub">Chargement…</p>`;
  try {
    await P[t](b);
  } catch (e) {
    if (String(e.message) !== "401") {
      console.error(`Erreur de chargement de l’onglet ${t}:`, e);
      if (
        t === "liens_communautes" &&
        /PGRST202|PGRST205/.test(String(e.message))
      ) {
        b.innerHTML = `<p class="msg e">Configuration Supabase manquante. Exécute le fichier community-access.sql dans l’éditeur SQL Supabase, puis réessaie.</p>`;
      } else {
        b.innerHTML = `<p class="msg e">Chargement impossible. Vérifie ta connexion et réessaie.</p>`;
      }
    }
  }
}
document
  .querySelectorAll(".tab")
  .forEach((x) => (x.onclick = () => show(x.dataset.t)));
if (tok) enter();
