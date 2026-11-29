const CONFIG = {
  SUPABASE_URL: "https://fpzbkwvuktvtqxyuqtbt.supabase.co",
  SUPABASE_KEY: "sb_publishable_39GIoxLEBIr3Xexv998Zg_IX8UWgsE",
};
const $ = (selector) => document.querySelector(selector);
const form = $("#community-form");
const message = $("#community-message");
const output = $("#community-links");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  output.replaceChildren();
  message.className = "msg";
  const code = form.elements.code.value.trim();
  if (!code) {
    message.className = "msg e";
    message.textContent = "Entre ton code d’accès étudiant.";
    return;
  }

  message.textContent = "Vérification…";
  try {
    const response = await fetch(
      CONFIG.SUPABASE_URL + "/rest/v1/rpc/lister_communautes",
      {
        method: "POST",
        headers: {
          apikey: CONFIG.SUPABASE_KEY,
          Authorization: "Bearer " + CONFIG.SUPABASE_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_code: code }),
      },
    );
    if (!response.ok) throw new Error("verification");
    const links = await response.json();
    if (!Array.isArray(links)) throw new Error("response");
    if (!links.length) {
      message.className = "msg e";
      message.textContent =
        "Code invalide ou aucun groupe disponible. Vérifie ton code et réessaie.";
      return;
    }

    links.forEach((link) => {
      const url = new URL(link.lien);
      if (url.protocol !== "https:") return;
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
    if (!output.childElementCount) throw new Error("links");
    message.className = "msg g";
    message.textContent = "Code accepté. Voici les groupes disponibles.";
    form.hidden = true;
  } catch (error) {
    output.replaceChildren();
    message.className = "msg e";
    message.textContent =
      "Vérification impossible. La base de données est peut-être en cours de configuration.";
  }
});
