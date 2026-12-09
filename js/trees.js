/* =========================================
   Breathe — top-down modely stromů (Focus)
   Pohled zezhora, čtvercový canvas 100 × 100.
   Ploché tvary, tlumené zelené, jemná světlá hrana.
   ========================================= */

(function () {
  "use strict";

  const TAU = Math.PI * 2;

  function n(v) {
    return Number(v.toFixed(1));
  }

  /* Hvězdicový / paprsčitý tvar — základ jehličnanů zezhora. */
  function star(cx, cy, spikes, outer, inner, phase, wobble) {
    const pts = [];
    const total = spikes * 2;
    for (let i = 0; i < total; i++) {
      const a = phase + (i / total) * TAU;
      const base = i % 2 === 0 ? outer : inner;
      const r = base * (1 + Math.sin(i * 2.3 + phase * 5.1) * wobble);
      pts.push(`${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`);
    }
    return `M ${pts.join(" L ")} Z`;
  }

  /* Jemný stín pod korunou (světlo shora zleva). */
  function shadow(cx, cy, rx, ry, opacity) {
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#12281e" opacity="${opacity}"/>`;
  }

  /* Kapradinový / modřínový list — křivý stonek s lístky. */
  function frond(cx, cy, angle, len, curve, color, width, leafSpread) {
    const ex = cx + Math.cos(angle) * len;
    const ey = cy + Math.sin(angle) * len;
    const mx = cx + Math.cos(angle + curve) * len * 0.55;
    const my = cy + Math.sin(angle + curve) * len * 0.55;
    let out =
      `<path d="M ${n(cx)} ${n(cy)} Q ${n(mx)} ${n(my)} ${n(ex)} ${n(ey)}" ` +
      `fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
    const steps = 5;
    for (let i = 1; i <= steps; i++) {
      const t = i / (steps + 1);
      const qx = (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * mx + t * t * ex;
      const qy = (1 - t) * (1 - t) * cy + 2 * (1 - t) * t * my + t * t * ey;
      const tx = 2 * (1 - t) * (mx - cx) + 2 * t * (ex - mx);
      const ty = 2 * (1 - t) * (my - cy) + 2 * t * (ey - my);
      const ta = Math.atan2(ty, tx);
      const spread = (1 - t) * leafSpread + 1.6;
      const l1x = qx + Math.cos(ta + Math.PI / 2) * spread;
      const l1y = qy + Math.sin(ta + Math.PI / 2) * spread;
      const l2x = qx + Math.cos(ta - Math.PI / 2) * spread;
      const l2y = qy + Math.sin(ta - Math.PI / 2) * spread;
      out +=
        `<path d="M ${n(qx)} ${n(qy)} L ${n(l1x)} ${n(l1y)} M ${n(qx)} ${n(qy)} L ${n(l2x)} ${n(l2y)}" ` +
        `stroke="${color}" stroke-width="${n(width * 0.65)}" stroke-linecap="round" opacity=".8"/>`;
    }
    return out;
  }

  const models = {
    /* Smrk — tmavá, hustá, ostře paprsčitá koruna. */
    smrk() {
      return `
        ${shadow(52, 56, 35, 31, 0.22)}
        <path d="${star(50, 50, 14, 44, 14, 0.10, 0.08)}" fill="#2f4a63"/>
        <path d="${star(50, 50, 14, 33, 11, 0.32, 0.10)}" fill="#36566b"/>
        <path d="${star(50, 50, 12, 23, 8, 0.60, 0.12)}" fill="#41667c"/>
        <path d="${star(50, 50, 10, 14, 6, 0.90, 0.12)}" fill="#4d7488"/>
        <circle cx="50" cy="50" r="5" fill="#5a8094"/>
        <g stroke="#7ba6b5" stroke-width="1.2" stroke-linecap="round" opacity=".4">
          <path d="M50 50 L 34 22 M50 50 L 70 26 M50 50 L 22 58 M50 50 L 76 64 M50 50 L 40 80"/>
        </g>
        <path d="M17 35 A 43 43 0 0 1 54 8" fill="none" stroke="#a9c9d2" stroke-width="1.8" opacity=".24" stroke-linecap="round"/>
      `;
    },

    /* Jedle — měkčí, světlejší, jemně laločnatá koruna. */
    jedle() {
      return `
        ${shadow(52, 56, 34, 30, 0.2)}
        <path d="${star(50, 50, 16, 42, 25, 0.15, 0.06)}" fill="#3a6274"/>
        <path d="${star(50, 50, 16, 31, 18, 0.40, 0.08)}" fill="#457182"/>
        <path d="${star(50, 50, 14, 21, 12, 0.70, 0.10)}" fill="#528596"/>
        <circle cx="50" cy="50" r="6" fill="#5f95a5"/>
        <g fill="#8ab5c0" opacity=".5">
          <circle cx="22" cy="40" r="1.6"/><circle cx="78" cy="42" r="1.4"/>
          <circle cx="30" cy="74" r="1.5"/><circle cx="68" cy="76" r="1.3"/>
        </g>
        <path d="M16 38 A 44 44 0 0 1 52 8" fill="none" stroke="#b7d3d9" stroke-width="1.8" opacity=".28" stroke-linecap="round"/>
      `;
    },

    /* Borovice — vzdušná koruna v oddělených polštářích. */
    borovice() {
      return `
        ${shadow(52, 56, 33, 28, 0.2)}
        <g fill="#4a7667" opacity=".94">
          <ellipse cx="37" cy="35" rx="21" ry="13" transform="rotate(-26 37 35)"/>
          <ellipse cx="67" cy="38" rx="19" ry="12" transform="rotate(24 67 38)"/>
          <ellipse cx="70" cy="63" rx="18" ry="11" transform="rotate(-14 70 63)"/>
          <ellipse cx="39" cy="67" rx="19" ry="12" transform="rotate(18 39 67)"/>
          <ellipse cx="51" cy="50" rx="16" ry="11"/>
        </g>
        <g fill="#588776" opacity=".85">
          <ellipse cx="38" cy="34" rx="12" ry="6.5" transform="rotate(-26 38 34)"/>
          <ellipse cx="66" cy="39" rx="10" ry="6" transform="rotate(24 66 39)"/>
          <ellipse cx="68" cy="62" rx="9" ry="5.5" transform="rotate(-14 68 62)"/>
        </g>
        <g stroke="#5f8f7c" stroke-width="1.1" stroke-linecap="round" opacity=".65">
          <path d="M30 32 L 16 22 M34 28 L 24 14 M64 30 L 74 16 M70 34 L 84 26"/>
          <path d="M76 64 L 90 70 M72 70 L 82 82 M26 64 L 12 70 M30 70 L 20 82"/>
        </g>
        <circle cx="51" cy="51" r="3.4" fill="#8a7052"/>
        <circle cx="50" cy="50" r="1.3" fill="#a88c68"/>
      `;
    },

    /* Modřín — vzdušný, jemný, světle zelený. */
    modrin() {
      let fronds = "";
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + 0.1;
        const len = 39 + (i % 3) * 2;
        fronds += frond(50, 50, a, len, 0.16, i % 2 ? "#8fbfa2" : "#7fae93", 1.9, 5.5);
      }
      return `
        ${shadow(51, 56, 33, 29, 0.18)}
        ${fronds}
        <circle cx="50" cy="50" r="5" fill="#6f9c83"/>
        <circle cx="50" cy="50" r="2.2" fill="#a9c9b5" opacity=".8"/>
        <path d="M20 40 A 39 39 0 0 1 50 13" fill="none" stroke="#bfdcc7" stroke-width="1.6" opacity=".22" stroke-linecap="round"/>
      `;
    },

    /* Borůvčí — nízký keř, drobné listy a fialové plody. */
    boruvci() {
      const leaves = [
        [34, 40, 14, 8, -30], [62, 36, 15, 8, 24], [72, 56, 13, 7, -12],
        [46, 32, 12, 7, 8], [38, 62, 15, 8, 18], [58, 66, 14, 8, -22],
        [50, 50, 15, 9, 4], [26, 52, 11, 6, -8]
      ];
      const leavesSvg = leaves
        .map(([x, y, rx, ry, rot]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})"/>`)
        .join("");
      return `
        ${shadow(51, 57, 32, 26, 0.18)}
        <g fill="#4f7f6e">${leavesSvg}</g>
        <g fill="#5e9079" opacity=".92">
          <ellipse cx="42" cy="42" rx="9" ry="5" transform="rotate(-18 42 42)"/>
          <ellipse cx="60" cy="44" rx="9" ry="5" transform="rotate(20 60 44)"/>
          <ellipse cx="54" cy="58" rx="9" ry="5" transform="rotate(-6 54 58)"/>
        </g>
        <g fill="#6a5b8f">
          <circle cx="31" cy="47" r="2.2"/><circle cx="43" cy="63" r="2"/>
          <circle cx="65" cy="59" r="2.2"/><circle cx="57" cy="36" r="1.8"/>
          <circle cx="73" cy="50" r="1.9"/><circle cx="49" cy="30" r="1.7"/>
        </g>
        <g stroke="#3f6b5c" stroke-width="1" stroke-linecap="round" opacity=".5">
          <path d="M50 68 L 44 52 M50 68 L 58 52 M50 68 L 50 44"/>
        </g>
      `;
    },

    /* Kapradí — růžice jemných listů. */
    kapradi() {
      let fronds = "";
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.2;
        fronds += frond(50, 50, a, 42, 0.3, i % 2 ? "#5f957f" : "#6ba088", 2.4, 8);
      }
      return `
        ${shadow(51, 57, 31, 27, 0.18)}
        ${fronds}
        <circle cx="50" cy="50" r="4.5" fill="#447a64"/>
        <circle cx="50" cy="50" r="2" fill="#74a98f"/>
      `;
    },

    /* Mech — nízký polštář, žádný kmen. */
    mech() {
      return `
        ${shadow(51, 58, 32, 24, 0.16)}
        <g fill="#7fae86">
          <circle cx="37" cy="42" r="17"/><circle cx="61" cy="38" r="18"/>
          <circle cx="67" cy="58" r="16"/><circle cx="39" cy="63" r="17"/>
          <circle cx="50" cy="50" r="16"/>
        </g>
        <g fill="#8fbe92" opacity=".92">
          <circle cx="43" cy="37" r="9"/><circle cx="60" cy="49" r="10"/>
          <circle cx="35" cy="56" r="8"/><circle cx="57" cy="65" r="8"/>
        </g>
        <g fill="#a9d3a3" opacity=".8">
          <circle cx="48" cy="45" r="4"/><circle cx="62" cy="57" r="3.4"/>
          <circle cx="40" cy="60" r="3.2"/><circle cx="55" cy="35" r="3"/>
        </g>
        <g stroke="#b7dba9" stroke-width="1.1" stroke-linecap="round" opacity=".7">
          <path d="M34 45 L 31 38 M38 39 L 37 32 M44 35 L 44 27 M52 36 L 54 28"/>
          <path d="M58 42 L 61 34 M64 46 L 69 39 M68 55 L 74 50 M63 62 L 68 68"/>
          <path d="M46 60 L 43 67 M39 57 L 34 62"/>
        </g>
      `;
    }
  };

  /* ---------- Metadata ---------- */

  const species = [
    { id: "smrk", name: "Smrk", latin: "Picea abies", kind: "strom", color: "#2f4a63" },
    { id: "jedle", name: "Jedle", latin: "Abies alba", kind: "strom", color: "#3a6274" },
    { id: "borovice", name: "Borovice", latin: "Pinus sylvestris", kind: "strom", color: "#4a7667" },
    { id: "modrin", name: "Modřín", latin: "Larix decidua", kind: "strom", color: "#6f9c83" },
    { id: "boruvci", name: "Borůvčí", latin: "Vaccinium myrtillus", kind: "keř", color: "#4f7f6e" },
    { id: "kapradi", name: "Kapradí", latin: "Dryopteris filix-mas", kind: "kapradina", color: "#5f957f" },
    { id: "mech", name: "Mech", latin: "Polytrichum commune", kind: "mech", color: "#7fae86" }
  ];

  function treeSvg(id) {
    const render = models[id];
    if (!render) return "";
    return `<svg viewBox="0 0 100 100" role="presentation" focusable="false" aria-hidden="true">${render()}</svg>`;
  }

  window.BreatheFlora = {
    species,
    treeSvg
  };
})();
