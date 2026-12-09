/* =========================================
   Breathe — objemné 3D modely flóry (Focus)
   Pohled z nakloněné kamery shora. Každý model
   má základnu dole (y ≈ 136) a roste vzhůru.
   ========================================= */

(function () {
  "use strict";

  const TAU = Math.PI * 2;
  let seq = 0;

  function uid() {
    seq += 1;
    return "flora" + seq;
  }

  function n(v) {
    return Number(v.toFixed(1));
  }

  function stops(list) {
    return list
      .map(([offset, color, opacity]) =>
        `<stop offset="${offset}" stop-color="${color}"${opacity === undefined ? "" : ` stop-opacity="${opacity}"`}/>`
      )
      .join("");
  }

  function lin(id, list) {
    return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">${stops(list)}</linearGradient>`;
  }

  function linV(id, list) {
    return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`;
  }

  function rad(id, list, cx, cy, r) {
    return `<radialGradient id="${id}" cx="${cx === undefined ? 0.38 : cx}" cy="${cy === undefined ? 0.3 : cy}" r="${r === undefined ? 0.85 : r}">${stops(list)}</radialGradient>`;
  }

  /* ---------- Stavební prvky ---------- */

  /* Kuželovitá korunová vrstva se zvlněným spodním okrajem. */
  function tier(fill, apexY, baseY, halfW, droop) {
    const l = 50 - halfW;
    const r = 50 + halfW;
    const q = halfW * 0.34;
    return (
      `<path d="M50 ${n(apexY)} ` +
      `L${n(l)} ${n(baseY)} ` +
      `Q${n(l + q * 0.4)} ${n(baseY + droop)} ${n(l + q)} ${n(baseY + droop * 0.35)} ` +
      `Q50 ${n(baseY + droop * 1.25)} ${n(r - q)} ${n(baseY + droop * 0.35)} ` +
      `Q${n(r - q * 0.4)} ${n(baseY + droop)} ${n(r)} ${n(baseY)} Z" ` +
      `fill="${fill}"/>`
    );
  }

  /* Světelná hrana na levé straně vrstvy. */
  function tierLight(apexY, baseY, halfW, color, opacity) {
    return `<path d="M50 ${n(apexY)} L${n(50 - halfW)} ${n(baseY)}" stroke="${color}" stroke-width="1.2" opacity="${opacity}" stroke-linecap="round"/>`;
  }

  function trunk(fill, topY, bottomY) {
    return `<path d="M45 ${n(bottomY)} Q47 ${n((bottomY + topY) / 2)} 47 ${n(topY)} L53 ${n(topY)} Q53 ${n((bottomY + topY) / 2)} 55 ${n(bottomY)} Q50 ${n(bottomY + 3)} 45 ${n(bottomY)} Z" fill="${fill}"/>`;
  }

  function coneTree(u, palette, tiers, trunkTop, seedDots) {
    const g = u;
    const crownTop = tiers[tiers.length - 1][0];
    let out = `
      <defs>
        ${lin(`${g}-dark`, palette.dark)}
        ${lin(`${g}-mid`, palette.mid)}
        ${lin(`${g}-light`, palette.light)}
        ${lin(`${g}-trunk`, palette.trunk)}
        ${rad(`${g}-glow`, palette.glow)}
      </defs>
      ${trunk(`url(#${g}-trunk)`, trunkTop, 136)}
    `;

    tiers.forEach((t, i) => {
      const fill = i < 2 ? `url(#${g}-dark)` : i < 4 ? `url(#${g}-mid)` : `url(#${g}-light)`;
      out += tier(fill, t[0], t[1], t[2], t[3]);
      out += tierLight(t[0], t[1], t[2], palette.edge, i < 3 ? 0.2 : 0.3);
    });

    if (seedDots) {
      out += `<g fill="${palette.dot}" opacity=".55">${seedDots
        .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`)
        .join("")}</g>`;
    }

    out += `<path d="M50 ${crownTop} L50 132" stroke="${palette.edge}" stroke-width="0.9" opacity=".16"/>`;
    return out;
  }

  /* Kapradinový list — stonek s lístky, kreslený shora do strany. */
  function frond(x, y, angle, len, curve, color, width, leafSpread, opacity) {
    const ex = x + Math.cos(angle) * len;
    const ey = y + Math.sin(angle) * len;
    const mx = x + Math.cos(angle + curve) * len * 0.55;
    const my = y + Math.sin(angle + curve) * len * 0.55;

    let out =
      `<path d="M ${n(x)} ${n(y)} Q ${n(mx)} ${n(my)} ${n(ex)} ${n(ey)}" ` +
      `fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/>`;

    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      const t = i / (steps + 1);
      const qx = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * mx + t * t * ex;
      const qy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * my + t * t * ey;
      const tx = 2 * (1 - t) * (mx - x) + 2 * t * (ex - mx);
      const ty = 2 * (1 - t) * (my - y) + 2 * t * (ey - my);
      const ta = Math.atan2(ty, tx);
      const spread = (1 - t * 0.6) * leafSpread + 1.2;
      const l1x = qx + Math.cos(ta + Math.PI / 2) * spread;
      const l1y = qy + Math.sin(ta + Math.PI / 2) * spread;
      const l2x = qx + Math.cos(ta - Math.PI / 2) * spread;
      const l2y = qy + Math.sin(ta - Math.PI / 2) * spread;
      out +=
        `<path d="M ${n(qx)} ${n(qy)} L ${n(l1x)} ${n(l1y)} M ${n(qx)} ${n(qy)} L ${n(l2x)} ${n(l2y)}" ` +
        `stroke="${color}" stroke-width="${n(width * 0.62)}" stroke-linecap="round" opacity="${n(opacity * 0.86)}"/>`;
    }
    return out;
  }

  /* ---------- Modely ---------- */

  const models = {
    /* Smrk — vysoký, tmavý, hustě vrstvený jehličnan. */
    smrk(u) {
      return coneTree(
        u,
        {
          dark: [[0, "#5b8398"], [0.42, "#355468"], [1, "#1c3040"]],
          mid: [[0, "#6e97aa"], [0.45, "#41667c"], [1, "#243c4c"]],
          light: [[0, "#8db3c1"], [0.45, "#5a8094"], [1, "#32536a"]],
          trunk: [[0, "#8a6a4c"], [1, "#473526"]],
          edge: "#b9d6de",
          dot: "#cfe6eb",
          glow: [[0, "#ffffff", 0.22], [1, "#ffffff", 0]]
        },
        [62, 50, 39, 29, 20, 12, 6].map((apex, i) => [
          apex,
          [134, 117, 100, 83, 67, 52, 40][i],
          [42, 36, 30, 24, 17, 11, 5.5][i],
          [10, 9, 8, 7, 6, 5, 4][i]
        ]),
        40,
        [[33, 96, 1.1], [67, 84, 1], [29, 70, 0.9], [72, 60, 0.8]]
      );
    },

    /* Jedle — měkčí, světlejší, jemně zvlněná koruna. */
    jedle(u) {
      return coneTree(
        u,
        {
          dark: [[0, "#6f9aa8"], [0.42, "#426a7c"], [1, "#244553"]],
          mid: [[0, "#88b0bc"], [0.45, "#568091"], [1, "#305263"]],
          light: [[0, "#a6c7d0"], [0.45, "#6f97a5"], [1, "#446b7c"]],
          trunk: [[0, "#957454"], [1, "#4f3b2a"]],
          edge: "#cce2e6",
          dot: "#e2f0f1",
          glow: [[0, "#ffffff", 0.24], [1, "#ffffff", 0]]
        },
        [68, 56, 45, 35, 26, 17, 10, 5].map((apex, i) => [
          apex,
          [136, 121, 106, 91, 76, 61, 46, 33][i],
          [44, 39, 33, 27, 21, 15, 9, 4.5][i],
          [12, 11, 10, 9, 8, 7, 6, 5][i]
        ]),
        34,
        [[28, 102, 1.2], [71, 90, 1.1], [34, 76, 1], [66, 64, 0.9], [46, 52, 0.8]]
      );
    },

    /* Borovice — vysoký kmen a vzdušná deštníkovitá koruna. */
    borovice(u) {
      const g = u;
      return `
        <defs>
          ${rad(`${g}-under`, [[0, "#588776"], [0.7, "#3e6859"], [1, "#2c4c40"]])}
          ${rad(`${g}-over`, [[0, "#79a68c"], [0.65, "#5f8f78"], [1, "#3f6b5b"]])}
          ${rad(`${g}-top`, [[0, "#a2c5a8"], [0.6, "#7fae86"], [1, "#54806c"]])}
          ${lin(`${g}-trunk`, [[0, "#b98e5f"], [0.55, "#946b47"], [1, "#5f432d"]])}
        </defs>
        <path d="M45 136 Q47 108 48 72 L52 72 Q53 108 55 136 Q50 139 45 136 Z" fill="url(#${g}-trunk)"/>
        <g stroke="#6f5138" stroke-width="2" stroke-linecap="round" opacity=".85">
          <path d="M50 92 Q42 84 32 78"/>
          <path d="M50 86 Q59 78 70 73"/>
          <path d="M50 72 Q46 64 41 58"/>
        </g>
        <g fill="url(#${g}-under)">
          <ellipse cx="50" cy="57" rx="32" ry="16"/>
          <ellipse cx="28" cy="63" rx="21" ry="11"/>
          <ellipse cx="72" cy="61" rx="22" ry="11"/>
          <ellipse cx="40" cy="44" rx="19" ry="10"/>
          <ellipse cx="63" cy="45" rx="18" ry="10"/>
        </g>
        <g fill="url(#${g}-over)">
          <ellipse cx="48" cy="53" rx="29" ry="14"/>
          <ellipse cx="29" cy="58" rx="18" ry="9"/>
          <ellipse cx="70" cy="56" rx="18" ry="9"/>
          <ellipse cx="41" cy="42" rx="16" ry="8.5"/>
          <ellipse cx="61" cy="42" rx="15" ry="8"/>
        </g>
        <g fill="url(#${g}-top)" opacity=".9">
          <ellipse cx="44" cy="47" rx="15" ry="7.5"/>
          <ellipse cx="62" cy="39" rx="11" ry="6"/>
          <ellipse cx="31" cy="55" rx="10" ry="5.5"/>
        </g>
        <g stroke="#a8c9ad" stroke-width="1" stroke-linecap="round" opacity=".5">
          <path d="M30 52 l-7 -3 M34 57 l-8 1 M44 40 l-4 -6 M56 39 l3 -6 M68 44 l7 -3 M73 53 l7 2"/>
        </g>
        <g stroke="#587c66" stroke-width="1" stroke-linecap="round" opacity=".55">
          <path d="M26 60 l-7 4 M74 59 l7 4 M48 62 l2 7 M57 61 l-2 7"/>
        </g>
      `;
    },

    /* Modřín — štíhlý kmen, vzdušné světlé větévky. */
    modrin(u) {
      const g = u;
      return `
        <defs>
          ${rad(`${g}-leaf`, [[0, "#c0dcc0"], [0.62, "#9dc4a5"], [1, "#6f9c83"]])}
          ${rad(`${g}-leaf2`, [[0, "#d3e8cd"], [0.62, "#b1d3b4"], [1, "#7fae8c"]])}
          ${lin(`${g}-trunk`, [[0, "#a68a6b"], [0.6, "#836a50"], [1, "#4f3f2e"]])}
        </defs>
        <path d="M47 136 Q48 100 49 52 L51 52 Q52 100 53 136 Q50 138 47 136 Z" fill="url(#${g}-trunk)"/>
        <g stroke="#7d664c" stroke-width="1.7" stroke-linecap="round" opacity=".8">
          <path d="M49 119 Q37 114 27 110"/>
          <path d="M51 108 Q64 102 75 98"/>
          <path d="M49 96 Q38 90 30 85"/>
          <path d="M51 84 Q62 78 70 72"/>
          <path d="M50 72 Q42 66 36 62"/>
          <path d="M50 61 Q57 55 62 50"/>
        </g>
        <g fill="url(#${g}-leaf)">
          <ellipse cx="25" cy="109" rx="17" ry="7" transform="rotate(-20 25 109)"/>
          <ellipse cx="76" cy="97" rx="16" ry="6.5" transform="rotate(18 76 97)"/>
          <ellipse cx="28" cy="85" rx="15" ry="6" transform="rotate(-16 28 85)"/>
          <ellipse cx="69" cy="72" rx="14" ry="6" transform="rotate(14 69 72)"/>
          <ellipse cx="34" cy="61" rx="12" ry="5.5" transform="rotate(-14 34 61)"/>
          <ellipse cx="61" cy="49" rx="11" ry="5" transform="rotate(12 61 49)"/>
        </g>
        <g fill="url(#${g}-leaf2)" opacity=".95">
          <ellipse cx="28" cy="106" rx="11" ry="4.4" transform="rotate(-20 28 106)"/>
          <ellipse cx="73" cy="95" rx="10" ry="4" transform="rotate(18 73 95)"/>
          <ellipse cx="31" cy="83" rx="9" ry="3.8" transform="rotate(-16 31 83)"/>
          <ellipse cx="66" cy="70" rx="8" ry="3.4" transform="rotate(14 66 70)"/>
          <ellipse cx="50" cy="41" rx="7" ry="5"/>
        </g>
        <g stroke="#9dc4a5" stroke-width="1" stroke-linecap="round" opacity=".6">
          <path d="M25 105 l-8 -4 M28 111 l-7 3 M76 94 l8 -4 M73 100 l8 3
                   M28 82 l-7 -3 M31 88 l-7 2 M69 69 l7 -3 M66 75 l7 2"/>
        </g>
      `;
    },

    /* Borůvčí — nízký keř s drobnými listy a fialovými plody. */
    boruvci(u) {
      const g = u;
      return `
        <defs>
          ${rad(`${g}-dark`, [[0, "#5f9079"], [0.7, "#416a5b"], [1, "#2c4d41"]])}
          ${rad(`${g}-light`, [[0, "#87b394"], [0.65, "#639179"], [1, "#456f5e"]])}
          ${rad(`${g}-berry`, [[0, "#7a679f"], [0.6, "#5b4a83"], [1, "#3c3159"]])}
          ${lin(`${g}-stem`, [[0, "#6a8a63"], [1, "#425c44"]])}
        </defs>
        <g stroke="url(#${g}-stem)" stroke-width="1.6" stroke-linecap="round" opacity=".85">
          <path d="M50 135 L50 112 M50 124 L38 114 M50 120 L62 110 M50 116 L44 106"/>
        </g>
        <g fill="url(#${g}-dark)">
          <ellipse cx="35" cy="121" rx="15" ry="9" transform="rotate(-16 35 121)"/>
          <ellipse cx="65" cy="118" rx="16" ry="9.5" transform="rotate(14 65 118)"/>
          <ellipse cx="47" cy="112" rx="14" ry="8.5" transform="rotate(-6 47 112)"/>
          <ellipse cx="57" cy="128" rx="14" ry="8" transform="rotate(10 57 128)"/>
        </g>
        <g fill="url(#${g}-light)">
          <ellipse cx="38" cy="118" rx="10" ry="5.8" transform="rotate(-18 38 118)"/>
          <ellipse cx="63" cy="115" rx="11" ry="6" transform="rotate(14 63 115)"/>
          <ellipse cx="48" cy="109" rx="9" ry="5" transform="rotate(-4 48 109)"/>
          <ellipse cx="55" cy="125" rx="9" ry="5" transform="rotate(10 55 125)"/>
        </g>
        <g fill="url(#${g}-berry)">
          <circle cx="31" cy="116" r="2.7"/>
          <circle cx="43" cy="127" r="2.4"/>
          <circle cx="69" cy="122" r="2.6"/>
          <circle cx="58" cy="110" r="2.2"/>
          <circle cx="46" cy="119" r="2"/>
        </g>
        <g fill="#c8b7e0" opacity=".75">
          <circle cx="30.2" cy="115.2" r="0.8"/><circle cx="68.2" cy="121.2" r="0.8"/>
          <circle cx="42.2" cy="126.2" r="0.7"/>
        </g>
      `;
    },

    /* Kapradí — fontána jemných listů. */
    kapradi(u) {
      const g = u;
      let back = "";
      let front = "";
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 - 1.28 + (i / 8) * 2.56;
        const len = 44 + (i % 3) * 4;
        back += frond(50, 133, a + 0.05, len, 0.3, "#4c7f69", 2.2, 7.5, 0.8);
      }
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI / 2 - 1.16 + (i / 7) * 2.32;
        const len = 50 + (i % 2) * 5;
        front += frond(50, 134, a, len, 0.22, i % 2 ? "#6da58a" : "#7bb296", 2.4, 8.5, 1);
      }
      return `
        <defs>
          ${rad(`${g}-crown`, [[0, "#8fc0a0"], [0.6, "#5f957f"], [1, "#3c6b58"]])}
        </defs>
        ${back}
        ${front}
        <circle cx="50" cy="134" r="4.6" fill="url(#${g}-crown)"/>
        <circle cx="49" cy="133" r="2" fill="#95c5a5" opacity=".9"/>
        <g stroke="#b7ddc0" stroke-width="1" stroke-linecap="round" opacity=".35">
          <path d="M34 96 Q38 88 44 82 M66 96 Q62 88 56 82"/>
        </g>
      `;
    },

    /* Mech — nízký polštář s jemnými výtrusnicemi. */
    mech(u) {
      const g = u;
      return `
        <defs>
          ${rad(`${g}-deep`, [[0, "#8bbb8f"], [0.65, "#65996b"], [1, "#44744e"]])}
          ${rad(`${g}-soft`, [[0, "#a9d3a4"], [0.6, "#87b98a"], [1, "#5f9468"]])}
          ${rad(`${g}-tip`, [[0, "#cfe8c2"], [1, "#94c28d"]])}
        </defs>
        <g fill="url(#${g}-deep)">
          <ellipse cx="36" cy="130" rx="17" ry="8"/>
          <ellipse cx="63" cy="129" rx="17" ry="8.5"/>
          <ellipse cx="49" cy="126" rx="19" ry="9"/>
          <ellipse cx="55" cy="134" rx="20" ry="7"/>
        </g>
        <g fill="url(#${g}-soft)">
          <ellipse cx="36" cy="124" rx="12" ry="6"/>
          <ellipse cx="62" cy="123" rx="12" ry="6"/>
          <ellipse cx="49" cy="120" rx="13" ry="6.5"/>
          <ellipse cx="43" cy="129" rx="10" ry="4.5"/>
        </g>
        <g fill="url(#${g}-tip)" opacity=".9">
          <ellipse cx="42" cy="118" rx="7" ry="3.6"/>
          <ellipse cx="60" cy="120" rx="6" ry="3"/>
          <ellipse cx="50" cy="126" rx="5" ry="2.5"/>
        </g>
        <g stroke="#6f9c6f" stroke-width="1.1" stroke-linecap="round" opacity=".8">
          <path d="M38 122 L35 108 M49 118 L48 101 M60 121 L64 107"/>
        </g>
        <g fill="url(#${g}-tip)">
          <ellipse cx="34.5" cy="106" rx="2.6" ry="3.4" transform="rotate(-18 34.5 106)"/>
          <ellipse cx="47.6" cy="99" rx="2.4" ry="3.2"/>
          <ellipse cx="64.5" cy="105" rx="2.6" ry="3.4" transform="rotate(18 64.5 105)"/>
        </g>
        <g fill="#d9edcd" opacity=".55">
          <circle cx="40" cy="117" r="1.1"/><circle cx="57" cy="119" r="1"/><circle cx="51" cy="124" r="0.9"/>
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
    const u = uid();
    return `<svg viewBox="0 0 100 140" role="presentation" focusable="false" aria-hidden="true">${render(u)}</svg>`;
  }

  window.BreatheFlora = {
    species,
    treeSvg
  };
})();
