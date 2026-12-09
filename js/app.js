/* =========================================
   Breathe — loading loga + časovač nad lesem
   ========================================= */

(function () {
  "use strict";

  /* ---------- Loading screen ---------- */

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
  // (kmen 0.5s → listy do ~1.3s → nápis přiletí 1.4–1.7s → odtlačí ikonu do ~2.05s)
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const MIN_LOAD_TIME = prefersReducedMotion ? 200 : 2500; // ms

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
    // Aplikaci odhalíme už během prolínání overlayu, aby se les plynule
    // vynořil pod mizející bílou plochou.
    app.classList.remove("hidden");
    loadingScreen.classList.add("fade-out");

    setTimeout(() => {
      loadingScreen.style.display = "none";
    }, 700); // doba dofadení overlayu (odpovídá --transition-slower)
  }

  function initLoading() {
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
    document.addEventListener("DOMContentLoaded", initLoading);
  } else {
    initLoading();
  }

  /* ---------- Časovač ---------- */

  const BIOMES = {
    focus: {
      name: "Focus Woods",
      note: "Soustředění",
      minutes: 25
    },
    study: {
      name: "Study Grove",
      note: "Studium",
      minutes: 45
    },
    chill: {
      name: "Chill Glade",
      note: "Relaxace",
      minutes: 10
    }
  };

  const timeEl = document.getElementById("timer-time");
  const biomeEl = document.getElementById("timer-biome");
  const noteEl = document.getElementById("timer-note");
  const progressEl = document.getElementById("timer-progress");
  const toggleBtn = document.getElementById("timer-toggle");
  const resetBtn = document.getElementById("timer-reset");
  const statusEl = document.getElementById("timer-status");
  const tabs = Array.from(document.querySelectorAll(".biome-tab"));

  if (!timeEl || !app) {
    return;
  }

  let currentBiome = "focus";
  let totalMs = BIOMES[currentBiome].minutes * 60 * 1000;
  let remainingMs = totalMs;
  let endAt = 0;
  let running = false;
  let tickId = null;
  let completed = false;

  function formatTime(ms) {
    const totalSeconds = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function render() {
    const shown = completed ? 0 : remainingMs;
    timeEl.textContent = formatTime(shown);

    const progress = totalMs > 0 ? (1 - shown / totalMs) * 100 : 0;
    progressEl.style.width = `${Math.min(100, Math.max(0, progress))}%`;

    app.classList.toggle("is-running", running);
    app.classList.toggle("is-complete", completed);

    toggleBtn.setAttribute(
      "aria-label",
      running ? "Pozastavit časovač" : completed ? "Spustit znovu" : "Spustit časovač"
    );
  }

  function announce(message) {
    if (statusEl) {
      statusEl.textContent = message;
    }
  }

  function stopTicking() {
    if (tickId !== null) {
      clearInterval(tickId);
      tickId = null;
    }
  }

  function finish() {
    running = false;
    completed = true;
    remainingMs = 0;
    stopTicking();
    noteEl.textContent = "Hotovo — dopřej si pauzu";
    render();
    announce("Čas vypršel. Dopřej si pauzu.");
  }

  function tick() {
    remainingMs = Math.max(0, endAt - Date.now());

    if (remainingMs <= 0) {
      finish();
      return;
    }

    render();
  }

  function start() {
    if (running) {
      return;
    }

    if (completed || remainingMs <= 0) {
      completed = false;
      remainingMs = totalMs;
      noteEl.textContent = BIOMES[currentBiome].note;
    }

    running = true;
    endAt = Date.now() + remainingMs;
    stopTicking();
    tickId = setInterval(tick, 200);
    render();
    announce("Časovač spuštěn.");
  }

  function pause() {
    if (!running) {
      return;
    }

    remainingMs = Math.max(0, endAt - Date.now());
    running = false;
    stopTicking();
    render();
    announce("Časovač pozastaven.");
  }

  function reset() {
    running = false;
    completed = false;
    stopTicking();
    totalMs = BIOMES[currentBiome].minutes * 60 * 1000;
    remainingMs = totalMs;
    noteEl.textContent = BIOMES[currentBiome].note;
    render();
    announce("Časovač restartován.");
  }

  function setBiome(key) {
    const biome = BIOMES[key];
    if (!biome || key === currentBiome) {
      return;
    }

    currentBiome = key;
    running = false;
    completed = false;
    stopTicking();
    totalMs = biome.minutes * 60 * 1000;
    remainingMs = totalMs;

    app.dataset.biome = key;
    biomeEl.textContent = biome.name;
    noteEl.textContent = biome.note;

    tabs.forEach((tab) => {
      const active = tab.dataset.biome === key;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-pressed", String(active));
    });

    render();
    announce(`Biom přepnut na ${biome.name}.`);
  }

  toggleBtn.addEventListener("click", () => {
    if (running) {
      pause();
    } else {
      start();
    }
  });

  resetBtn.addEventListener("click", reset);

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => setBiome(tab.dataset.biome));
  });

  // Mezerník ovládá časovač, pokud není fokus na tlačítku nebo odkazu
  document.addEventListener("keydown", (event) => {
    if (event.code !== "Space" || event.repeat) {
      return;
    }

    const target = event.target;
    if (target instanceof HTMLElement) {
      const tag = target.tagName;
      if (tag === "BUTTON" || tag === "A" || tag === "INPUT" || tag === "TEXTAREA") {
        return;
      }
    }

    event.preventDefault();
    if (running) {
      pause();
    } else {
      start();
    }
  });

  render();

  window.Breathe = {
    version: "0.2.0",
    ready: true,
    setBiome
  };
})();
