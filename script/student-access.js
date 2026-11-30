(() => {
  const SUPABASE_URL = "https://fpzbkwvuktvtqxyuqtbt.supabase.co";
  const SUPABASE_KEY = "sb_publishable_1lscrZpnuk4By8uiayr0pA_ytTXETqn";
  const STORAGE_KEY = "studentAccessCode";

  async function rpc(name, payload) {
    const response = await fetch(
      SUPABASE_URL + "/rest/v1/rpc/" + encodeURIComponent(name),
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: "Bearer " + SUPABASE_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
    );
    if (!response.ok) throw new Error("Supabase RPC failed: " + name);
    return response.json();
  }

  async function verify(code = sessionStorage.getItem(STORAGE_KEY)) {
    const normalized = String(code || "").trim();
    if (!normalized) return null;
    const name = await rpc("verifier_code", { p_code: normalized });
    if (typeof name !== "string" || !name.trim()) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    sessionStorage.setItem(STORAGE_KEY, normalized);
    return name.trim();
  }

  window.studentAccess = Object.freeze({
    getCode: () => sessionStorage.getItem(STORAGE_KEY) || "",
    verify,
    rpc,
    clear: () => sessionStorage.removeItem(STORAGE_KEY),
  });
})();
