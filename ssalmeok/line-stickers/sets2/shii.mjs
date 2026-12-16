// 2호 v2: しいたけのシイ — 일상 대화 24장 (팔·소품·장면 연기)
export function make(h) {
  const { INK, LW, eyes, mouth, arm, PROPS } = h;
  const CAP = "#a8714f", CAPD = "#8e5c3f", CAPL = "#c48d68", SPECK = "#f3e4cc", GILL = "#ecd6b2", STEM = "#fbf1dc", STEMD = "#efdcbc", CHEEK = "#ffb0a6";

  function character(o = {}) {
    const capRot = o.capRot ?? 0, capY = o.capY ?? 0;
    const A = { l: [28, 24, 0], r: [28, 24, 0], ...(o.arms ?? {}) };
    const feet = o.noFeet ? "" : `<ellipse cx="-24" cy="72" rx="15" ry="9" fill="${STEM}" stroke="${INK}" stroke-width="${LW}"/><ellipse cx="24" cy="72" rx="15" ry="9" fill="${STEM}" stroke="${INK}" stroke-width="${LW}"/>`;
    const stem = `<path d="M -50 -14 C -58 22 -60 54 -46 66 C -18 76 18 76 46 66 C 60 54 58 22 50 -14 Z" fill="${STEM}" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/>
      <path d="M 34 -8 C 44 22 44 48 38 62 C 44 60 48 56 50 50 C 54 30 52 8 46 -10 Z" fill="${STEMD}"/>`;
    const face = `
      <ellipse cx="-33" cy="38" rx="10" ry="6" fill="${o.cheek ?? CHEEK}" opacity="0.9"/><ellipse cx="33" cy="38" rx="10" ry="6" fill="${o.cheek ?? CHEEK}" opacity="0.9"/>
      ${o.blush ? `<path d="M -40 34 l -4 6 M -33 34 l -4 6 M -26 34 l -4 6 M 30 34 l -4 6 M 37 34 l -4 6 M 44 34 l -4 6" stroke="#ff7a7a" stroke-width="2.5" stroke-linecap="round"/>` : ""}
      ${o.gloom ? `<path d="M -30 2 L -30 14 M -18 0 L -18 12 M -6 0 L -6 10" stroke="#9d8ab8" stroke-width="3" stroke-linecap="round" opacity="0.7"/>` : ""}
      ${eyes(o.eyes ?? "dot", 21, o.ey ?? 20, { eyeR: 8, ...o })}
      ${mouth(o.mouth ?? "smile", 38, o)}${o.acc ?? ""}`;
    const cap = `<g transform="translate(0 ${capY}) rotate(${capRot} 0 -24) translate(0 -14) scale(0.88) translate(0 14)">
      <ellipse cx="0" cy="-20" rx="98" ry="15" fill="${GILL}" stroke="${INK}" stroke-width="${LW}"/>
      <path d="M -112 -24 C -116 -76 -62 -110 0 -110 C 62 -110 116 -76 112 -24 C 84 -10 -84 -10 -112 -24 Z" fill="${CAP}" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/>
      <path d="M -104 -30 C -70 -18 70 -18 104 -30 C 108 -40 108 -48 106 -54 C 70 -36 -70 -36 -106 -54 C -108 -46 -108 -38 -104 -30 Z" fill="${CAPD}"/>
      <path d="M -78 -72 C -60 -94 -30 -102 -6 -102 C -30 -96 -56 -86 -70 -66 Z" fill="${CAPL}"/>
      ${[[-52, -78, 7, 4], [-10, -90, 6, 3.5], [34, -82, 8, 4.5], [70, -60, 6, 3.5], [-80, -50, 5, 3], [6, -62, 5, 3], [50, -46, 4.5, 3], [-34, -52, 4.5, 2.8]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${SPECK}" transform="rotate(${x % 40} ${x} ${y})"/>`).join("")}
    </g>`;
    const al = arm(-48, 24, -1, A.l[0], A.l[1], STEM, { bend: A.l[2] ?? 0 });
    const ar = arm(48, 24, 1, A.r[0], A.r[1], STEM, { bend: A.r[2] ?? 0 });
    const held = (side, hnd) => { const p = o.hold?.[side]; if (!p) return ""; const [n, dx = 0, dy = 0, ...rest] = p; return PROPS[n](hnd[0] + dx, hnd[1] + dy, ...rest); };
    const behind = o.armsBehind ? al.svg + ar.svg : "";
    const front = o.armsBehind ? "" : al.svg + ar.svg;
    const handsTop = o.handsOverProps ? "" : "";
    return `${behind}${feet}${stem}${face}${cap}${o.propsUnder ? held("l", al.hand) + held("r", ar.hand) + front : front + held("l", al.hand) + held("r", ar.hand)}${handsTop}`;
  }

  const OR = "#e8735c", PK = "#ef5d8a", GR = "#3e9e62", BL = "#3f7fd1", BR = "#9a6440", GY = "#8a7d74";
  const STICKERS = [
    { id: "01", text: "こんにちは", t: { fill: OR, x: 120, y: 62, rot: -6 }, c: { eyes: "happy", mouth: "open", arms: { r: [150, 40, 6] }, capRot: -6 }, fx: [["sparkle", 330, 118, 0.9], ["lines", 300, 90, 2, 16, -40]] },
    { id: "02", text: "はーい", t: { fill: GR, x: 112, y: 70, size: 54, rot: -8 }, c: { eyes: "closed", mouth: "open", arms: { r: [172, 44] }, capY: -4, rot: 4 }, fx: [["burst", 250, 62, 3, 18, 30, -150, -30]] },
    { id: "03", text: "おねがい！", t: { fill: PK, y: 56 }, c: { eyes: "shine", mouth: "w", blush: true, arms: { l: [-38, 30, -4], r: [-38, 30, -4] }, rot: -4 }, fx: [["sparkle", 46, 150, 0.8, "#ffc2d4"], ["sparkle", 326, 160, 0.7, "#ffc2d4"]] },
    { id: "04", text: "すごい！", t: { fill: OR, y: 56, size: 52, font: "maru" }, c: { eyes: "star", mouth: "big", arms: { l: [160, 40], r: [160, 40] }, capY: -6 }, fx: [["burst", 185, 196, 7, 150, 170, -170, -10], ["sparkle", 40, 120, 0.9], ["sparkle", 332, 120, 0.9]] },
    { id: "05", text: "ナイス！", t: { fill: GR, x: 116, y: 64, rot: -8, font: "maru", size: 48 }, c: { eyes: "wink", mouth: "open", arms: { r: [120, 40, 6] }, hold: { r: ["sparkle", 10, -16, 1.3] }, rot: 6, x: 170 } },
    { id: "06", text: "ファイト！", t: { fill: "#e0453b", y: 56, font: "maru", size: 48 }, c: { eyes: "angry", mouth: "open", arms: { l: [150, 40], r: [110, 38] }, hold: { l: ["pompom", 0, 0, "#ffd84d"], r: ["pompom", 0, 0, "#ff8aa6"] } } },
    { id: "07", text: "よかった〜", t: { fill: OR, x: 150, y: 60, rot: -4 }, c: { eyes: "closed", mouth: "w", arms: { l: [-30, 26], r: [-30, 26] }, capRot: -8, sy: 0.96 }, fx: [["flower", 44, 150, "#ffd84d"], ["flower", 330, 170, "#ffb3c8"], ["steam", 300, 110, "#f1c6a8"]] },
    { id: "08", text: "うれしい", t: { fill: PK, y: 56, size: 50 }, c: { eyes: "happy", mouth: "open", blush: true, arms: { l: [150, 40], r: [150, 40] }, y: 182, rot: -4 }, back: [["shadow", 185, 296, 60]], fx: [["heart", 46, 160, 14], ["heart", 330, 140, 11], ["lines", 120, 280, 2, 12, 60], ["lines", 240, 280, 2, 12, 120]] },
    { id: "09", text: "かわいい！", t: { fill: PK, y: 56 }, c: { eyes: "heart", mouth: "cat", blush: true, arms: { l: [-12, 22, 6], r: [-12, 22, 6] }, capRot: 4 }, fx: [["heart", 330, 150, 13], ["sparkle", 44, 150, 0.8, "#ffc2d4"]] },
    { id: "10", text: "おいしい！", t: { fill: OR, x: 120, y: 60, rot: -6 }, c: { eyes: "happy", mouth: "open", arms: { r: [120, 36], l: [-20, 30] }, hold: { r: ["spoon", 0, 6, 20] }, x: 170 }, fx: [["bowl", 300, 262], ["sparkle", 326, 150, 0.8], ["steam", 286, 220]] },
    { id: "11", text: "おなかすいた", t: { fill: GY, y: 52, size: 42 }, c: { eyes: "half", mouth: "wavy", arms: { l: [-40, 30, -4], r: [-40, 30, -4] }, capY: 8, capRot: -8, sy: 0.94, gloom: true }, fx: [["q", 316, 250, "ぐ〜", 30, "#c9905f"]] },
    { id: "12", text: "いまどこ？", t: { fill: BL, x: 128, y: 60, rot: -5 }, c: { eyes: "dot", mouth: "o", arms: { r: [150, 30, 8] }, hold: { r: ["phone", -2, 0, -14] }, rot: -6, x: 175 }, fx: [["pin", 326, 140]] },
    { id: "13", text: "もうすぐつく！", t: { fill: BL, y: 52, size: 42 }, c: { eyes: "dot", mouth: "open", arms: { l: [70, 34], r: [-50, 30] }, rot: 14, x: 205, capRot: -10 }, fx: [["speed", 82, 170, 3], ["sweatbig", 300, 150]] },
    { id: "14", text: "おさきに！", t: { fill: GR, x: 120, y: 62, rot: -6 }, c: { eyes: "wink", mouth: "smile", arms: { r: [150, 40, 6], l: [10, 32] }, hold: { l: ["bag", 0, 18] }, rot: 8, x: 190 }, fx: [["lines", 300, 110, 2, 16, -40], ["speed", 60, 200, 2]] },
    { id: "15", text: "ひまー", t: { fill: GY, x: 120, y: 70, size: 56, rot: -4 }, c: { eyes: "line", mouth: "flat", sy: 0.78, sx: 1.08, y: 222, capRot: 16, capY: 14, arms: { l: [70, 26], r: [70, 26] }, noFeet: true }, back: [["shadow", 185, 300, 90]], fx: [["q", 316, 160, "…", 44, "#8a7d74"]] },
    { id: "16", text: "そうなの？", t: { fill: BL, x: 128, y: 70, rot: -6 }, scene: "wall", c: { eyes: "big", mouth: "o", arms: { l: [120, 30, 8] }, x: 252, y: 214, rot: -14 }, fx: [["q", 140, 170, "?", 52]] },
    { id: "17", text: "ほんとに！？", t: { fill: OR, x: 185, y: 60, size: 50, font: "maru" }, c: { eyes: "big", eyeR: 10, mouth: "big", scale: 2.0, y: 150, noFeet: true }, fx: [["burst", 185, 200, 5, 150, 172, -20, 20], ["burst", 185, 200, 5, 150, 172, 160, 200]] },
    { id: "18", text: "www", t: { fill: GR, x: 300, y: 76, size: 62, rot: 10 }, c: { eyes: "cry", mouth: "big", arms: { l: [-40, 30], r: [-40, 30] }, rot: -18, x: 165, capRot: -14 }, fx: [["lines", 40, 140, 3, 16, -20], ["lines", 300, 170, 3, 16, 20]] },
    { id: "19", text: "えーん", t: { fill: BL, y: 56, size: 54 }, c: { eyes: "cry", mouth: "big", arms: { l: [30, 30], r: [150, 34, -8] }, hold: { r: ["tissue", 0, -4] }, capRot: 8, capY: 4 } },
    { id: "20", text: "ドキドキ", t: { fill: PK, y: 56 }, c: { eyes: "shine", mouth: "wavy", blush: true, arms: { l: [-48, 32, -6], r: [-48, 32, -6] }, hold: { r: ["heart", -18, -6, 16] } }, fx: [["heart", 330, 150, 10], ["heart", 46, 170, 8], ["lines", 300, 200, 2, 14, -30]] },
    { id: "21", text: "よしよし", t: { fill: OR, x: 116, y: 64, rot: -6 }, c: { eyes: "closed", mouth: "smile", arms: { r: [130, 46, 10] }, rot: 8, x: 160 }, fx: [["flower", 316, 250, "#ffb3c8", 1.6], ["heart", 320, 140, 10], ["lines", 290, 166, 2, 12, 30]] },
    { id: "22", text: "おだいじに", t: { fill: BL, y: 56 }, c: { eyes: "sad", mouth: "smile", arms: { l: [-40, 32], r: [80, 40] }, hold: { r: ["cup", 18, -2] }, capRot: -6, x: 172 }, fx: [["steam", 290, 196], ["bandaid", 56, 150]] },
    { id: "23", text: "こまった…", t: { fill: GY, x: 124, y: 64, rot: -4 }, c: { eyes: "sad", mouth: "wavy", arms: { r: [178, 40, -18], l: [-20, 30] }, x: 176, capY: 4 }, fx: [["sweatbig", 300, 150], ["sweatbig", 330, 190]] },
    { id: "24", text: "いってらっしゃい", t: { fill: OR, y: 54, size: 42 }, c: { eyes: "happy", mouth: "open", arms: { l: [150, 40, -6], r: [130, 40, 6] }, rot: -4 }, fx: [["heart", 46, 160, 11], ["sparkle", 330, 150, 0.8]] },
  ];
  const COVER = { id: "main", c: { eyes: "happy", mouth: "open", arms: { r: [150, 40, 6] }, capRot: -6, y: 192 }, fx: [["sparkle", 326, 90, 0.9], ["sparkle", 44, 110, 0.6]] };
  const SHEET = [
    { c: { eyes: "dot" } }, { c: { eyes: "happy", mouth: "open", arms: { r: [150, 40, 6] } } }, { c: { eyes: "closed", mouth: "w", rot: 10, capRot: -10 } }, { c: { eyes: "big", mouth: "o", arms: { l: [160, 40], r: [160, 40] } } },
    { c: { eyes: "angry", mouth: "open" } }, { c: { eyes: "sad", mouth: "frown", capY: 6 } }, { c: { eyes: "cry", mouth: "big" } }, { c: { eyes: "heart", mouth: "cat", blush: true, arms: { l: [-12, 22, 6], r: [-12, 22, 6] } } },
  ];
  return { character, STICKERS, COVER, SHEET, TITLE: "しいたけのシイ (Shii)", baseY: 196, baseScale: 1.12 };
}
