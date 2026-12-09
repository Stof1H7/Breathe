/* =========================================
   Breathe — loading screen animace loga
   Sekvence: ikona → listy dorostou → text vyjede z prava
   ========================================= */

(function () {
  const loadingScreen = document.getElementById("loading-screen");
  const app = document.getElementById("app");

  // Obrázky nutné pro loading animaci
  const images = ["Media/Main_icon.png", "Media/Main_logo_type.png"];

  // Minimální doba, aby stihly všechny části animace doběhnout
  // (ikona 0.3s → listy do ~1.25s → text do ~1.8s + krátké podržení)
  const MIN_LOAD_TIME = 2400; // ms

  function preload() {
    return Promise.all(
      images.map(
        (src) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = resolve;
            img.onerror = resolve;
            img.src = src;
          })
      )
    );
  }

  function hideLoading() {
    loadingScreen.classList.add("fade-out");

    setTimeout(() => {
      loadingScreen.style.display = "none";
      app.classList.remove("hidden");
      app.style.display = "flex";
    }, 700); // doba dofadení overlayu (odpovídá --transition-slower)
  }

  function init() {
    preload().then(() => {
      const start = Date.now();
      const wait = () => {
        const elapsed = Date.now() - start;
        if (elapsed >= MIN_LOAD_TIME) {
          hideLoading();
        } else {
          setTimeout(wait, 100);
        }
      };
      wait();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // ---------- Základní interakce na home page ----------

  const startPauseBtn = document.getElementById("start-pause");
  const exploreBtn = document.getElementById("explore-forest");

  if (startPauseBtn) {
    startPauseBtn.addEventListener("click", (e) => {
      e.preventDefault();
      alert("Tady brzy spustíš svou první pauzu a vyroste ti první strom. 🌲");
    });
  }

  if (exploreBtn) {
    exploreBtn.addEventListener("click", (e) => {
      e.preventDefault();
      alert("Les je zatím prázdný, ale brzy tady bude tvůj vlastní biome. 🌿");
    });
  }

  window.Breathe = {
    version: "0.1.0",
    ready: true
  };
})();
