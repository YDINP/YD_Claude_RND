// 1호 v2: ウミウシのヌディ — 일상 대화 24장 (v1과 같은 문구, 팔·소품·장면 연기로 다시 그림)
export function make(h) {
  const { INK, LW, eyes, mouth, arm, PROPS, f } = h;
  const BODY = "#a9b2ff", BODYD = "#8e98ef", BODYL = "#cfd4ff", RIM = "#ffb85c", SPOT = "#ffe673", OR = "#ff8a45", ORL = "#ffc08f", CHEEK = "#ff9fc0";

  function antenna(x, y, ang, len) {
    const r = (ang * Math.PI) / 180, x2 = x + Math.sin(r) * len, y2 = y - Math.cos(r) * len;
    return `<line x1="${x}" y1="${y}" x2="${f(x2)}" y2="${f(y2)}" stroke="${INK}" stroke-width="${16 + LW * 2}" stroke-linecap="round"/><line x1="${x}" y1="${y}" x2="${f(x2)}" y2="${f(y2)}" stroke="${OR}" stroke-width="16" stroke-linecap="round"/><circle cx="${f(x + Math.sin(r) * (len - 5))}" cy="${f(y - Math.cos(r) * (len - 5))}" r="4.5" fill="${ORL}"/>`;
  }
  function gill(cx, cy, droop = 0, spread = 1) {
    const angs = [-56, -28, 0, 28, 56].map((a) => a * spread + 24 + droop);
    return angs.map((a) => `<ellipse cx="${cx}" cy="${cy - 20}" rx="${8 + LW}" ry="${21 + LW}" fill="${INK}" transform="rotate(${a} ${cx} ${cy})"/>`).join("") +
      angs.map((a) => `<ellipse cx="${cx}" cy="${cy - 20}" rx="8" ry="21" fill="${OR}" transform="rotate(${a} ${cx} ${cy})"/><ellipse cx="${cx}" cy="${cy - 27}" rx="3" ry="9" fill="${ORL}" transform="rotate(${a} ${cx} ${cy})"/>`).join("");
  }

  function character(o = {}) {
    const aL = o.aL ?? -16, aR = o.aR ?? 16, aLen = o.aLen ?? 40;
    const A = { l: [50, 22, 0], r: [50, 22, 0], ...(o.arms ?? {}) };
    const back = gill(56, -42, o.gillDroop ?? 0, o.gillSpread ?? 1) + antenna(-28, -52, aL, aLen) + antenna(28, -52, aR, aLen);
    const skirt = `<path d="M -110 30 Q -94 52 -72 44 Q -52 56 -30 48 Q -10 58 10 49 Q 30 58 50 48 Q 72 56 92 44 Q 110 50 110 30 Q 0 48 -110 30 Z" fill="${RIM}" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/>`;
    const body = `<path d="M -104 32 C -110 -22 -66 -72 0 -72 C 66 -72 110 -22 104 32 C 64 44 -64 44 -104 32 Z" fill="${o.color ?? BODY}" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/>
      <path d="M -98 22 C -60 34 60 34 98 22 C 102 10 102 0 100 -8 C 70 14 -70 14 -100 -8 C -102 2 -100 14 -98 22 Z" fill="${BODYD}" opacity="0.32"/>
      <path d="M -70 -36 C -56 -58 -30 -66 -8 -64 C -30 -58 -50 -48 -62 -30 Z" fill="${BODYL}"/>
      ${[[-66, -20, 6], [-48, -48, 4.5], [60, -26, 5.5], [78, 4, 4.5], [-84, 8, 4.5], [44, -54, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${SPOT}"/>`).join("")}`;
    const face = `<ellipse cx="-50" cy="8" rx="12" ry="7" fill="${o.cheek ?? CHEEK}" opacity="0.9"/><ellipse cx="50" cy="8" rx="12" ry="7" fill="${o.cheek ?? CHEEK}" opacity="0.9"/>
      ${o.blush ? `<path d="M -58 4 l -4 6 M -50 4 l -4 6 M -42 4 l -4 6 M 46 4 l -4 6 M 54 4 l -4 6 M 62 4 l -4 6" stroke="#ff6f9a" stroke-width="2.5" stroke-linecap="round"/>` : ""}
      ${o.gloom ? `<path d="M -50 -54 L -50 -34 M -32 -60 L -32 -42 M -14 -62 L -14 -46" stroke="#6b60b8" stroke-width="3.5" stroke-linecap="round" opacity="0.6"/>` : ""}
      ${eyes(o.eyes ?? "dot", 28, o.ey ?? -10, { eyeR: 9, ...o })}
      ${mouth(o.mouth ?? "smile", 8, o)}`;
    const al = arm(-96, -4, -1, A.l[0], A.l[1], BODY, { bend: A.l[2] ?? 0, w: 14, hr: 9.5 });
    const ar = arm(96, -4, 1, A.r[0], A.r[1], BODY, { bend: A.r[2] ?? 0, w: 14, hr: 9.5 });
    const held = (side, hnd) => { const p = o.hold?.[side]; if (!p) return ""; const [n, dx = 0, dy = 0, ...rest] = p; return PROPS[n](hnd[0] + dx, hnd[1] + dy, ...rest); };
    return `${back}${skirt}${body}${face}${o.noArms ? "" : al.svg + ar.svg + held("l", al.hand) + held("r", ar.hand)}`;
  }

  const P2 = {
    sun: (x, y) => `${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `<path d="M ${f(x + Math.cos(a) * 22)} ${f(y + Math.sin(a) * 22)} L ${f(x + Math.cos(a) * 30)} ${f(y + Math.sin(a) * 30)}" stroke="#ffb347" stroke-width="5" stroke-linecap="round"/>`; }).join("")}<circle cx="${x}" cy="${y}" r="15" fill="#ffe673" stroke="${INK}" stroke-width="3.5"/>`,
    moon: (x, y) => `<path d="M ${x} ${y - 20} A 20 20 0 1 0 ${x + 18} ${y + 10} A 15 15 0 1 1 ${x} ${y - 20} Z" fill="#ffe673" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,
    check: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="22" fill="#8ee08a" stroke="${INK}" stroke-width="${LW}"/><path d="M -10 0 L -3 8 L 11 -8" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    bulb: (x, y) => `<path d="M ${x} ${y - 24} a 17 17 0 0 1 10 31 l 0 6 l -20 0 l 0 -6 a 17 17 0 0 1 10 -31 Z" fill="#ffe673" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/><rect x="${x - 9}" y="${y + 15}" width="18" height="7" rx="3" fill="#c7c1ea" stroke="${INK}" stroke-width="3"/>`,
    cloud: (x, y) => `<path d="M ${x - 34} ${y + 10} Q ${x - 44} ${y - 6} ${x - 26} ${y - 10} Q ${x - 22} ${y - 28} ${x - 2} ${y - 22} Q ${x + 12} ${y - 34} ${x + 26} ${y - 16} Q ${x + 44} ${y - 12} ${x + 36} ${y + 10} Z" fill="#cfcbe8" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>` + [-20, 0, 20].map((d) => `<path d="M ${x + d} ${y + 18} l -4 12" stroke="#78c3ff" stroke-width="4" stroke-linecap="round"/>`).join(""),
    confetti: (pts) => pts.map(([x, y, c, r]) => `<rect x="${x - 5}" y="${y - 3}" width="10" height="6" rx="2" fill="${c}" stroke="${INK}" stroke-width="1.8" transform="rotate(${r} ${x} ${y})"/>`).join(""),
    cake: (x, y) => `<rect x="${x - 26}" y="${y - 14}" width="52" height="30" rx="4" fill="#fff4e0" stroke="${INK}" stroke-width="${LW}"/><path d="M ${x - 26} ${y - 4} q 9 8 17 0 q 9 8 17 0 q 9 8 18 0" stroke="#ff9fc0" stroke-width="5" fill="none"/><circle cx="${x}" cy="${y - 20}" r="6" fill="#ff5c7a" stroke="${INK}" stroke-width="2.5"/>`,
    hanky: (x, y) => `<path d="M ${x - 4} ${y} q 20 -30 44 -10 q -6 18 -16 22 q -14 -8 -28 -12 Z" fill="#ffd6e4" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,
    futon: () => `<path d="M 24 238 Q 70 222 140 228 Q 230 222 290 232 Q 340 240 350 258 L 350 300 L 24 300 Z" fill="#b9c8f4" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/><path d="M 60 266 q 20 -6 40 0 M 180 258 q 20 -6 40 0 M 260 270 q 20 -6 40 0" stroke="#93a9e3" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    pillow: () => `<ellipse cx="278" cy="226" rx="62" ry="22" fill="#fff" stroke="${INK}" stroke-width="${LW}"/>`,
  };

  const P = "#6b5fd6", PK = "#ef5d8a", O = "#e8735c", GR = "#3e9e62", BL = "#3f7fd1", GY = "#8a7d94", RD = "#e0453b";
  const STICKERS = [
    { id: "01", text: "おはよう", t: { fill: O, x: 130, y: 62, rot: -5, size: 50 }, c: { eyes: "happy", mouth: "open", arms: { r: [150, 30, 6] }, aR: 30, x: 180 }, fx: [["sun", 316, 120], ["lines", 296, 172, 2, 14, -30]] },
    { id: "02", text: "おやすみ", t: { fill: P, x: 130, y: 64, rot: -5, size: 50 }, back: [["pillow"]], c: { eyes: "closed", mouth: "o", aL: -50, aR: -10, aLen: 34, rot: -8, y: 212, scale: 0.92, noArms: true }, fx: [["futon"], ["moon", 316, 110], ["z", 262, 170, 1], ["z", 290, 140, 0.7]] },
    { id: "03", text: "ありがとう", t: { fill: PK, size: 48 }, c: { eyes: "happy", mouth: "w", blush: true, rot: 10, arms: { l: [-50, 26, -6], r: [-50, 26, -6] }, aL: 10, aR: 40 }, fx: [["heart", 44, 150, 14], ["heart", 330, 140, 11]] },
    { id: "04", text: "りょうかい！", t: { fill: GR, size: 46, font: "maru" }, c: { eyes: "dot", mouth: "open", arms: { r: [165, 30, -10] }, aL: 0, aR: 24 }, fx: [["check", 322, 140, 0.9], ["burst", 300, 160, 3, 30, 42, -150, -100]] },
    { id: "05", text: "よろしくね", t: { fill: P, size: 48 }, c: { eyes: "wink", mouth: "smile", rot: -6, arms: { l: [-60, 26, -4], r: [130, 30, 6] } }, fx: [["sparkle", 330, 140, 0.9], ["flower", 46, 160, "#ffb3c8"]] },
    { id: "06", text: "おつかれさま", t: { fill: O, size: 44 }, c: { eyes: "closed", mouth: "w", arms: { l: [-50, 26], r: [-50, 28] }, hold: { r: ["cup", -30, -8] }, aL: -30, aR: 30, x: 176 }, fx: [["steam", 300, 200]] },
    { id: "07", text: "ごめんね", t: { fill: BL, size: 50 }, c: { eyes: "teary", mouth: "wavy", aL: -52, aR: 52, aLen: 32, gillDroop: 30, arms: { l: [-30, 24], r: [-30, 24] }, rot: 6, sy: 0.95 }, fx: [["sweatbig", 320, 150]] },
    { id: "08", text: "やったー！", t: { fill: O, size: 50, font: "maru" }, c: { eyes: "happy", mouth: "big", arms: { l: [160, 32], r: [160, 32] }, aL: -32, aR: 32, aLen: 48, y: 186, sy: 1.06 }, back: [["shadow", 185, 300, 80]], fx: [["confetti", [[40, 120, "#ff7a9c", 20], [70, 160, "#ffe673", -30], [320, 120, "#8ee08a", 40], [340, 180, "#7fd3ff", -10]]], ["lines", 120, 286, 2, 12, 60], ["lines", 250, 286, 2, 12, 120]] },
    { id: "09", text: "えらい！", t: { fill: PK, size: 54, font: "maru" }, c: { eyes: "star", mouth: "open", arms: { l: [-40, 24], r: [140, 34, 8] }, hold: { r: ["flag", 0, 0, "#ff7a9c"] }, x: 170 }, fx: [["sparkle", 44, 150, 1], ["sparkle", 336, 200, 0.6]] },
    { id: "10", text: "だいすき", t: { fill: PK, size: 52 }, c: { eyes: "heart", mouth: "w", blush: true, arms: { l: [-62, 32, -6], r: [-62, 32, -6] }, hold: { r: ["heart", -32, -8, 22] } }, fx: [["heart", 44, 150, 14], ["heart", 330, 140, 11], ["heart", 340, 196, 7]] },
    { id: "11", text: "いいね！", t: { fill: GR, size: 52, font: "maru" }, c: { eyes: "wink", mouth: "cat", rot: -6, arms: { r: [120, 32, 6] }, hold: { r: ["sparkle", 6, -12, 1.2] }, x: 174 }, fx: [["flower", 46, 160, "#ffe673"]] },
    { id: "12", text: "え？", t: { fill: O, size: 60, font: "maru", x: 120, y: 70 }, scene: "wall", c: { eyes: "big", mouth: "o", arms: { l: [120, 26, 8] }, aL: -6, aR: 24, x: 236, y: 218, rot: -10, scale: 0.92 }, fx: [["q", 150, 170, "?", 50]] },
    { id: "13", text: "なるほど", t: { fill: P, size: 48, x: 130, y: 62, rot: -4 }, c: { eyes: "dot", mouth: "o", arms: { l: [-50, 26], r: [176, 28, -16] }, x: 172 }, fx: [["bulb", 318, 130]] },
    { id: "14", text: "まって！", t: { fill: RD, size: 54, font: "maru", y: 60 }, c: { eyes: "big", eyeR: 11, mouth: "big", scale: 1.7, y: 232, aL: -20, aR: 20, arms: { l: [130, 26], r: [130, 26] } }, fx: [["sweatbig", 40, 150], ["sweatbig", 330, 150]] },
    { id: "15", text: "いまいく！", t: { fill: BL, size: 48 }, c: { eyes: "dot", mouth: "open", rot: 12, aL: 26, aR: 50, x: 200, arms: { l: [80, 28], r: [-40, 26] } }, fx: [["speed", 70, 190, 3], ["sweatbig", 330, 140]] },
    { id: "16", text: "おかえり", t: { fill: O, size: 52 }, c: { eyes: "happy", mouth: "open", arms: { l: [150, 32], r: [150, 32] }, rot: 4 }, fx: [["heart", 330, 140, 12], ["flower", 44, 160, "#ffe673"]] },
    { id: "17", text: "たのしみ！", t: { fill: PK, size: 50 }, c: { eyes: "shine", mouth: "w", blush: true, aL: -26, aR: 26, aLen: 48, arms: { l: [-60, 28, -6], r: [-60, 28, -6] } }, fx: [["note", 46, 160, 1.1], ["note", 326, 140, 0.9], ["sparkle", 330, 200, 0.6]] },
    { id: "18", text: "むり…", t: { fill: GY, size: 58, x: 150, y: 74 }, c: { eyes: "line", mouth: "frown", sy: 0.7, sx: 1.12, y: 236, aL: -72, aR: 72, aLen: 30, gloom: true, gillDroop: 40, gillSpread: 0.6, arms: { l: [86, 26], r: [86, 26] } }, back: [["shadow", 185, 290, 110]] },
    { id: "19", text: "ぷんぷん", t: { fill: RD, size: 54 }, c: { eyes: "angry", mouth: "frown", color: "#b9a6ff", cheek: "#ff7a7a", aL: -4, aR: 4, aLen: 46, sx: 1.06, sy: 1.04, arms: { l: [-10, 22, 8], r: [-10, 22, 8] } }, fx: [["anger", 322, 130, 1.3], ["anger", 50, 150, 0.9]] },
    { id: "20", text: "しょぼん", t: { fill: GY, size: 52 }, c: { eyes: "sad", mouth: "frown", aL: -60, aR: 60, aLen: 32, sy: 0.94, gillDroop: 30, arms: { l: [10, 22], r: [10, 22] } }, fx: [["cloud", 316, 120]] },
    { id: "21", text: "おめでとう！", t: { fill: PK, size: 46, font: "maru" }, c: { eyes: "happy", mouth: "big", arms: { l: [-40, 26], r: [100, 32] }, hold: { r: ["cake", 22, -4] }, aL: -28, aR: 28, aLen: 46, x: 164 }, fx: [["confetti", [[40, 120, "#ffe673", 15], [64, 160, "#7fd3ff", -25], [326, 116, "#ff7a9c", 35], [300, 150, "#8ee08a", -40]]]] },
    { id: "22", text: "だいじょうぶ？", t: { fill: BL, size: 42 }, c: { eyes: "sad", mouth: "smile", rot: -12, aL: -40, aR: 0, arms: { r: [100, 32, 6] }, x: 172 }, fx: [["sweatbig", 326, 150]] },
    { id: "23", text: "ねむい…", t: { fill: GY, size: 54 }, c: { eyes: "half", mouth: "flat", rot: 6, sy: 0.96, aL: -48, aR: 34, arms: { l: [170, 28, -14], r: [10, 22] } }, fx: [["bubble", 300, 140], ["z", 40, 170, 0.9]] },
    { id: "24", text: "またね！", t: { fill: O, size: 52 }, c: { eyes: "wink", mouth: "open", arms: { r: [150, 32, 6] }, hold: { r: ["hanky", 0, -4] }, aL: -16, aR: 40, rot: -4, x: 176 }, fx: [["sparkle", 46, 160, 0.9], ["lines", 300, 110, 2, 14, -40]] },
  ];
  P2.bubble = (x, y) => `<circle cx="${x}" cy="${y}" r="18" fill="#e6f5ff" stroke="${INK}" stroke-width="3.5"/><circle cx="${x - 6}" cy="${y - 6}" r="4" fill="#fff"/>`;
  const COVER = { id: "main", c: { eyes: "happy", mouth: "open", arms: { r: [150, 30, 6] }, aR: 30, y: 194 }, fx: [["sparkle", 326, 90, 0.9], ["sparkle", 44, 110, 0.6]] };
  const SHEET = [
    { c: { eyes: "dot" } }, { c: { eyes: "happy", mouth: "open", arms: { r: [150, 30, 6] } } }, { c: { eyes: "closed", mouth: "w", rot: 10 } }, { c: { eyes: "big", mouth: "o", arms: { l: [160, 32], r: [160, 32] } } },
    { c: { eyes: "angry", mouth: "frown", aL: -4, aR: 4 } }, { c: { eyes: "sad", mouth: "frown", aL: -60, aR: 60, aLen: 32 } }, { c: { eyes: "cry", mouth: "big" } }, { c: { eyes: "heart", mouth: "cat", blush: true } },
  ];
  return { character, STICKERS, COVER, SHEET, PROPS: P2, TITLE: "ウミウシのヌディ (Nudi)", baseY: 214, baseScale: 1.0 };
}
