/* =========================================
   Breathe — loading + časovač + 3D diorama
   Šachovnice 4×4 → 6×6 → 8×8, mlha, kamera.
   ========================================= */

(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  /* ---------- Herní konstanty ---------- */

  const SIZES = [4, 6, 8];          // šachovnice
  const CAMS = [1, 0.98, 0.96];     // oddálení kamery
  const FOG_BASE = [0.92, 0.91, 0.9];
  const HOLE_ATTRS = ["x", "y", "width", "height"];
  const PREPLANT = 4;

  const SPECIES = window.BreatheFlora.species.map((s) => s.id);
  const SPECIES_NAME = {};
  window.BreatheFlora.species.forEach((s) => (SPECIES_NAME[s.id] = s.name));

  /* ---------- DOM ---------- */

  const app = document.getElementById("app");
  const world = document.getElementById("world");
  const board = document.getElementById("board");
  const boardWrap = document.getElementById("board-wrap");
  const fog = document.getElementById("fog");
  const fogHole = document.getElementById("fog-hole");
  const mistVeil = document.getElementById("mist-veil");
  const hintText = document.getElementById("field-hint-text");
  const completeEl = document.getElementById("field-complete");
  const completeReset = document.getElementById("complete-reset");
  const statusEl = document.getElementById("timer-status");

  let stage = 0;
  let plantedSpecies = new Map(); // "r,c" -> species id
  let bag = [];
  let busy = false;
  let stageComplete = false;
  let resizeTimer = null;
  let fieldGeneration = 0;
  let preplantTimers = [];

  /* ---------- Pomocné ---------- */

  function nValue() { return SIZES[stage]; }
  function capacity() { return SIZES[stage] * SIZES[stage]; }
  function plantedCount() { return plantedSpecies.size; }
  function cellKey(r, c) { return r + "," + c; }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function refillBag() { bag = shuffle(SPECIES); }

  function drawSpecies() {
    if (!bag.length) refillBag();
    return bag.pop();
  }

  function announce(msg) {
    if (statusEl) statusEl.textContent = msg;
    if (hintText) hintText.textContent = msg;
  }

  /* ---------- Fáze / mlha / kamera ---------- */

  function fogOpacity() {
    return FOG_BASE[stage].toFixed(3);
  }

  function setStageVars() {
    app.dataset.stage = String(stage);
    world.style.setProperty("--cam", CAMS[stage]);
    fog.style.setProperty("--fog", fogOpacity());
  }

  /* ---------- Mlha: díra přesně kolem aktuální šachovnice ---------- */

  function holeTarget() {
    const w = world.clientWidth || 1;
    const h = world.clientHeight || 1;
    const bw = boardWrap.offsetWidth || 1;
    const bh = boardWrap.offsetHeight || 1;
    const padX = bw * 0.025;
    const padY = bh * 0.035;
    const left = boardWrap.offsetLeft - bw / 2 - padX;
    const top = boardWrap.offsetTop - bh / 2 - padY;
    return {
      x: (left / w) * 1000,
      y: (top / h) * 1000,
      width: ((bw + padX * 2) / w) * 1000,
      height: ((bh + padY * 2) / h) * 1000
    };
  }

  function closedHoleTarget() {
    const target = holeTarget();
    return {
      x: target.x + target.width / 2,
      y: target.y + target.height / 2,
      width: 0,
      height: 0
    };
  }

  function setFogHole(target, animate, dur) {
    const current = {};
    HOLE_ATTRS.forEach((attr) => {
      const prop = fogHole[attr];
      current[attr] =
        prop && prop.animVal ? prop.animVal.value : parseFloat(fogHole.getAttribute(attr)) || 0;
    });

    fogHole.querySelectorAll("animate").forEach((a) => a.remove());

    if (!animate) {
      HOLE_ATTRS.forEach((attr) => {
        fogHole.setAttribute(attr, Math.max(0, target[attr]).toFixed(2));
      });
      return;
    }

    HOLE_ATTRS.forEach((attr) => {
      const anim = document.createElementNS(SVG_NS, "animate");
      anim.setAttribute("attributeName", attr);
      anim.setAttribute("from", Math.max(0, current[attr]).toFixed(2));
      anim.setAttribute("to", Math.max(0, target[attr]).toFixed(2));
      anim.setAttribute("dur", ((dur || 900) / 1000).toFixed(2) + "s");
      anim.setAttribute("fill", "freeze");
      anim.setAttribute("calcMode", "spline");
      anim.setAttribute("keyTimes", "0;1");
      anim.setAttribute("keySplines", "0.33 1 0.4 1");
      fogHole.appendChild(anim);
    });
  }

  function updateFogHole(animate, dur) {
    setFogHole(holeTarget(), animate, dur);
  }

  function updateHint() {
    if (!hintText) return;
    if (stageComplete) {
      hintText.textContent = "Celá šachovnice je zalesněná";
    } else if (busy) {
      hintText.textContent = "Mlha se rozplývá…";
    } else {
      hintText.textContent = `Klikni na prázdná pole · ${plantedCount()} / ${capacity()}`;
    }
  }

  /* ---------- Šachovnice ---------- */

  function buildBoard(preserve) {
    const n = nValue();
    board.style.setProperty("--n", n);
    board.innerHTML = "";

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cell";
        btn.dataset.r = r;
        btn.dataset.c = c;
        if ((r + c) % 2 === 1) btn.classList.add("is-alt");

        const key = cellKey(r, c);
        if (preserve && plantedSpecies.has(key)) {
          paintCell(btn, plantedSpecies.get(key), false);
        } else {
          btn.classList.add("empty");
          btn.setAttribute("aria-label", `Zasadit strom na políčku ${r + 1}-${c + 1}`);
          const mark = document.createElement("span");
          mark.className = "cell-mark";
          mark.setAttribute("aria-hidden", "true");
          btn.appendChild(mark);
          btn.addEventListener("click", () => plantCell(btn, r, c));
        }
        board.appendChild(btn);
      }
    }
  }

  function paintCell(btn, speciesId, animate) {
    btn.classList.add("planted");
    btn.classList.remove("empty", "is-new");
    btn.disabled = true;
    btn.innerHTML = "";
    btn.setAttribute("aria-label", `${SPECIES_NAME[speciesId] || "Strom"} — zasazeno`);

    const tree = document.createElement("span");
    tree.className = "tree" + (animate ? "" : " is-settled");
    tree.style.setProperty("--delay", (-Math.random() * 7).toFixed(2) + "s");
    tree.innerHTML = window.BreatheFlora.treeSvg(speciesId);
    btn.appendChild(tree);
  }

  function plantCell(btn, r, c, silent) {
    if (busy || stageComplete || plantedSpecies.has(cellKey(r, c))) return;

    const species = drawSpecies();
    plantedSpecies.set(cellKey(r, c), species);
    paintCell(btn, species, true);
    updateHint();

    if (!silent) {
      announce(`${SPECIES_NAME[species]} zasazen. ${plantedCount()} z ${capacity()}.`);
    }

    if (plantedCount() >= capacity()) {
      busy = true;
      setTimeout(finishStage, 650);
    }
  }

  /* ---------- Dokončení fáze / rozšíření ---------- */

  function finishStage() {
    clearPreplantTimers();
    const gen = fieldGeneration;

    if (stage >= SIZES.length - 1) {
      stageComplete = true;
      busy = false;
      completeEl.classList.add("visible");
      completeEl.setAttribute("aria-hidden", "false");
      updateHint();
      return;
    }

    // Mlha se stáhne kolem desky, pod oponou se deska rozšíří
    // a pak se znovu rozevře na nový, větší les.
    busy = true;
    setFogHole(closedHoleTarget(), true, 480);
    mistVeil.classList.add("is-active");

    setTimeout(() => {
      if (gen !== fieldGeneration) return;
      // Staré stromy zůstávají uvnitř nové, větší šachovnice.
      const expanded = new Map();
      plantedSpecies.forEach((sp, key) => {
        const [r, c] = key.split(",").map(Number);
        expanded.set(`${r + 1},${c + 1}`, sp);
      });
      plantedSpecies = expanded;

      stage++;
      setStageVars();
      buildBoard(true);
      updateFogHole(false);

      board.querySelectorAll(".cell.empty").forEach((cell, i) => {
        cell.classList.add("is-new");
        cell.style.setProperty("--i", i);
      });

      updateHint();

      setTimeout(() => {
        if (gen !== fieldGeneration) return;
        mistVeil.classList.remove("is-active");
        setTimeout(() => {
          if (gen !== fieldGeneration) return;
          busy = false;
          updateHint();
        }, 780);
      }, 60);
    }, 560);
  }

  function resetField() {
    fieldGeneration++;
    clearPreplantTimers();
    busy = false;
    stageComplete = false;
    stage = 0;
    plantedSpecies = new Map();
    refillBag();
    mistVeil.classList.remove("is-active");
    completeEl.classList.remove("visible");
    completeEl.setAttribute("aria-hidden", "true");
    setStageVars();
    buildBoard(false);
    updateFogHole(false);
    updateHint();
    preplant();
  }

  function clearPreplantTimers() {
    preplantTimers.forEach((id) => clearTimeout(id));
    preplantTimers = [];
  }

  function preplant() {
    clearPreplantTimers();
    const gen = fieldGeneration;
    const n = nValue();
    const cells = shuffle(Array.from({ length: n * n }, (_, i) => i)).slice(0, PREPLANT);
    cells.forEach((idx, i) => {
      preplantTimers.push(
        setTimeout(() => {
          if (gen !== fieldGeneration) return;
          const r = Math.floor(idx / n);
          const c = idx % n;
          const btn = board.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
          if (btn) plantCell(btn, r, c, true);
        }, 450 + i * 170)
      );
    });
  }

  /* ---------- Start pole ---------- */

  let fieldStarted = false;

  function startField() {
    if (fieldStarted) return;
    fieldStarted = true;
    refillBag();
    setStageVars();
    buildBoard(false);
    updateFogHole(false);
    updateHint();
    preplant();
  }

  /* ---------- Loading screen ---------- */

  const loadingScreen = document.getElementById("loading-screen");

  const images = [
    "Media/parts/core.png",
    "Media/parts/leaves-left.png",
    "Media/parts/leaves-right.png",
    "Media/Main_logo_type.png",
    "Media/forest-floor.svg"
  ];

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MIN_LOAD_TIME = prefersReducedMotion ? 200 : 2500;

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
    app.classList.remove("hidden");
    loadingScreen.classList.add("fade-out");
    setTimeout(() => {
      loadingScreen.style.display = "none";
      startField();
    }, 700);
  }

  function initLoading() {
    preload().then(() => {
      const start = Date.now();
      const wait = () => {
        if (Date.now() - start >= MIN_LOAD_TIME) hideLoading();
        else setTimeout(wait, 100);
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
    focus: { name: "Focus Woods", note: "Pevný a soustředěný · mlha mezi kopci", minutes: 25 },
    study: { name: "Study Grove", note: "Studium", minutes: 45 },
    chill: { name: "Chill Glade", note: "Relaxace", minutes: 10 }
  };

  const timeEl = document.getElementById("timer-time");
  const biomeEl = document.getElementById("timer-biome");
  const noteEl = document.getElementById("timer-note");
  const progressEl = document.getElementById("timer-progress");
  const toggleBtn = document.getElementById("timer-toggle");
  const timerResetBtn = document.getElementById("timer-reset");
  const tabs = Array.from(document.querySelectorAll(".biome-tab"));

  let currentBiome = "focus";
  let totalMs = BIOMES[currentBiome].minutes * 60 * 1000;
  let remainingMs = totalMs;
  let endAt = 0;
  let running = false;
  let tickId = null;
  let timerCompleted = false;

  function formatTime(ms) {
    const totalSeconds = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function renderTimer() {
    const shown = timerCompleted ? 0 : remainingMs;
    timeEl.textContent = formatTime(shown);
    const progress = totalMs > 0 ? (1 - shown / totalMs) * 100 : 0;
    progressEl.style.width = `${Math.min(100, Math.max(0, progress))}%`;
    app.classList.toggle("is-running", running);
    app.classList.toggle("is-complete", timerCompleted);
    toggleBtn.setAttribute(
      "aria-label",
      running ? "Pozastavit časovač" : timerCompleted ? "Spustit znovu" : "Spustit časovač"
    );
  }

  function stopTicking() {
    if (tickId !== null) { clearInterval(tickId); tickId = null; }
  }

  function timerFinish() {
    running = false;
    timerCompleted = true;
    remainingMs = 0;
    stopTicking();
    noteEl.textContent = "Hotovo — dopřej si pauzu";
    renderTimer();
    if (statusEl) statusEl.textContent = "Čas vypršel. Dopřej si pauzu.";
  }

  function tick() {
    remainingMs = Math.max(0, endAt - Date.now());
    if (remainingMs <= 0) { timerFinish(); return; }
    renderTimer();
  }

  function startTimer() {
    if (running) return;
    if (timerCompleted || remainingMs <= 0) {
      timerCompleted = false;
      remainingMs = totalMs;
      noteEl.textContent = BIOMES[currentBiome].note;
    }
    running = true;
    endAt = Date.now() + remainingMs;
    stopTicking();
    tickId = setInterval(tick, 200);
    renderTimer();
    if (statusEl) statusEl.textContent = "Časovač spuštěn.";
  }

  function pauseTimer() {
    if (!running) return;
    remainingMs = Math.max(0, endAt - Date.now());
    running = false;
    stopTicking();
    renderTimer();
    if (statusEl) statusEl.textContent = "Časovač pozastaven.";
  }

  function timerReset() {
    running = false;
    timerCompleted = false;
    stopTicking();
    totalMs = BIOMES[currentBiome].minutes * 60 * 1000;
    remainingMs = totalMs;
    noteEl.textContent = BIOMES[currentBiome].note;
    renderTimer();
    if (statusEl) statusEl.textContent = "Časovač restartován.";
  }

  function setBiome(key) {
    const biome = BIOMES[key];
    if (!biome || key === currentBiome) return;
    currentBiome = key;
    running = false;
    timerCompleted = false;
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
    renderTimer();
  }

  toggleBtn.addEventListener("click", () => (running ? pauseTimer() : startTimer()));
  timerResetBtn.addEventListener("click", timerReset);
  completeReset.addEventListener("click", resetField);

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (!tab.disabled) setBiome(tab.dataset.biome);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.code !== "Space" || event.repeat) return;
    const target = event.target;
    if (target instanceof HTMLElement) {
      const tag = target.tagName;
      if (tag === "BUTTON" || tag === "A" || tag === "INPUT" || tag === "TEXTAREA") return;
    }
    event.preventDefault();
    if (running) pauseTimer(); else startTimer();
  });

  renderTimer();

  /* ---------- Reagovat na změnu velikosti ---------- */

  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => updateFogHole(false), 180);
  });

  /* ---------- Test API ---------- */

  window.Breathe = {
    version: "0.6.0",
    ready: true,
    setBiome,
    fillField() {
      const n = nValue();
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!plantedSpecies.has(cellKey(r, c))) {
            const btn = board.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
            if (btn) plantCell(btn, r, c, true);
          }
        }
      }
    },
    plant(r, c) {
      const btn = board.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
      if (btn) plantCell(btn, r, c, false);
    },
    resetField,
    stage: () => stage,
    planted: () => plantedCount(),
    capacity: () => capacity(),
    complete: () => stageComplete
  };
})();
