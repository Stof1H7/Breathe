/* =========================================
   Breathe — loading screen animace loga
   Sekvence: ikona → listy dorostou → text vyjede z prava
   ========================================= */

(function () {
  const loadingScreen = document.getElementById("loading-screen");
  const app = document.getElementById("app");

  // Obrázky nutné pro loading animaci (reálné části ikony + nápis)
  const images = [
    "Media/parts/core.png",
    "Media/parts/leaves-left.png",
    "Media/parts/leaves-right.png",
    "Media/Main_logo_type.png"
  ];

  // Minimální doba, aby stihly všechny části animace doběhnout
  // (kmen 0.5s → listy do ~1.3s → nápis přiletí a odtlačí ikonu do ~2.4s + podržení)
  const MIN_LOAD_TIME = 2900; // ms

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
