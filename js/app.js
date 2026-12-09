/* =========================================
   Breathe — základní JavaScript (první verze)
   Loading screen připraven pro animaci loga.
   ========================================= */

(function () {
  const loadingScreen = document.getElementById("loading-screen");
  const app = document.getElementById("app");
  const logoAnim = document.getElementById("logo-anim");

  // Minimální doba zobrazení loadingu, aby stihla proběhnout animace loga
  const MIN_LOAD_TIME = 1800; // ms

  function hideLoading() {
    loadingScreen.classList.add("fade-out");

    // Po dofadení overlayu odhalit hlavní stránku
    setTimeout(() => {
      loadingScreen.style.display = "none";
      app.classList.remove("hidden");
      app.style.display = "flex"; // zajistí flex layout pro .app
    }, 400);
  }

  // Počkáme na načtení obrázků v loadingu a minimální čas
  function init() {
    const images = [
      "Media/Main_logo.png",
      "Media/Main_logo_type.png",
      "Media/Main_icon.png"
    ];

    let loaded = 0;
    const total = images.length;

    function checkReady() {
      loaded++;
      if (loaded >= total) {
        startTimer();
      }
    }

    images.forEach((src) => {
      const img = new Image();
      img.onload = checkReady;
      img.onerror = checkReady; // i při chybě pokračujeme dál
      img.src = src;
    });

    function startTimer() {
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
    }
  }

  // Spustit po načtení DOM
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
      // Placeholder pro budoucí timer
      alert("Tady brzy spustíš svou první pauzu a vyroste ti první strom. 🌲");
    });
  }

  if (exploreBtn) {
    exploreBtn.addEventListener("click", (e) => {
      e.preventDefault();
      alert("Les je zatím prázdný, ale brzy tady bude tvůj vlastní biome. 🌿");
    });
  }

  // Exponovat pro budoucí moduly (timery, biome, atd.)
  window.Breathe = {
    version: "0.1.0",
    ready: true
  };
})();
