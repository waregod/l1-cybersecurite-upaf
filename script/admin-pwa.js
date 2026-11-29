if ("serviceWorker" in navigator)
  addEventListener("load", () =>
    navigator.serviceWorker
      .register("sw.js")
      .catch((error) =>
        console.error("Impossible d'activer le mode application admin.", error),
      ),
  );
