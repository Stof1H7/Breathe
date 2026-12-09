/* =========================================
   Breathe — loading + časovač + 3D diorama
   Šachovnice 4×4 → 6×6 → 8×8, mlha, kamera.
   Hra: dokončený časovač → sazenice do košíku,
   výběr sazenice → 2D plán → zasazení do lesa.
   ========================================= */

(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  /* ---------- Herní konstanty ---------- */

  const SIZES = [4, 6, 8];          // šachovnice
  const CAMS = [1, 0.98, 0.96];     // oddálení kamery
  const FOG_BASE = [0.92, 0.91, 0.9];
  const HOLE_ATTRS = ["x", "y", "width", "height"];

  const SPECIES = window.BreatheFlora.species.map((s) => s.id);
  const SPECIES_NAME = {};
  const SPECIES_BY_ID = {};
  window.BreatheFlora.species.forEach((s) => {
    SPECIES_NAME[s.id] = s.name;
    SPECIES_BY_ID[s.id] = s;
  });

  /* ---------- DOM ---------- */

  const app = document.getElementById("app");
  const scene = document.getElementById("scene");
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

  const seedBasket = document.getElementById("seed-basket");
  const seedCount = document.getElementById("seed-basket-count");
  const seedOverlay = document.getElementById("seed-overlay");
  const seedClose = document.getElementById("seed-close");
  const seedEyebrow = document.getElementById("seed-eyebrow");
  const seedTitle = document.getElementById("seed-title");
  const seedViewList = document.getElementById("seed-view-list");
  const seedViewPlan = document.getElementById("seed-view-plan");
  const seedList = document.getElementById("seed-list");
  const seedEmpty = document.getElementById("seed-empty");
  const seedPlanLead = document.getElementById("seed-plan-lead");
  const planGrid = document.getElementById("plan-grid");
  const seedBack = document.getElementById("seed-back");
  const rewardToast = document.getElementById("reward-toast");
  const rewardToastIcon = document.getElementById("reward-toast-icon");
  const rewardToastText = document.getElementById("reward-toast-text");

  let stage = 0;
  let plantedSpecies = new Map(); // "r,c" -> species id
  let bag = [];
  let busy = false;
  let stageComplete = false;
  let resizeTimer = null;
  let fieldGeneration = 0;

  const basket = new Map();       // species id -> počet sazenic
  let seedView = "list";          // "list" | "plan"
  let selectedSpecies = null;
  let lastFocus = null;
  let rewardTimer = null;
  let pulseTimer = null;

  /* ---------- Pomocné ---------- */

  function nValue() { return SIZES[stage]; }
  function capacity() { return SIZES[stage] * SIZES[stage]; }
  function plantedCount() { return plantedSpecies.size; }
  function cellKey(r, c) { return r + "," + c; }

  function basketSize() {
    let total = 0;
    basket.forEach((count) => { total += count; });
    return total;
  }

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

    // getBoundingClientRect vrací pozici už po 3D transformaci (rotateX/rotateY),
    // takže díra v mlze kopíruje natočenou desku i při natočení scény.
    const boardRect = boardWrap.getBoundingClientRect();
    const worldRect = world.getBoundingClientRect();

    // Dostatečně velké polstrování, aby díra v mlze vždy překrývala desku
    // i při maximálním natočení (tilt 48–64°, yaw ±3°) a posunu způsobenému
    // rozdílem hloubky mezi deskou (translateZ(8px)) a mlhou (translateZ(2px)).
    const padX = boardRect.width * 0.10;
    const padY = boardRect.height * 0.15;

    const left = boardRect.left - worldRect.left - padX;
    const top = boardRect.top - worldRect.top - padY;

    return {
      x: (left / w) * 1000,
      y: (top / h) * 1000,
      width: ((boardRect.width + padX * 2) / w) * 1000,
      height: ((boardRect.height + padY * 2) / h) * 1000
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
    } else if (basketSize() > 0) {
      hintText.textContent = `Vyber sazenici z košíku · ${plantedCount()} / ${capacity()}`;
    } else {
      hintText.textContent = `Dokonči časovač a získej sazenici · ${plantedCount()} / ${capacity()}`;
    }
  }

  /* ---------- Košík se sazenicemi ---------- */

  function updateBasketUI() {
    const total = basketSize();
    seedCount.textContent = String(total);
    seedBasket.classList.toggle("has-seeds", total > 0);
    seedBasket.setAttribute(
      "aria-label",
      total ? `Otevřít košík sazenic, ${total}` : "Otevřít košík sazenic, prázdný"
    );

    if (seedView === "plan" && (!selectedSpecies || !basket.has(selectedSpecies))) {
      showListView();
    } else if (seedView === "plan") {
      renderPlan();
    } else {
      renderSeedList();
    }
  }

  function renderSeedList() {
    const entries = window.BreatheFlora.species.filter((sp) => basket.has(sp.id));
    seedList.innerHTML = "";
    seedList.hidden = entries.length === 0;
    seedEmpty.hidden = entries.length > 0;

    entries.forEach((sp) => {
      const count = basket.get(sp.id);
      const item = document.createElement("button");
      item.type = "button";
      item.className = "seed-item";
      item.dataset.species = sp.id;
      item.setAttribute("aria-label", `Vybrat sazenici ${sp.name}, v košíku ${count}`);
      item.innerHTML =
        `<span class="seed-thumb" aria-hidden="true">${window.BreatheFlora.treeSvg(sp.id)}</span>` +
        `<span class="seed-copy">` +
        `<span class="seed-name">${sp.name}</span>` +
        `<span class="seed-latin">${sp.latin}</span>` +
        `</span>` +
        `<span class="seed-count" aria-hidden="true">×${count}</span>` +
        `<span class="seed-cta" aria-hidden="true">Zasadit</span>`;
      item.addEventListener("click", () => showPlanView(sp.id));
      seedList.appendChild(item);
    });
  }

  function showListView(shouldFocus) {
    seedView = "list";
    selectedSpecies = null;
    seedViewList.hidden = false;
    seedViewPlan.hidden = true;
    seedEyebrow.textContent = "Košík";
    seedTitle.textContent = "Sazenice";
    renderSeedList();
    if (shouldFocus) {
      requestAnimationFrame(() => {
        const target = seedList.querySelector(".seed-item") || seedClose;
        if (target) target.focus();
      });
    }
  }

  function showPlanView(speciesId) {
    if (!basket.has(speciesId)) return;
    seedView = "plan";
    selectedSpecies = speciesId;
    seedViewList.hidden = true;
    seedViewPlan.hidden = false;
    seedEyebrow.textContent = "2D plán šachovnice";
    seedTitle.textContent = `Zasadit: ${SPECIES_NAME[speciesId]}`;
    renderPlan();
    requestAnimationFrame(() => {
      const free = planGrid.querySelector(".plan-cell.is-free");
      if (free) free.focus();
    });
  }

  function renderPlan() {
    if (!selectedSpecies) return;
    const n = nValue();
    planGrid.style.setProperty("--n", n);
    planGrid.classList.toggle("is-locked", busy || stageComplete);
    planGrid.innerHTML = "";
    let free = 0;

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const key = cellKey(r, c);
        const speciesId = plantedSpecies.get(key);

        if (speciesId) {
          const cell = document.createElement("div");
          cell.className = "plan-cell is-occupied";
          cell.setAttribute("role", "img");
          cell.setAttribute("aria-label", `${SPECIES_NAME[speciesId]} — obsazeno`);
          cell.innerHTML = `<span class="plan-dot" style="--sp-color:${SPECIES_BY_ID[speciesId].color}" aria-hidden="true"></span>`;
          planGrid.appendChild(cell);
        } else {
          free++;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "plan-cell is-free" + ((r + c) % 2 === 1 ? " is-alt" : "");
          btn.dataset.r = r;
          btn.dataset.c = c;
          btn.setAttribute("aria-label", `Zasadit sem, políčko ${r + 1}-${c + 1}`);
          btn.innerHTML = `<span class="plan-plus" aria-hidden="true"></span>`;
          btn.addEventListener("click", () => plantFromBasket(r, c));
          planGrid.appendChild(btn);
        }
      }
    }

    if (busy) {
      seedPlanLead.textContent = "Mlha se rozplývá…";
    } else if (stageComplete) {
      seedPlanLead.textContent = "Les je hotový. Můžeš začít znovu.";
    } else if (free === 0) {
      seedPlanLead.textContent = "Šachovnice je plná.";
    } else {
      seedPlanLead.textContent = `Vyber volné políčko · ${free} z ${n * n} volných`;
    }
  }

  function openBasket() {
    lastFocus = document.activeElement;
    showListView();
    seedOverlay.classList.add("is-open");
    seedOverlay.setAttribute("aria-hidden", "false");
    seedBasket.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => {
      const target = seedList.querySelector(".seed-item") || seedClose;
      if (target) target.focus();
    });
  }

  function closeBasket(opts) {
    seedOverlay.classList.remove("is-open");
    seedOverlay.setAttribute("aria-hidden", "true");
    seedBasket.setAttribute("aria-expanded", "false");
    seedView = "list";
    selectedSpecies = null;

    if (opts && opts.restore === false) return;
    if (lastFocus && document.contains(lastFocus)) {
      lastFocus.focus();
    } else if (seedBasket) {
      seedBasket.focus();
    }
  }

  function trapFocus(event) {
    const focusables = Array.from(
      seedOverlay.querySelectorAll("button:not([disabled]), [href], input, [tabindex]:not([tabindex='-1'])")
    ).filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function addSeedling(speciesId) {
    const id = speciesId || drawSpecies();
    basket.set(id, (basket.get(id) || 0) + 1);
    updateBasketUI();
    updateHint();
    showReward(id);
    announce(`Nová sazenice: ${SPECIES_NAME[id]}. V košíku ${basketSize()}.`);
  }

  function showReward(speciesId) {
    rewardToastIcon.innerHTML = window.BreatheFlora.treeSvg(speciesId);
    rewardToastText.textContent = SPECIES_NAME[speciesId] || "Sazenice";
    rewardToast.classList.add("is-visible");
    app.classList.add("is-rewarding");

    seedBasket.classList.remove("is-pulsing");
    void seedBasket.offsetWidth;
    seedBasket.classList.add("is-pulsing");

    clearTimeout(rewardTimer);
    clearTimeout(pulseTimer);
    rewardTimer = setTimeout(() => {
      rewardToast.classList.remove("is-visible");
      app.classList.remove("is-rewarding");
    }, 4400);
    pulseTimer = setTimeout(() => seedBasket.classList.remove("is-pulsing"), 900);
  }

  function plantFromBasket(r, c) {
    if (busy || stageComplete || !selectedSpecies) return;
    if (plantedSpecies.has(cellKey(r, c))) return;
    if (!basket.has(selectedSpecies)) return;

    const speciesId = selectedSpecies;
    const left = basket.get(speciesId) - 1;
    if (left > 0) basket.set(speciesId, left);
    else basket.delete(speciesId);

    placePlant(r, c, speciesId, true);
    announce(`${SPECIES_NAME[speciesId]} zasazen. ${plantedCount()} z ${capacity()}.`);

    if (basket.has(speciesId)) {
      selectedSpecies = speciesId;
      updateBasketUI();
    } else {
      updateBasketUI();
      closeBasket();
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
        btn.tabIndex = -1;
        btn.className = "cell";
        btn.dataset.r = r;
        btn.dataset.c = c;
        if ((r + c) % 2 === 1) btn.classList.add("is-alt");

        const key = cellKey(r, c);
        if (preserve && plantedSpecies.has(key)) {
          paintCell(btn, plantedSpecies.get(key), false);
        } else {
          btn.classList.add("empty");
          btn.setAttribute("aria-label", "Otevřít košík sazenic");
          const mark = document.createElement("span");
          mark.className = "cell-mark";
          mark.setAttribute("aria-hidden", "true");
          btn.appendChild(mark);
          btn.addEventListener("click", () => {
            if (busy || stageComplete) return;
            openBasket();
          });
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

  function placePlant(r, c, speciesId, animate) {
    const key = cellKey(r, c);
    if (plantedSpecies.has(key)) return false;
    plantedSpecies.set(key, speciesId);

    const btn = board.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
    if (btn) paintCell(btn, speciesId, animate);

    updateHint();
    checkFull();
    return true;
  }

  function checkFull() {
    if (!busy && !stageComplete && plantedCount() >= capacity()) {
      busy = true;
      updateHint();
      setTimeout(finishStage, 650);
    }
  }

  /* ---------- Dokončení fáze / rozšíření ---------- */

  function finishStage() {
    const gen = fieldGeneration;
    closeBasket({ restore: false });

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
    busy = false;
    stageComplete = false;
    stage = 0;
    plantedSpecies = new Map();
    basket.clear();
    selectedSpecies = null;
    closeBasket({ restore: false });
    clearTimeout(rewardTimer);
    clearTimeout(pulseTimer);
    rewardToast.classList.remove("is-visible");
    seedBasket.classList.remove("is-pulsing");
    app.classList.remove("is-rewarding");
    refillBag();
    mistVeil.classList.remove("is-active");
    completeEl.classList.remove("visible");
    completeEl.setAttribute("aria-hidden", "true");
    setStageVars();
    buildBoard(false);
    updateFogHole(false);
    updateBasketUI();
    updateHint();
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
    updateBasketUI();
    updateHint();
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
    if (timerCompleted) return;
    running = false;
    timerCompleted = true;
    remainingMs = 0;
    stopTicking();
    noteEl.textContent = "Hotovo — sazenice je v košíku";
    renderTimer();
    addSeedling(drawSpecies());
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
    announce("Časovač spuštěn.");
  }

  function pauseTimer() {
    if (!running) return;
    remainingMs = Math.max(0, endAt - Date.now());
    running = false;
    stopTicking();
    renderTimer();
    announce("Časovač pozastaven.");
  }

  function timerReset() {
    running = false;
    timerCompleted = false;
    stopTicking();
    totalMs = BIOMES[currentBiome].minutes * 60 * 1000;
    remainingMs = totalMs;
    noteEl.textContent = BIOMES[currentBiome].note;
    renderTimer();
    announce("Časovač restartován.");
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

  seedBasket.addEventListener("click", openBasket);
  seedClose.addEventListener("click", closeBasket);
  seedBack.addEventListener("click", () => showListView(true));
  seedOverlay.addEventListener("click", (event) => {
    if (event.target === seedOverlay) closeBasket();
  });

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (!tab.disabled) setBiome(tab.dataset.biome);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (seedOverlay.classList.contains("is-open")) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (seedView === "plan") showListView(true);
        else closeBasket();
      } else if (event.key === "Tab") {
        trapFocus(event);
      }
      return;
    }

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

  /* ---------- Otáčení diorámy kurzorem ---------- */

  // Celý les je jedna 3D scéna. Tažením se nakloní a po puštění
  // se plynule vrátí do výchozího pohledu.
  const BASE_TILT = 56;
  const TILT_MIN = 48;
  const TILT_MAX = 64;
  const YAW_MAX = 3;
  const DRAG_THRESHOLD = 6;
  const SETTLE_MS = 900;

  function clampValue(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function initOrbit() {
    if (!scene) return;

    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let startTilt = BASE_TILT;
    let startYaw = 0;
    let moved = false;
    let lastDragEnd = 0;
    let settleFrame = 0;

    function currentTilt() {
      return parseFloat(app.style.getPropertyValue("--tilt")) || BASE_TILT;
    }

    function currentYaw() {
      return parseFloat(world.style.getPropertyValue("--orbit-y")) || 0;
    }

    function applyOrbit(tilt, yaw) {
      app.style.setProperty("--tilt", tilt.toFixed(2) + "deg");
      world.style.setProperty("--orbit-y", yaw.toFixed(2) + "deg");
    }

    function clearOrbit() {
      app.style.removeProperty("--tilt");
      world.style.removeProperty("--orbit-y");
    }

    function cancelSettle() {
      if (settleFrame) {
        cancelAnimationFrame(settleFrame);
        settleFrame = 0;
      }
    }

    // Plynulý návrat do výchozího pohledu.
    function settle() {
      cancelSettle();
      scene.classList.add("is-orbiting");

      if (prefersReducedMotion) {
        clearOrbit();
        scene.classList.remove("is-orbiting");
        return;
      }

      const fromTilt = currentTilt();
      const fromYaw = currentYaw();
      const startedAt = performance.now();

      function step(now) {
        const progress = Math.min(1, (now - startedAt) / SETTLE_MS);
        const eased = 1 - Math.pow(1 - progress, 3);
        applyOrbit(
          fromTilt + (BASE_TILT - fromTilt) * eased,
          fromYaw * (1 - eased)
        );
        if (progress < 1) {
          settleFrame = requestAnimationFrame(step);
          return;
        }
        settleFrame = 0;
        clearOrbit();
        scene.classList.remove("is-orbiting");
        // Deska je zpět ve výchozí pozici – osvěžit díru v mlze.
        updateFogHole(false);
      }

      settleFrame = requestAnimationFrame(step);
    }

    function endDrag(event) {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      scene.classList.remove("is-dragging");
      if (moved) {
        lastDragEnd = performance.now();
        // Aktualizovat díru v mlze pro aktuální natočenou polohu desky,
        // aby mlha desku při natočení kompletně překrývala.
        updateFogHole(false);
        settle();
      } else if (scene.classList.contains("is-orbiting")) {
        // Krátké klepnutí během návratu: návrat plynule pokračuje.
        settle();
      }
    }

    scene.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (pointerId !== null) return;

      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      startTilt = currentTilt();
      startYaw = currentYaw();
      moved = false;
      cancelSettle();
    });

    scene.addEventListener("pointermove", (event) => {
      if (event.pointerId !== pointerId) return;

      const dx = event.clientX - startX;
      const dy = event.clientY - startY;

      if (!moved) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
        moved = true;
        scene.classList.add("is-dragging", "is-orbiting");
        if (scene.setPointerCapture) {
          try { scene.setPointerCapture(event.pointerId); } catch (error) { /* ignore */ }
        }
      }

      applyOrbit(
        clampValue(startTilt - dy * 0.11, TILT_MIN, TILT_MAX),
        clampValue(startYaw + dx * 0.06, -YAW_MAX, YAW_MAX)
      );
    });

    scene.addEventListener("pointerup", endDrag);
    scene.addEventListener("pointercancel", endDrag);
    scene.addEventListener("lostpointercapture", endDrag);

    // Po tažení nesmí omylem otevřít košík políčko pod kurzorem.
    scene.addEventListener(
      "click",
      (event) => {
        if (performance.now() - lastDragEnd < 320) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      true
    );

    window.addEventListener("blur", () => {
      if (pointerId === null) return;
      pointerId = null;
      scene.classList.remove("is-dragging");
      if (moved) settle();
    });
  }

  initOrbit();

  /* ---------- Reagovat na změnu velikosti ---------- */

  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => updateFogHole(false), 180);
  });

  /* ---------- Test API ---------- */

  window.Breathe = {
    version: "0.8.0",
    ready: true,
    setBiome,
    fillField() {
      const n = nValue();
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!plantedSpecies.has(cellKey(r, c))) {
            placePlant(r, c, drawSpecies(), true);
          }
        }
      }
    },
    plant(r, c) {
      if (plantedSpecies.has(cellKey(r, c))) return;
      placePlant(r, c, drawSpecies(), true);
    },
    plantSeed(r, c, speciesId) {
      placePlant(r, c, speciesId || drawSpecies(), true);
    },
    seed(speciesId) {
      addSeedling(speciesId || drawSpecies());
    },
    finishTimer() {
      remainingMs = 0;
      timerFinish();
    },
    openBasket,
    closeBasket,
    resetField,
    stage: () => stage,
    planted: () => plantedCount(),
    capacity: () => capacity(),
    seedlings: () => basketSize(),
    basketSpecies: () => Array.from(basket.keys()),
    hasSeed: (speciesId) => basket.has(speciesId),
    open: () => seedOverlay.classList.contains("is-open"),
    planOpen: () => seedView === "plan",
    complete: () => stageComplete,
    orbit: () => ({
      tilt: parseFloat(app.style.getPropertyValue("--tilt")) || BASE_TILT,
      yaw: parseFloat(world.style.getPropertyValue("--orbit-y")) || 0,
      orbiting: scene.classList.contains("is-orbiting")
    })
  };
})();
