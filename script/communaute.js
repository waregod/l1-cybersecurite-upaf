const $ = (selector) => document.querySelector(selector);
const form = $("#community-form");
const message = $("#community-message");
const output = $("#community-links");
const lockButton = $("#community-lock");

async function showCommunities(code) {
  output.replaceChildren();
  message.className = "msg";
  if (!code) {
    message.className = "msg e";
    message.textContent = "Entre ton code d’accès étudiant.";
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  message.textContent = "Vérification…";
  try {
    const name = await window.studentAccess.verify(code);
    if (!name) {
      message.className = "msg e";
      message.textContent = "Code invalide. Vérifie ton code et réessaie.";
      return;
    }

    const links = await window.studentAccess.rpc("lister_communautes", {
      p_code: code,
    });
    if (!Array.isArray(links)) throw new Error("response");

    links.forEach((link) => {
      const url = new URL(link.lien);
      if (url.protocol !== "https:") throw new Error("invalid link");
      const card = document.createElement("article");
      card.className = "community-card";
      const title = document.createElement("h2");
      title.textContent = link.plateforme;
      card.append(title);
      if (link.description) {
        const description = document.createElement("p");
        description.textContent = link.description;
        card.append(description);
      }
      const anchor = document.createElement("a");
      anchor.className = "btn";
      anchor.href = url.href;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.textContent = "Rejoindre le groupe";
      card.append(anchor);
      output.append(card);
    });
    form.hidden = true;
    lockButton.hidden = false;
    message.className = "msg g";
    message.textContent = links.length
      ? "Bienvenue, " + name + ". Voici les groupes disponibles."
      : "Bienvenue, " + name + ". Aucun groupe n’est encore publié.";
  } catch (error) {
    output.replaceChildren();
    message.className = "msg e";
    message.textContent =
      "Chargement impossible. Vérifie ta connexion et réessaie.";
  } finally {
    submitButton.disabled = false;
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  showCommunities(form.elements.code.value.trim());
});

lockButton.addEventListener("click", () => {
  window.studentAccess.clear();
  output.replaceChildren();
  form.reset();
  form.hidden = false;
  lockButton.hidden = true;
  message.className = "msg";
  message.textContent = "Accès verrouillé. Entre ton code pour continuer.";
  form.elements.code.focus();
});

const savedCode = window.studentAccess.getCode();
if (savedCode) {
  form.elements.code.value = savedCode;
  showCommunities(savedCode);
}
