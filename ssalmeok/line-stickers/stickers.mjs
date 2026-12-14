// 일상 대화형 24장. 글자는 짧은 일본어 (JP 스토어가 주력 시장)
const P = "#5b4fd1", PINK = "#ff5c8a", OR = "#ff8a3d", GR = "#3fae6a", BL = "#3d8be0", GY = "#7a74a8", RD = "#ff4b4b";

export const STICKERS = [
  { id: "01", text: "おはよう", t: { fill: OR }, c: { eyes: "happy", mouth: "open", sy: 1.04 }, fx: [["sun", 318, 120], ["bubble", 52, 120, 9], ["bubble", 70, 150, 6]] },
  { id: "02", text: "おやすみ", t: { fill: P }, c: { eyes: "closed", mouth: "smile", aL: -40, aR: 40, aLen: 40, sy: 0.92 }, fx: [["moon", 318, 120], ["z", 40, 150, 1], ["z", 62, 120, 0.7]] },
  { id: "03", text: "ありがとう", t: { fill: PINK, size: 50 }, c: { eyes: "happy", mouth: "w", rot: 8, blushLines: true }, fx: [["heart", 52, 130, 16], ["heart", 322, 116, 12]] },
  { id: "04", text: "りょうかい！", t: { fill: GR, size: 48 }, c: { eyes: "normal", mouth: "open", aL: 0, aR: 28 }, fx: [["check", 316, 140, 1]] },
  { id: "05", text: "よろしくね", t: { fill: P, size: 50 }, c: { eyes: "wink", mouth: "smile", rot: -6 }, fx: [["sparkle", 318, 130, 1], ["sparkle", 52, 150, 0.7, "#ffb3c8"]] },
  { id: "06", text: "おつかれさま", t: { fill: OR, size: 44 }, c: { eyes: "closed", mouth: "w", aL: -30, aR: 30, x: 160 }, fx: [["cup", 315, 262], ["steam", 300, 228]] },
  { id: "07", text: "ごめんね", t: { fill: BL }, c: { eyes: "teary", mouth: "wavy", aL: -55, aR: 55, aLen: 38, rot: 6, sy: 0.95 }, fx: [["drop", 320, 140, 1]] },
  { id: "08", text: "やったー！", t: { fill: OR, size: 52 }, c: { eyes: "happy", mouth: "open", sy: 1.1, sx: 0.94, aL: -30, aR: 30, aLen: 54, y: 218 }, fx: [["confetti", [[40, 110, "#ff5c8a", 20], [70, 150, "#ffe36e", -30], [320, 110, "#8ee08a", 40], [300, 160, "#7fd3ff", -10], [336, 200, "#ffb347", 60]]]] },
  { id: "09", text: "えらい！", t: { fill: PINK }, c: { eyes: "star", mouth: "open" }, fx: [["sparkle", 46, 130, 1.1], ["sparkle", 326, 124, 0.9], ["sparkle", 336, 190, 0.6, "#ffb3c8"]] },
  { id: "10", text: "だいすき", t: { fill: PINK }, c: { eyes: "heart", mouth: "w", blushLines: true }, fx: [["heart", 48, 140, 20], ["heart", 322, 120, 15], ["heart", 336, 180, 10]] },
  { id: "11", text: "いいね！", t: { fill: GR }, c: { eyes: "normal", mouth: "cat", rot: -5 }, fx: [["sparkle", 320, 128, 1], ["flower", 50, 140]] },
  { id: "12", text: "え？", t: { fill: OR, size: 64, x: 150 }, c: { eyes: "wide", mouth: "o", aL: -6, aR: 30, rot: -8 }, fx: [["q", 280, 140, 1.2], ["q", 316, 110, 0.8]] },
  { id: "13", text: "なるほど", t: { fill: P }, c: { eyes: "dot", mouth: "o", x: 170 }, fx: [["bulb", 318, 138]] },
  { id: "14", text: "まって！", t: { fill: RD }, c: { eyes: "wide", mouth: "open", rot: -10, x: 200 }, fx: [["drop", 64, 140, 1.1], ["drop", 40, 176, 0.7], ["speed", 78, 210]] },
  { id: "15", text: "いまいく！", t: { fill: BL, size: 52 }, c: { eyes: "normal", mouth: "open", rot: 12, aL: 20, aR: 46, x: 200 }, fx: [["speed", 72, 190], ["drop", 330, 130, 0.8]] },
  { id: "16", text: "おかえり", t: { fill: OR }, c: { eyes: "happy", mouth: "smile", rot: 4 }, fx: [["heart", 322, 128, 13], ["flower", 50, 140, "#ffe36e"]] },
  { id: "17", text: "たのしみ！", t: { fill: PINK, size: 52 }, c: { eyes: "star", mouth: "w", aL: -26, aR: 26, aLen: 52 }, fx: [["note", 52, 150, 1], ["note", 318, 140, 0.8]] },
  { id: "18", text: "むり…", t: { fill: GY, size: 58 }, c: { eyes: "flat", mouth: "frown", sy: 0.72, sx: 1.12, y: 250, aL: -70, aR: 70, aLen: 34, gloom: true, cheeks: false, gillDroop: 40, gillSpread: 0.6 }, fx: [] },
  { id: "19", text: "ぷんぷん", t: { fill: RD }, c: { eyes: "angry", mouth: "pout", color: "#b7a3ff", cheekColor: "#ff6f6f", aL: -4, aR: 4, aLen: 50, sx: 1.08, sy: 1.06 }, fx: [["anger", 318, 130, 1.2], ["anger", 54, 150, 0.8]] },
  { id: "20", text: "しょぼん", t: { fill: GY }, c: { eyes: "sad", mouth: "frown", aL: -60, aR: 60, aLen: 36, sy: 0.94, gillDroop: 30 }, fx: [["cloud", 314, 120]] },
  { id: "21", text: "おめでとう！", t: { fill: PINK, size: 46 }, c: { eyes: "happy", mouth: "open", aL: -30, aR: 30, aLen: 52 }, fx: [["confetti", [[40, 120, "#ffe36e", 15], [64, 160, "#7fd3ff", -25], [326, 116, "#ff5c8a", 35], [310, 166, "#8ee08a", -40], [340, 206, "#ffb347", 10], [30, 210, "#ff9fb8", 50]]], ["sparkle", 330, 150, 0.6]] },
  { id: "22", text: "だいじょうぶ？", t: { fill: BL, size: 42 }, c: { eyes: "normal", mouth: "frown", rot: -12, aL: -40, aR: 0 }, fx: [["drop", 326, 140, 0.9]] },
  { id: "23", text: "ねむい…", t: { fill: GY, size: 56 }, c: { eyes: "half", mouth: "flat", rot: 6, sy: 0.96, aL: -48, aR: 34 }, fx: [["bubble", 300, 140, 16], ["z", 40, 160, 0.8]] },
  { id: "24", text: "またね！", t: { fill: OR }, c: { eyes: "wink", mouth: "open", aL: -16, aR: 50, aLen: 50, rot: -4 }, fx: [["sparkle", 324, 130, 0.9], ["lines", 300, 170, 2, 24, 16, "#9d97cf"]] },
];

export const COVER = { id: "main", c: { eyes: "happy", mouth: "open", y: 200 }, fx: [["sparkle", 330, 90, 0.9], ["sparkle", 40, 110, 0.6, "#ffb3c8"]] };
