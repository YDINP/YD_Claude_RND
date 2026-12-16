// 4호: しいたけのシイ お仕事敬語 — 업무용 존댓말 24장 (2호 캐릭터 + 넥타이)
import { make as makeShii } from "./shii.mjs";
import { props2 } from "./_props2.mjs";
export function make(h) {
  const { INK } = h;
  const base = makeShii({ ...h, arm: h.armSoft });
  const TIE = `<path d="M -7 55 L 7 55 L 4 62 L 9 79 L 0 87 L -9 79 L -4 62 Z" fill="#4f7fc9" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M -5 71 L 5 66" stroke="#cfe0fb" stroke-width="3.5" stroke-linecap="round"/>`;
  const GLASSES = `<g fill="none" stroke="${INK}" stroke-width="3.5"><circle cx="-21" cy="20" r="14.5"/><circle cx="21" cy="20" r="14.5"/><path d="M -7 18 Q 0 14 7 18"/></g>`;
  const character = (o = {}) => base.character({ ...o, acc: (o.noTie ? "" : TIE) + (o.glasses ? GLASSES : "") });

  const OR = "#dc5f45", PK = "#e04e7c", GR = "#2f8a52", BL = "#2f6cbd", GY = "#75695f", PU = "#6a5ac2", RD = "#d8402f";
  const one = (fill, size = 48, o = {}) => ({ fill, size, font: "maru", y: 56, ...o });
  const two = (fill, size = 46, o = {}) => ({ fill, size, font: "maru", y: 48, ...o });
  const A = { y: 206, scale: 1.14 }, B = { y: 228, scale: 0.98 };
  const front = { l: [-30, 31, -2], r: [-30, 31, -2] }, bow = { l: [-18, 36], r: [-18, 36] };
  const STICKERS = [
    { id: "01", text: "おはよう\nございます", t: two(OR), c: { ...B, eyes: "happy", mouth: "open", arms: { r: [140, 42, 6] }, capRot: -5 }, fx: [["sun", 326, 172, 1.05]] },
    { id: "02", text: "お疲れさまです", t: one(OR, 47), c: { ...A, eyes: "closed", mouth: "smile", arms: { l: [-30, 28], r: [72, 34] }, hold: { r: ["cup", 18, -4] }, x: 168 }, fx: [["vapor", 292, 190]] },
    { id: "03", text: "承知しました！", t: one(GR, 47), c: { ...A, eyes: "dot", mouth: "open", arms: { l: [18, 28], r: [158, 34, 10] }, x: 172 }, fx: [["check", 324, 246, 1.15]] },
    { id: "04", text: "ありがとう\nございます", t: two(PK), c: { ...B, eyes: "happy", mouth: "w", blush: true, arms: front, capY: 8, capRot: -4 }, fx: [["heart", 40, 178, 17], ["heart", 332, 168, 14], ["flower", 326, 262, "#ffb3c8", 1.3]] },
    { id: "05", text: "よろしく\nお願いします", t: two(BL), c: { ...B, eyes: "closed", mouth: "smile", ey: 24, arms: bow, capY: 13, sy: 0.95 }, fx: [["sparkle", 40, 170, 1.1], ["sparkle", 334, 188, 1.3]] },
    { id: "06", text: "申し訳\nありません", t: two(GY), c: { ...B, eyes: "sad", mouth: "wavy", ey: 27, arms: bow, capY: 13, capRot: 4, sy: 0.92, y: 234 }, fx: [["sweatbig", 40, 190], ["sweatbig", 334, 172], ["sweatbig", 346, 212]] },
    { id: "07", text: "確認します", t: one(BL, 54), c: { ...A, eyes: "big", mouth: "o", arms: { l: [38, 32], r: [64, 30] }, hold: { l: ["doc", -22, -8, -10, 1], r: ["glass", 22, -18, 12, 1.05] }, x: 186 } },
    { id: "08", text: "少々お待ち\nください", t: two(OR), c: { ...B, eyes: "dot", mouth: "open", arms: { l: [112, 36], r: [112, 36] }, x: 168 }, fx: [["hourglass", 316, 246, 1.15], ["sweatbig", 40, 180]] },
    { id: "09", text: "お先に\n失礼します", t: two(GR), c: { ...B, eyes: "wink", mouth: "open", arms: { r: [138, 42, 6], l: [22, 32] }, hold: { l: ["bag", -6, 16] }, rot: 5, x: 192 }, fx: [["speed", 70, 190, 3]] },
    { id: "10", text: "会議中です", t: one(BL, 52, { y: 50 }), back: [["monitor"]], c: { eyes: "dot", mouth: "open", arms: { l: [30, 24], r: [120, 34, 4] }, x: 158, y: 198, scale: 0.88 }, fx: [["tiles", 262, 96]] },
    { id: "11", text: "本日は在宅です", t: one(PU, 46), c: { y: 196, scale: 1.06, eyes: "smallDot", mouth: "w", arms: { l: [50, 30], r: [50, 30] }, noFeet: true, x: 150, noTie: true }, fx: [["desk", 262], ["laptop", 266, 252, 0.95], ["cup", 60, 248], ["house", 322, 124, 1]] },
    { id: "12", text: "頑張ります！", t: one(RD, 52), c: { ...A, eyes: "angry", mouth: "open", arms: { l: [146, 38], r: [146, 38] } }, fx: [["fire", 38, 244, 1.2], ["fire", 332, 244, 1.2]] },
    { id: "13", text: "休憩を\nいただきます", t: two(GR), c: { ...B, eyes: "happy", mouth: "cat", arms: { l: [56, 34], r: [56, 34] }, hold: { l: ["onigiri", -18, -6, 1], r: ["cup", 20, -4] } }, fx: [["vapor", 294, 208]] },
    { id: "14", text: "戻りました", t: one(OR, 54), back: [["door", 185, 194]], c: { eyes: "happy", mouth: "open", arms: { l: [28, 26], r: [138, 38, 6] }, scale: 0.98, y: 224, rot: 4, x: 190 }, fx: [["speed", 62, 206, 3], ["sparkle", 332, 150, 1.2]] },
    { id: "15", text: "お送りしました", t: one(BL, 47), c: { ...A, eyes: "happy", mouth: "open", arms: { l: [20, 28], r: [112, 38] }, x: 150, rot: -3 }, fx: [["mail", 318, 166, -16, 1.15], ["lines", 262, 226, 2, 18, -30]] },
    { id: "16", text: "拝見しました", t: one(PU, 52), c: { ...A, eyes: "dot", mouth: "smile", glasses: true, arms: { l: [-20, 30], r: [66, 30] }, hold: { r: ["doc", 22, 2, 8, 1.1] }, x: 166 }, fx: [["check", 326, 136, 0.95]] },
    { id: "17", text: "助かります！", t: one(PK, 52), c: { ...A, eyes: "shine", mouth: "open", blush: true, arms: front }, fx: [["sparkle", 38, 150, 1.4], ["sparkle", 334, 138, 1.2], ["heart", 336, 222, 16], ["sparkle", 46, 246, 0.9]] },
    { id: "18", text: "問題ありません", t: one(GR, 47), c: { ...A, eyes: "wink", mouth: "open", arms: { l: [-30, 28], r: [84, 34] }, hold: { r: ["maru", 26, -4, 1.1] }, x: 162 } },
    { id: "19", text: "いかが\nでしょうか？", t: two(BL), c: { ...B, eyes: "dot", mouth: "smile", rot: -6, arms: { l: [-20, 28], r: [74, 34] }, hold: { r: ["doc", 22, -2, 10, 1] }, x: 168 }, fx: [["q", 42, 220, "?", 60]] },
    { id: "20", text: "少し遅れます", t: one(RD, 52), c: { y: 206, scale: 1.06, eyes: "teary", mouth: "wavy", arms: { l: [78, 34], r: [-40, 28] }, rot: 10, x: 190, capRot: -6 }, fx: [["clock", 326, 252, 1.15, 270, 60], ["speed", 60, 234, 3], ["sweatbig", 54, 150]] },
    { id: "21", text: "お大事に\nなさってください", t: two(PK, 43), c: { ...B, eyes: "sad", mouth: "smile", arms: { l: [-30, 28], r: [72, 34] }, hold: { r: ["cup", 18, -4] }, x: 168 }, fx: [["vapor", 284, 208], ["flower", 40, 226, "#ffb3c8", 1.6]] },
    { id: "22", text: "お手すきの際に", t: one(GY, 47), c: { ...A, eyes: "closed", mouth: "w", arms: { l: [-30, 26], r: [58, 32] }, capRot: -6, x: 160 }, fx: [["clock", 314, 240, 1.4, 90, 0], ["note", 322, 168, 1.3]] },
    { id: "23", text: "後ほど\nご連絡します", t: two(BL), c: { ...B, eyes: "dot", mouth: "smile", arms: { l: [14, 28], r: [120, 34, 8] }, hold: { r: ["phone", 4, -2, 10] }, x: 172 }, fx: [["dots", 304, 170, "#2f6cbd"]] },
    { id: "24", text: "本日お休みを\nいただきます", t: two(PU, 44), back: [["pillow", 185, 226, 140]], c: { eyes: "half", mouth: "wavy", cheek: "#ff8f8f", scale: 0.86, y: 212, noFeet: true, noTie: true, arms: { l: [10, 10], r: [10, 10] } }, fx: [["futon", 260], ["thermo", 320, 180, 30], ["sweatbig", 48, 186]] },
  ];
  const COVER = { id: "main", c: { eyes: "happy", mouth: "open", arms: { l: [-20, 28], r: [140, 42, 6] }, y: 192, capRot: -4 } };
  const SHEET = [
    { c: { eyes: "dot" } }, { c: { eyes: "happy", mouth: "open", arms: { r: [140, 42, 6] } } }, { c: { eyes: "closed", ey: 24, mouth: "smile", capY: 13, arms: front } }, { c: { eyes: "dot", glasses: true } },
    { c: { eyes: "angry", mouth: "open", arms: { l: [146, 38], r: [146, 38] } } }, { c: { eyes: "sad", mouth: "wavy", capY: 16, ey: 28, arms: front } }, { c: { eyes: "shine", mouth: "open", blush: true, arms: front } }, { c: { eyes: "wink", mouth: "open" } },
  ];
  return { pad: 24, character, STICKERS, COVER, SHEET, PROPS: props2(h), TITLE: "しいたけのシイ お仕事敬語 (Shii at Work)", baseY: 200, baseScale: 1.12 };
}
