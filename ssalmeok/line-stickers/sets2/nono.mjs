// 5호: ミノムシのノノ — 추운 날의 가족 연락 24장
import { props2 } from "./_props2.mjs";
export function make(h) {
  const { INK, LW, eyes, mouth, armSoft, PROPS } = h;
  const SKIN = "#fff0d4", CHEEK = "#ffab9f", WOOL = "#fffaf0";
  const C = { y: "#eabf62", o: "#e08e54", r: "#cf6f55", g: "#a9b867" };
  const leaf = (x, y, r, c, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M 0 -26 C 24 -18 26 12 0 34 C -26 12 -24 -18 0 -26 Z" fill="${c}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/><path d="M 0 -8 L 0 20" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" opacity="0.4"/></g>`;
  const twig = (x1, y1, x2, y2) => `<path d="M ${x1} ${y1} L ${x2} ${y2}" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M ${x1} ${y1} L ${x2} ${y2}" stroke="#a5754d" stroke-width="6" stroke-linecap="round"/>`;
  // 나뭇잎 외투: 아래 줄부터 위로 겹쳐 쌓기
  const COAT = `<path d="M 0 -96 C 50 -96 78 -56 78 2 C 78 56 46 88 0 88 C -46 88 -78 56 -78 2 C -78 -56 -50 -96 0 -96 Z" fill="#a87a52" stroke="${INK}" stroke-width="${LW}"/>`
    + leaf(-34, 66, 14, C.o) + leaf(34, 66, -14, C.y) + leaf(0, 70, 0, C.g)
    + leaf(-60, 38, 16, C.y) + leaf(60, 38, -16, C.r) + leaf(-22, 44, 5, C.r) + leaf(22, 44, -5, C.o)
    + leaf(-68, 2, 12, C.g) + leaf(68, 2, -12, C.o)
    + leaf(-62, -34, 28, C.r) + leaf(62, -34, -28, C.y)
    + leaf(-38, -66, 56, C.y) + leaf(38, -66, -56, C.g) + leaf(0, -78, 180, C.o);

  function character(o = {}) {
    const A = { l: [46, 26, 0], r: [46, 26, 0], ...(o.arms ?? {}) };
    const tuck = o.tuck, ry = tuck ? 27 : 44, cy = tuck ? -24 : -18;
    const hood = `<ellipse cx="0" cy="${cy}" rx="${tuck ? 60 : 65}" ry="${ry + 12}" fill="${WOOL}" stroke="${INK}" stroke-width="${LW}"/><ellipse cx="0" cy="${cy}" rx="${tuck ? 49 : 54}" ry="${ry}" fill="${SKIN}" stroke="${INK}" stroke-width="3.2"/>`;
    const ch = tuck ? "" : `<ellipse cx="-37" cy="-3" rx="10" ry="6.5" fill="${o.cheek ?? CHEEK}"/><ellipse cx="37" cy="-3" rx="10" ry="6.5" fill="${o.cheek ?? CHEEK}"/>${o.blush ? `<path d="M -42 -6 l -4 6 M -35 -6 l -4 6 M 38 -6 l -4 6 M 45 -6 l -4 6" stroke="#f26a6a" stroke-width="2.6" stroke-linecap="round"/>` : ""}`;
    const face = `${ch}${eyes(o.eyes ?? "dot", 22, o.ey ?? (tuck ? -24 : -22), { eyeR: 9, ...o })}${tuck ? "" : mouth(o.mouth ?? "smile", -4, o)}`;
    const mask = o.mask ? `<path d="M -50 -12 L -26 -8 M 50 -12 L 26 -8" stroke="${INK}" stroke-width="3"/><path d="M -27 -10 Q 0 -18 27 -10 L 24 12 Q 0 24 -24 12 Z" fill="#fff" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/><path d="M -14 -1 L 14 -1 M -12 7 L 12 7" stroke="#c9d9ea" stroke-width="3" stroke-linecap="round"/>` : "";
    const thread = o.thread ? `<path d="M 0 -108 L 0 ${-108 - o.thread}" stroke="${INK}" stroke-width="4"/>` : "";
    const none = { svg: "", hand: [0, 0] };
    const al = o.noArms ? none : armSoft(-66, 22, -1, A.l[0], A.l[1], SKIN, { bend: A.l[2] ?? 0, w: 17, hr: 13 });
    const ar = o.noArms ? none : armSoft(66, 22, 1, A.r[0], A.r[1], SKIN, { bend: A.r[2] ?? 0, w: 17, hr: 13 });
    const held = (side, hnd) => { const p = o.hold?.[side]; if (!p) return ""; const [n, dx = 0, dy = 0, ...rest] = p; return PROPS[n](hnd[0] + dx, hnd[1] + dy, ...rest); };
    return `${thread}${twig(-70, 74, 60, 92)}${COAT}${twig(40, 92, 82, 60)}${hood}${face}${mask}${al.svg}${ar.svg}${held("l", al.hand)}${held("r", ar.hand)}`;
  }

  const OR = "#dc6238", PK = "#e0557f", GR = "#4b8a3f", BL = "#3474bf", GY = "#7a6c60", PU = "#6f5fc0", RD = "#d8402f";
  // 왼쪽 글자 + 오른쪽 캐릭터(L·R) / 위 글자(T·M)
  const L = (fill, size = 46, o = {}) => ({ fill, size, x: 94, y: 66, font: "maru", rot: -4, ...o });
  const L5 = (fill, size = 42) => L(fill, size, { x: 112, y: 54 });
  const T = (fill, size = 50, o = {}) => ({ fill, size, y: 56, font: "maru", ...o });
  const R = { x: 258, y: 184, scale: 1.18 }, R5 = { x: 262, y: 194, scale: 1.1 }, M = { y: 198, scale: 1.02 };
  const STICKERS = [
    { id: "01", text: "いまから\n帰るね", t: L(OR), c: { ...R, eyes: "happy", mouth: "open", rot: 6, arms: { l: [34, 32], r: [16, 25] }, hold: { l: ["bag", -10, 20] } }, fx: [["moon", 48, 190, 1.1], ["speed", 92, 240, 3]] },
    { id: "02", text: "ごはん\nいる？", t: L(OR, 50), c: { ...R, eyes: "dot", mouth: "open", rot: -5, arms: { l: [72, 30], r: [12, 25] }, hold: { l: ["paddle", -4, -6, -24] } }, fx: [["bowl", 74, 262], ["vapor", 56, 224]] },
    { id: "03", text: "ごはん\nいらないよ", t: L5(GY), c: { ...R5, eyes: "closed", mouth: "smile", arms: { l: [96, 30], r: [12, 25] } }, fx: [["bowl", 78, 254], ["batsu", 78, 206, 1.1]] },
    { id: "04", text: "ごはん\nできたよ！", t: L5(RD), c: { ...R5, eyes: "happy", mouth: "big", arms: { l: [70, 30], r: [140, 34] } }, fx: [["pot", 94, 262, 1], ["vapor", 76, 206]] },
    { id: "05", text: "お風呂わいたよ", t: T(BL, 47), c: { eyes: "closed", mouth: "w", blush: true, y: 190, scale: 1.04, noArms: true }, fx: [["tub"], ["duck", 280, 208, 1.15], ["vapor", 34, 180, "#a9c9e8"]] },
    { id: "06", text: "買い物\nしてくるね", t: L5(GR), c: { ...R5, eyes: "wink", mouth: "open", rot: 5, arms: { l: [46, 34], r: [140, 34] }, hold: { l: ["ecobag", -22, 10, 1.15] } } },
    { id: "07", text: "なにか\n買ってく？", t: L5(BL, 43), c: { ...R5, eyes: "dot", mouth: "o", rot: -5, arms: { l: [104, 32], r: [12, 25] }, hold: { l: ["phone", -8, -10, -10] } }, fx: [["onigiri", 60, 232, 1.2]] },
    { id: "08", text: "お迎え\nお願い！", t: L(PK, 46), c: { ...R, eyes: "shine", mouth: "wavy", blush: true, arms: { l: [-56, 34, -4], r: [-56, 34, -4] } }, fx: [["sparkle", 52, 186, 1.4], ["sparkle", 112, 228, 0.9], ["sparkle", 46, 262, 0.8]] },
    { id: "09", text: "迎えに行くね！", t: T(OR, 47), back: [["carback"]], c: { eyes: "happy", mouth: "open", x: 186, y: 190, scale: 0.8, noArms: true }, fx: [["car"]] },
    { id: "10", text: "駅に\n着いたよ", t: L(GR, 47), c: { ...R5, eyes: "happy", mouth: "open", arms: { l: [128, 34], r: [128, 34] } }, fx: [["train", 72, 232, 1.2]] },
    { id: "11", text: "遅く\nなりそう…", t: L5(GY), c: { ...R5, eyes: "teary", mouth: "frown", arms: { l: [-40, 28], r: [-40, 28] }, rot: 4 }, fx: [["clock", 76, 218, 1.5, 270, 0], ["sweatbig", 140, 176]] },
    { id: "12", text: "先に\n食べてて", t: L(GR, 47), c: { ...R, eyes: "wink", mouth: "smile", arms: { l: [84, 32], r: [12, 25] }, hold: { l: ["onigiri", -18, -4, 1.2] } }, fx: [["sparkle", 54, 196, 1.2]] },
    { id: "13", text: "先に寝るね", t: T(PU, 52), back: [["pillow", 185, 190, 136]], c: { eyes: "closed", mouth: "o", y: 202, scale: 0.95, noArms: true, rot: -5 }, fx: [["futon", 234, "#bcb6ea", "#938bd0"], ["moon", 326, 106, 1.15], ["z", 280, 150, 1.1]] },
    { id: "14", text: "さむっ！", t: T(BL, 60, { y: 62 }), c: { tuck: true, eyes: "teary", y: 200, scale: 1.04, arms: { l: [-62, 34, -4], r: [-62, 34, -4] } }, fx: [["shiver", 64, 160, 1], ["shiver", 306, 160, -1], ["flake", 34, 128, 1.1], ["flake", 336, 126, 1.1], ["flake", 30, 264, 0.8], ["flake", 340, 264, 0.8]] },
    { id: "15", text: "布団から\n出られない", t: T(PU, 44, { y: 42 }), back: [["pillow", 185, 204, 146]], c: { tuck: true, eyes: "half", y: 212, scale: 0.9, noArms: true }, fx: [["futon", 224, "#f5b9a6", "#d98d78"], ["flake", 38, 162, 1], ["flake", 332, 162, 1]] },
    { id: "16", text: "カイロ\n持った？", t: L(OR, 47), c: { ...R, eyes: "dot", mouth: "open", arms: { l: [92, 34], r: [12, 25] }, hold: { l: ["kairo", -24, -2, -8, 1.15] } }, fx: [["sparkle", 40, 186, 1]] },
    { id: "17", text: "風邪\nひいたかも", t: L5(GY), c: { ...R5, eyes: "half", mask: true, cheek: "#ff8a80", arms: { l: [70, 28], r: [-30, 26] }, hold: { l: ["thermo", -16, -4, -30] }, rot: 5 }, fx: [["dizzy", 52, 200]] },
    { id: "18", text: "鍋にしよう！", t: T(RD, 52), c: { eyes: "star", mouth: "open", y: 180, scale: 0.94, arms: { l: [120, 34], r: [120, 34] } }, fx: [["pot", 185, 262, 1.25], ["vapor", 46, 216], ["vapor", 290, 216]] },
    { id: "19", text: "いま電車", t: T(BL, 54, { y: 300 }), back: [["straps"]], c: { eyes: "smallDot", mouth: "smile", y: 156, scale: 0.86, rot: -7, thread: 40, arms: { l: [20, 24], r: [20, 24] } }, fx: [["speed", 70, 160, 3]] },
    { id: "20", text: "りょーかい！", t: T(GR, 52), c: { ...M, eyes: "dot", mouth: "open", arms: { l: [30, 26], r: [156, 40, 14] }, x: 172 }, fx: [["check", 314, 222, 1.4]] },
    { id: "21", text: "カギ\nしめた？", t: L(RD, 48), c: { ...R, eyes: "big", mouth: "o", rot: -6, arms: { l: [100, 32], r: [12, 25] }, hold: { l: ["key", -10, 6, 24, 1.15] } } },
    { id: "22", text: "気をつけてね", t: T(PK, 52), c: { ...M, eyes: "happy", mouth: "smile", arms: { l: [-40, 28], r: [136, 38, 6] }, rot: -3 }, fx: [["heart", 44, 160, 19], ["flower", 324, 252, "#ffb3c8", 1.6], ["heart", 58, 246, 12]] },
    { id: "23", text: "ただいま", t: L(OR, 47, { x: 96, y: 104, rot: -6 }), back: [["branch"]], c: { x: 256, y: 186, scale: 1.08, eyes: "happy", mouth: "big", thread: 34, rot: -8, arms: { l: [118, 36], r: [118, 36] } }, fx: [["house", 70, 238, 1.4]] },
    { id: "24", text: "いってきます", t: T(GR, 52), c: { ...M, eyes: "dot", mouth: "open", arms: { l: [30, 28], r: [142, 40, 6] }, hold: { l: ["bag", -8, 18] }, rot: 7, x: 196 }, fx: [["speed", 60, 156, 3], ["sparkle", 336, 238, 1.2]] },
  ];
  const COVER = { id: "main", c: { eyes: "happy", mouth: "open", arms: { l: [40, 26], r: [138, 38, 6] }, y: 172 } };
  const SHEET = [
    { c: { eyes: "dot" } }, { c: { eyes: "happy", mouth: "open", arms: { r: [138, 38, 6] } } }, { c: { eyes: "closed", mouth: "w", rot: 8 } }, { c: { tuck: true, eyes: "teary", arms: { l: [-62, 34, -4], r: [-62, 34, -4] } } },
    { c: { eyes: "shine", mouth: "wavy", blush: true, arms: { l: [-56, 34, -4], r: [-56, 34, -4] } } }, { c: { eyes: "half", mask: true } }, { c: { eyes: "big", mouth: "o" } }, { c: { eyes: "wink", mouth: "smile" } },
  ];
  return { pad: 24, character, STICKERS, COVER, SHEET, PROPS: props2(h), TITLE: "ミノムシのノノ (Nono)", baseY: 176, baseScale: 1.2 };
}
