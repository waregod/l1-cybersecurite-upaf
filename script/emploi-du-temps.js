const CONFIG = {
  SUPABASE_URL: "https://fpzbkwvuktvtqxyuqtbt.supabase.co",
  SUPABASE_KEY: "sb_publishable_39GIoxLEBIGr3Xexv998Zg_IX8UWgsE",
};
const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const $ = (selector) => document.querySelector(selector);
const form = $("#schedule-auth");
const message = $("#schedule-message");
const content = $("#schedule-content");
const grid = $("#schedule-grid");
const pad = (value) => String(value).padStart(2, "0");

function currentWeekStart() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-");
}

function weekLabel(weekStart) {
  const monday = new Date(weekStart + "T00:00:00");
  const saturday = new Date(monday);
  saturday.setDate(monday.getDate() + 5);
  const format = (date) =>
    new Intl.DateTimeFormat("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  return "Semaine du " + format(monday) + " au " + format(saturday);
}

function makeSlot(time, entry) {
  const slot = document.createElement("div");
  slot.className = "schedule-slot";
  const timeLabel = document.createElement("span");
  timeLabel.className = "schedule-time";
  timeLabel.textContent = time;
  slot.append(timeLabel);

  const course = document.createElement("p");
  course.textContent = entry ? entry.matiere : "Aucun cours indiqué.";
  slot.append(course);

  if (entry?.salle) {
    const room = document.createElement("p");
    room.className = "schedule-room";
    room.textContent = "Salle : " + entry.salle;
    slot.append(room);
  }
  if (entry?.details) {
    const details = document.createElement("p");
    details.className = "schedule-details";
    details.textContent = entry.details;
    slot.append(details);
  }
  return slot;
}

function renderSchedule(rows, weekStart) {
  const entries = rows.filter((row) => row.jour !== null);
  $("#schedule-period").textContent = weekLabel(weekStart);
  grid.replaceChildren();

  DAYS.forEach((day, index) => {
    const dayNumber = index + 1;
    const card = document.createElement("article");
    card.className = "schedule-day";
    const heading = document.createElement("h2");
    heading.textContent = day;
    card.append(heading);
    const entriesForDay = entries.filter((entry) => entry.jour === dayNumber);
    const morning = entriesForDay.find((entry) => entry.periode === "matin");
    const afternoon = entriesForDay.find(
      (entry) => entry.periode === "apres_midi",
    );
    card.append(makeSlot("08 h – 12 h", morning));
    card.append(makeSlot("13 h – 17 h", afternoon));
    grid.append(card);
  });
  content.hidden = false;
  form.hidden = true;
  message.className = "msg g";
  message.textContent = entries.length
    ? "Code accepté. Voici le planning de la semaine."
    : "Code accepté. Aucun cours n’est encore publié pour cette semaine.";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  grid.replaceChildren();
  content.hidden = true;
  message.className = "msg";
  const code = form.elements.code.value.trim();
  if (!code) {
    message.className = "msg e";
    message.textContent = "Entre ton code d’accès étudiant.";
    return;
  }

  const button = form.querySelector("button[type=submit]");
  const weekStart = currentWeekStart();
  button.disabled = true;
  message.textContent = "Vérification…";
  try {
    const response = await fetch(
      CONFIG.SUPABASE_URL + "/rest/v1/rpc/lister_emploi_du_temps",
      {
        method: "POST",
        headers: {
          apikey: CONFIG.SUPABASE_KEY,
          Authorization: "Bearer " + CONFIG.SUPABASE_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          p_code: code,
          p_semaine: weekStart,
        }),
      },
    );
    if (!response.ok) throw new Error("schedule");
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("response");
    if (!rows.length) {
      message.className = "msg e";
      message.textContent = "Code invalide. Vérifie ton code et réessaie.";
      return;
    }
    renderSchedule(rows, weekStart);
  } catch (error) {
    message.className = "msg e";
    message.textContent =
      "Chargement impossible. Vérifie la connexion et la configuration Supabase.";
  } finally {
    button.disabled = false;
  }
});

$("#schedule-lock").addEventListener("click", () => {
  content.hidden = true;
  grid.replaceChildren();
  form.reset();
  form.hidden = false;
  message.className = "msg";
  message.textContent = "Emploi du temps verrouillé. Entre ton code pour continuer.";
  $("#schedule-code").focus();
});
