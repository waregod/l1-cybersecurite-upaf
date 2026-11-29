const V = "cybersec-v6";
const SHELL = [
  "./",
  "index.html",
  "accueil.html",
  "style/accueil.css",
  "script/accueil.js",
  "espace-etudiant.html",
  "style/espace-etudiant.css",
  "script/student-access.js",
  "script/espace-etudiant.js",
  "communaute.html",
  "script/communaute.js",
  "emploi-du-temps.html",
  "style/emploi-du-temps.css",
  "script/emploi-du-temps.js",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith("admin.html")) return;
  e.respondWith(
    fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })
      .catch(() => caches.match(r).then(m => m || caches.match("accueil.html")))
  );
});
