const $ = (selector) => document.querySelector(selector);
const form = $("#student-form");
const message = $("#student-message");
const content = $("#student-content");
const output = $("#student-resources");
const welcome = $("#student-welcome");

function renderResources(rows) {
  output.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "sub";
    empty.textContent = "Aucune ressource pour le moment.";
    output.append(empty);
    return;
  }

  rows.forEach((resource) => {
    const url = new URL(resource.lien);
    if (url.protocol !== "https:") throw new Error("Invalid resource link");
    const row = document.createElement("div");
    row.className = "res";
    const details = document.createElement("div");
    details.append(document.createTextNode(resource.titre || ""));
    if (resource.matiere) {
      details.append(document.createElement("br"));
      const subject = document.createElement("span");
      subject.textContent = resource.matiere;
      details.append(subject);
    }
    const link = document.createElement("a");
    link.className = "btn ghost";
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Ouvrir";
    row.append(details, link);
    output.append(row);
  });
}

async function showStudentSpace(code) {
  message.className = "msg";
  message.textContent = "Vérification…";
  output.replaceChildren();
  content.hidden = true;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;

  try {
    const name = await window.studentAccess.verify(code);
    if (!name) {
      message.className = "msg e";
      message.textContent = "Code invalide. Vérifie ton code et réessaie.";
      return;
    }
    const rows = await window.studentAccess.rpc("lister_ressources", {
      p_code: code,
    });
    if (!Array.isArray(rows)) throw new Error("Invalid resources response");
    renderResources(rows);
    welcome.textContent = "Bienvenue, " + name + ".";
    content.hidden = false;
    form.hidden = true;
    message.className = "msg g";
    message.textContent = "Accès étudiant vérifié.";
  } catch (error) {
    output.replaceChildren();
    message.className = "msg e";
    message.textContent =
      "Chargement impossible. Vérifie ta connexion et réessaie.";
  } finally {
    button.disabled = false;
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  showStudentSpace(form.elements.code.value.trim());
});

$("#student-lock").addEventListener("click", () => {
  window.studentAccess.clear();
  output.replaceChildren();
  form.reset();
  form.hidden = false;
  content.hidden = true;
  message.className = "msg";
  message.textContent = "Accès verrouillé. Entre ton code pour continuer.";
  $("#student-code").focus();
});

const savedCode = window.studentAccess.getCode();
if (savedCode) {
  form.elements.code.value = savedCode;
  showStudentSpace(savedCode);
}
