// 3호 v2: かがみもちのモッチ — 겨울·연말연시 24장 (팔·소품·장면 연기)
export function make(h) {
  const { INK, LW, eyes, mouth, arm, PROPS, starPath } = h;
  const MOCHI = "#fffaf2", SHADE = "#efe2cf", DAI = "#ff9a2e", DAID = "#e9801c", DAIHI = "#ffc98a", LEAF = "#5bb86a", RED = "#e8473b", CHEEK = "#ffb3a8";

  function character(o = {}) {
    const topY = o.topY ?? 0, daiRot = o.daiRot ?? 0;
    const A = { l: [40, 24, 0], r: [40, 24, 0], ...(o.arms ?? {}) };
    const base = o.noBase ? "" : `<path d="M -100 54 L 100 54 L 90 72 L -90 72 Z" fill="#fff" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/><path d="M -95 64 L 95 64" stroke="${RED}" stroke-width="5"/>`;
    const bottom = `<path d="M -102 52 C -114 16 -84 -14 0 -16 C 84 -14 114 16 102 52 C 60 62 -60 62 -102 52 Z" fill="${MOCHI}" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/>
      <path d="M -96 40 C -60 54 60 54 96 40 C 100 46 100 50 98 52 C 60 62 -60 62 -98 52 C -100 48 -98 44 -96 40 Z" fill="${SHADE}"/>`;
    const dai = `<g transform="translate(0 ${topY}) rotate(${daiRot} 0 -84)">
      <path d="M 4 -120 q 20 -18 34 -4 q -16 14 -34 4 Z" fill="${LEAF}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="0" cy="-98" r="24" fill="${DAI}" stroke="${INK}" stroke-width="${LW}"/>
      <path d="M 14 -116 A 24 24 0 0 1 10 -76 A 22 22 0 0 0 14 -116 Z" fill="${DAID}"/>
      <circle cx="-8" cy="-106" r="5.5" fill="${DAIHI}"/>
      ${o.hat ? `<path d="M -26 -106 Q 0 -168 32 -146 L 24 -108 Z" fill="#e23b3b" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M -30 -104 Q 0 -116 28 -106" stroke="#fff" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M -30 -104 Q 0 -116 28 -106" stroke="${INK}" stroke-width="2" fill="none" opacity="0.25"/><circle cx="34" cy="-148" r="8" fill="#fff" stroke="${INK}" stroke-width="3"/>` : ""}
    </g>`;
    const top = `<g transform="translate(0 ${topY})">
      <path d="M -82 -8 C -92 -46 -60 -78 0 -80 C 60 -78 92 -46 82 -8 C 46 2 -46 2 -82 -8 Z" fill="${MOCHI}" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/>
      <path d="M -76 -14 C -40 -4 40 -4 76 -14 C 80 -10 80 -8 80 -6 C 46 4 -46 4 -80 -6 Z" fill="${SHADE}"/>
      <path d="M -58 -52 C -46 -66 -26 -72 -10 -72" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/>
      <ellipse cx="-42" cy="-26" rx="11" ry="6.5" fill="${o.cheek ?? CHEEK}" opacity="0.95"/><ellipse cx="42" cy="-26" rx="11" ry="6.5" fill="${o.cheek ?? CHEEK}" opacity="0.95"/>
      ${o.blush ? `<path d="M -50 -30 l -4 6 M -42 -30 l -4 6 M -34 -30 l -4 6 M 38 -30 l -4 6 M 46 -30 l -4 6 M 54 -30 l -4 6" stroke="#ff7a7a" stroke-width="2.5" stroke-linecap="round"/>` : ""}
      ${eyes(o.eyes ?? "dot", 25, o.ey ?? -40, { eyeR: 8, ...o })}
      ${mouth(o.mouth ?? "smile", -26, o)}
      ${o.scarf ? `<path d="M -84 -10 C -40 4 40 4 84 -10 L 82 8 C 40 20 -40 20 -82 8 Z" fill="${RED}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M -60 4 l 0 8 M -30 8 l 0 9 M 0 9 l 0 9 M 30 8 l 0 9 M 60 4 l 0 8" stroke="#ff8f86" stroke-width="4" stroke-linecap="round"/><path d="M 48 8 l -8 36 l 22 -2 l 6 -32" fill="${RED}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` : ""}
    </g>`;
    const al = arm(-96, 18, -1, A.l[0], A.l[1], MOCHI, { bend: A.l[2] ?? 0 });
    const ar = arm(96, 18, 1, A.r[0], A.r[1], MOCHI, { bend: A.r[2] ?? 0 });
    const held = (side, hnd) => { const p = o.hold?.[side]; if (!p) return ""; const [n, dx = 0, dy = 0, ...rest] = p; return PROPS[n](hnd[0] + dx, hnd[1] + dy, ...rest); };
    return `${base}${bottom}${dai}${top}${al.svg}${ar.svg}${held("l", al.hand)}${held("r", ar.hand)}`;
  }

  const P2 = {
    tree: (x, y) => `<path d="M ${x} ${y - 44} L ${x + 24} ${y - 4} L ${x + 12} ${y - 4} L ${x + 30} ${y + 22} L ${x - 30} ${y + 22} L ${x - 12} ${y - 4} L ${x - 24} ${y - 4} Z" fill="#5bb86a" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/><rect x="${x - 6}" y="${y + 22}" width="12" height="12" fill="#a8743f" stroke="${INK}" stroke-width="3"/><path d="${starPath(x, y - 46, 10, 4.5)}" fill="#ffd84d" stroke="${INK}" stroke-width="2.5"/><circle cx="${x - 8}" cy="${y + 8}" r="4" fill="#ff6b6b"/><circle cx="${x + 10}" cy="${y - 10}" r="4" fill="#ffd84d"/>`,
    gift: (x, y) => `<rect x="${x - 24}" y="${y - 18}" width="48" height="38" rx="4" fill="#ff7a9c" stroke="${INK}" stroke-width="${LW}"/><path d="M ${x} ${y - 18} L ${x} ${y + 20} M ${x - 24} ${y} L ${x + 24} ${y}" stroke="#ffd84d" stroke-width="7"/><path d="M ${x} ${y - 18} q -18 -16 -18 -2 q 0 8 18 2 q 18 6 18 -2 q 0 -14 -18 2" fill="#ffd84d" stroke="${INK}" stroke-width="3"/>`,
    masu: (x, y) => `<path d="M ${x - 22} ${y - 20} L ${x + 22} ${y - 20} L ${x + 18} ${y + 18} L ${x - 18} ${y + 18} Z" fill="#ecc993" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/><path d="M ${x - 20} ${y - 13} L ${x + 20} ${y - 13}" stroke="#d1a66a" stroke-width="3"/><ellipse cx="${x}" cy="${y - 20}" rx="19" ry="4" fill="#dff1ff"/>`,
    kuji: (x, y, r = 6) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 22}" y="${y - 40}" width="44" height="80" rx="3" fill="#fff" stroke="${INK}" stroke-width="${LW}"/><text x="${x}" y="${y - 4}" text-anchor="middle" font-family="Zen Maru Gothic" font-weight="900" font-size="26" fill="${RED}">大</text><text x="${x}" y="${y + 26}" text-anchor="middle" font-family="Zen Maru Gothic" font-weight="900" font-size="26" fill="${RED}">吉</text></g>`,
    pochi: (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 18}" y="${y - 26}" width="36" height="52" rx="4" fill="#ff8fb0" stroke="${INK}" stroke-width="${LW}"/><path d="M ${x - 18} ${y - 12} L ${x} ${y} L ${x + 18} ${y - 12}" stroke="${INK}" stroke-width="3" fill="none"/><circle cx="${x}" cy="${y + 12}" r="6" fill="#ffd84d" stroke="${INK}" stroke-width="2.5"/></g>`,
    torii: (x, y) => `<path d="M ${x - 40} ${y - 36} Q ${x} ${y - 48} ${x + 40} ${y - 36}" stroke="${INK}" stroke-width="15" stroke-linecap="round" fill="none"/><path d="M ${x - 40} ${y - 36} Q ${x} ${y - 48} ${x + 40} ${y - 36}" stroke="${RED}" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M ${x - 30} ${y - 22} L ${x + 30} ${y - 22}" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M ${x - 30} ${y - 22} L ${x + 30} ${y - 22}" stroke="${RED}" stroke-width="6" stroke-linecap="round"/><path d="M ${x - 20} ${y - 36} L ${x - 22} ${y + 30} M ${x + 20} ${y - 36} L ${x + 22} ${y + 30}" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M ${x - 20} ${y - 36} L ${x - 22} ${y + 30} M ${x + 20} ${y - 36} L ${x + 22} ${y + 30}" stroke="${RED}" stroke-width="7" stroke-linecap="round"/>`,
    sunrise: (x, y) => `<path d="M ${x - 44} ${y} A 44 44 0 0 1 ${x + 44} ${y} Z" fill="#ff8a4a" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/>${[-60, -30, 0, 30, 60].map((a) => `<path d="M ${x} ${y - 54} L ${x} ${y - 68}" stroke="#ffa53d" stroke-width="5" stroke-linecap="round" transform="rotate(${a} ${x} ${y})"/>`).join("")}<path d="M ${x - 62} ${y} L ${x + 62} ${y}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
    jubako: (x, y) => `<rect x="${x - 34}" y="${y - 26}" width="68" height="52" rx="5" fill="#c0392b" stroke="${INK}" stroke-width="${LW}"/><path d="M ${x - 34} ${y} L ${x + 34} ${y} M ${x - 34} ${y - 26} L ${x + 34} ${y - 26}" stroke="#f5c542" stroke-width="4"/><circle cx="${x - 14}" cy="${y - 30}" r="7" fill="#ffd84d" stroke="${INK}" stroke-width="2.5"/><circle cx="${x + 4}" cy="${y - 32}" r="6" fill="#ff8a8a" stroke="${INK}" stroke-width="2.5"/><path d="M ${x + 14} ${y - 26} q 6 -12 14 -4" fill="#8bd17c" stroke="${INK}" stroke-width="2.5"/>`,
    flake: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#7fb6e8" stroke-width="4.5" stroke-linecap="round">${[0, 60, 120].map((a) => `<path d="M 0 -15 L 0 15" transform="rotate(${a})"/>`).join("")}</g>`,
    snow: (pts) => pts.map(([x, y, r = 6]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#a9cbe8" stroke-width="2.5"/>`).join(""),
    chopsticks: (x, y) => `<path d="M ${x - 4} ${y + 6} L ${x + 10} ${y - 50} M ${x + 6} ${y + 6} L ${x + 22} ${y - 46}" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M ${x - 4} ${y + 6} L ${x + 10} ${y - 50} M ${x + 6} ${y + 6} L ${x + 22} ${y - 46}" stroke="#c98a4a" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="${x + 18}" cy="${y - 54}" rx="10" ry="7" fill="#ffd84d" stroke="${INK}" stroke-width="2.5"/>`,
    popper: (x, y) => `<path d="M ${x - 12} ${y + 22} L ${x + 12} ${y + 22} L ${x} ${y - 20} Z" fill="#ffd84d" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round" transform="rotate(30 ${x} ${y})"/>`,
    confetti: (pts) => pts.map(([x, y, c, r]) => `<rect x="${x - 5}" y="${y - 3}" width="10" height="6" rx="2" fill="${c}" stroke="${INK}" stroke-width="1.8" transform="rotate(${r} ${x} ${y})"/>`).join(""),
    bell: (x, y) => `<path d="M ${x} ${y - 70} L ${x} ${y - 40}" stroke="${INK}" stroke-width="3"/><path d="M ${x - 20} ${y - 14} Q ${x - 20} ${y - 44} ${x} ${y - 44} Q ${x + 20} ${y - 44} ${x + 20} ${y - 14} Z" fill="#f2c14e" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/><path d="M ${x - 4} ${y - 14} L ${x + 2} ${y + 40} M ${x + 4} ${y - 14} L ${x + 10} ${y + 40}" stroke="#e8473b" stroke-width="5"/>`,
  };

  const SCN = {
    kotatsu: () => `<path d="M 34 220 L 336 220 L 348 300 L 22 300 Z" fill="#f2a65a" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/>${[70, 130, 190, 250, 310].map((x) => `<circle cx="${x}" cy="262" r="9" fill="#ffd28a"/>`).join("")}<rect x="18" y="208" width="334" height="18" rx="6" fill="#a8743f" stroke="${INK}" stroke-width="4"/><circle cx="290" cy="196" r="15" fill="#ff9a2e" stroke="${INK}" stroke-width="3.5"/><circle cx="318" cy="200" r="12" fill="#ff9a2e" stroke="${INK}" stroke-width="3.5"/>`,
    futon: () => `<path d="M 24 236 Q 70 226 140 232 Q 230 226 290 236 Q 340 244 350 262 L 350 300 L 24 300 Z" fill="#f7b6c4" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/>${[60, 130, 200, 270].map((x) => `<circle cx="${x}" cy="262" r="7" fill="#fff" opacity="0.8"/>`).join("")}`,
  };

  const OR = "#e8735c", RD = "#d9392f", GR = "#2e9e5b", PK = "#ef5d8a", BL = "#3f7fd1", GD = "#c98a12", GY = "#8a7d74";
  const T2 = { size: 40, y: 46 };
  const STICKERS = [
    { id: "01", text: "メリークリスマス", t: { fill: GR, size: 36, y: 46 }, c: { eyes: "happy", mouth: "open", hat: true, arms: { l: [-40, 30], r: [-40, 30] }, hold: { r: ["gift", -30, 0] }, x: 196 }, back: [["tree", 50, 220]], fx: [["snow", [[320, 110], [344, 160, 5], [26, 120, 4]]]] },
    { id: "02", text: "よいお年を", t: { fill: RD, size: 48, x: 130, y: 60, rot: -5 }, c: { eyes: "closed", mouth: "smile", rot: 12, arms: { l: [-30, 26], r: [-30, 26] }, x: 196 }, fx: [["sparkle", 324, 120, 0.9], ["snow", [[40, 150], [60, 200, 4]]]] },
    { id: "03", text: "あけまして\nおめでとう", t: { fill: RD, ...T2 }, c: { eyes: "happy", mouth: "big", arms: { l: [160, 32], r: [160, 32] }, y: 228, scale: 0.86 }, fx: [["sparkle", 34, 150, 1], ["sparkle", 336, 150, 1], ["confetti", [[60, 200, "#ff7a9c", 20], [310, 210, "#ffd84d", -30], [40, 250, "#8bd17c", 50]]]] },
    { id: "04", text: "ことしも\nよろしく", t: { fill: OR, ...T2 }, c: { eyes: "closed", mouth: "w", rot: 8, arms: { l: [-60, 30, -6], r: [-60, 30, -6] }, y: 228, scale: 0.86 }, fx: [["flower", 330, 170, "#ffb3c8"], ["flower", 40, 180, "#ffd84d"]] },
    { id: "05", text: "あけおめ！", t: { fill: RD, size: 52, font: "maru" }, c: { eyes: "star", mouth: "big", arms: { l: [150, 32], r: [150, 32] }, y: 186, daiRot: -10 }, back: [["shadow", 185, 300, 80]], fx: [["confetti", [[40, 120, "#ff7a9c", 20], [64, 170, "#ffd84d", -30], [320, 120, "#8bd17c", 40], [340, 180, "#7fd3ff", -10]]], ["lines", 110, 284, 2, 12, 60], ["lines", 260, 284, 2, 12, 120]] },
    { id: "06", text: "ことよろ！", t: { fill: OR, size: 52, font: "maru", x: 140, y: 60, rot: -5 }, c: { eyes: "wink", mouth: "open", arms: { r: [150, 32, 6] }, hold: { r: ["sparkle", 4, -14, 1.2] }, rot: 6, x: 176 }, fx: [["heart", 40, 170, 11]] },
    { id: "07", text: "今年も\nありがとう", t: { fill: PK, ...T2 }, c: { eyes: "happy", mouth: "w", blush: true, arms: { l: [-60, 34, -6], r: [-60, 34, -6] }, hold: { r: ["heart", -34, -6, 24] }, y: 228, scale: 0.86 }, fx: [["heart", 40, 170, 11], ["heart", 330, 170, 9]] },
    { id: "08", text: "1年\nおつかれさま", t: { fill: OR, ...T2 }, c: { eyes: "closed", mouth: "w", arms: { l: [-60, 30], r: [-60, 30] }, hold: { r: ["cup", -30, -8] }, y: 228, scale: 0.86 }, fx: [["sparkle", 46, 180, 0.7], ["sparkle", 330, 170, 0.6]] },
    { id: "09", text: "いい年に\nなりますように", t: { fill: GD, size: 38, y: 44 }, c: { eyes: "closed", mouth: "smile", arms: { l: [-75, 34, -8], r: [-75, 34, -8] }, y: 230, scale: 0.84 }, fx: [["sparkle", 36, 170, 0.9], ["sparkle", 334, 170, 0.9], ["sparkle", 300, 120, 0.5]] },
    { id: "10", text: "かんぱい！", t: { fill: OR, size: 50, font: "maru", x: 140, y: 60, rot: -4 }, c: { eyes: "happy", mouth: "open", arms: { r: [150, 34] }, hold: { r: ["masu", 2, -14] }, x: 172 }, fx: [["burst", 318, 110, 3, 28, 40, -150, -30], ["sparkle", 46, 160, 0.7]] },
    { id: "11", text: "大吉！", t: { fill: RD, size: 62, font: "maru", x: 120, y: 66, rot: -6 }, c: { eyes: "star", mouth: "big", arms: { r: [160, 34] }, hold: { r: ["kuji", 0, -36, 8] }, x: 170 }, fx: [["burst", 290, 80, 4, 50, 64, -160, -20], ["sparkle", 40, 170, 0.9]] },
    { id: "12", text: "はつもうで", t: { fill: RD, size: 48, x: 130, y: 58, rot: -4 }, c: { eyes: "closed", mouth: "smile", arms: { l: [-75, 34, -8], r: [-75, 34, -8] }, x: 150, y: 220, scale: 0.88 }, back: [["torii", 314, 240]], fx: [["sparkle", 300, 140, 0.6]] },
    { id: "13", text: "お年玉\nちょうだい", t: { fill: PK, ...T2 }, c: { eyes: "shine", mouth: "w", blush: true, arms: { l: [-80, 34, 6], r: [-80, 34, 6] }, y: 228, scale: 0.86 }, fx: [["pochi", 322, 170, 12], ["sparkle", 46, 170, 0.8, "#ffc2d4"], ["sparkle", 336, 120, 0.5, "#ffc2d4"]] },
    { id: "14", text: "おもち\nたべすぎた", t: { fill: GY, ...T2 }, c: { eyes: "x", mouth: "wavy", sx: 1.08, sy: 0.82, arms: { l: [-50, 26], r: [-50, 26] }, y: 244, scale: 0.9, daiRot: 30 }, fx: [["q", 316, 220, "げぷ", 28, "#c98a12"], ["sweatbig", 60, 170]] },
    { id: "15", text: "ねしょうがつ", t: { fill: BL, size: 46, x: 150, y: 60, rot: -4 }, c: { eyes: "closed", mouth: "o", arms: { l: [10, 10], r: [10, 10] }, y: 214, x: 170, scale: 0.86, rot: -10, noBase: true }, fx: [["z", 290, 150, 1.1], ["z", 318, 116, 0.8]], scene2: "futon" },
    { id: "16", text: "さむい…", t: { fill: BL, size: 54 }, c: { eyes: "line", mouth: "wavy", scarf: true, cheek: "#a8cdf5", arms: { l: [-50, 28, -6], r: [-50, 28, -6] } }, fx: [["flake", 40, 150, 0.9], ["flake", 330, 140, 0.8], ["lines", 18, 220, 3, 14, 90], ["lines", 352, 220, 3, 14, 90]] },
    { id: "17", text: "ゆきだ！", t: { fill: BL, size: 54, font: "maru" }, c: { eyes: "big", mouth: "open", arms: { l: [150, 32], r: [150, 32] }, daiRot: 8 }, fx: [["snow", [[40, 110], [70, 150, 5], [28, 200, 4], [320, 110], [348, 160, 5], [312, 210, 4], [200, 96, 4]]], ["flake", 54, 262, 0.7], ["flake", 330, 262, 0.7]] },
    { id: "18", text: "あったかく\nしてね", t: { fill: OR, ...T2 }, c: { eyes: "happy", mouth: "smile", scarf: true, arms: { r: [110, 34, 6] }, hold: { r: ["heart", 8, -6, 14] }, y: 228, scale: 0.86 }, fx: [["steam", 30, 210, "#f1c6a8"]] },
    { id: "19", text: "かぜ\nひかないでね", t: { fill: BL, ...T2 }, c: { eyes: "sad", mouth: "smile", arms: { l: [-40, 28], r: [100, 34] }, hold: { r: ["cup", 18, -4] }, y: 228, scale: 0.86, x: 172 }, fx: [["flake", 40, 170, 0.8], ["flake", 330, 140, 0.6]] },
    { id: "20", text: "こたつから\nでられない", t: { fill: OR, ...T2 }, c: { eyes: "half", mouth: "w", noBase: true, arms: { l: [150, 26], r: [150, 26] }, y: 222, scale: 0.8, x: 170 }, scene2: "kotatsu" },
    { id: "21", text: "ぬくぬく", t: { fill: OR, size: 52 }, c: { eyes: "closed", mouth: "w", scarf: true, blush: true, arms: { l: [-60, 30, -6], r: [-60, 30, -6] }, hold: { r: ["cup", -32, -4] } }, fx: [["heart", 330, 160, 11], ["heart", 42, 170, 9]] },
    { id: "22", text: "初日の出", t: { fill: OR, size: 54, font: "maru", x: 140, y: 62, rot: -4 }, c: { eyes: "shine", mouth: "open", arms: { r: [150, 32] }, x: 156 }, back: [["sunrise", 306, 262]], fx: [["sparkle", 336, 130, 0.7]] },
    { id: "23", text: "おせち\nおいしい", t: { fill: RD, ...T2 }, c: { eyes: "happy", mouth: "open", arms: { r: [130, 34], l: [-30, 26] }, hold: { r: ["chopsticks", 0, 0] }, y: 228, scale: 0.86, x: 160 }, fx: [["jubako", 318, 262], ["sparkle", 340, 186, 0.6]] },
    { id: "24", text: "Happy New Year", t: { fill: GD, size: 42, font: "maru", y: 52 }, c: { eyes: "happy", mouth: "big", arms: { l: [150, 32], r: [110, 34] }, hold: { r: ["popper", 4, -4] }, daiRot: -8 }, fx: [["confetti", [[300, 90, "#ff7a9c", 20], [330, 120, "#8bd17c", 40], [350, 80, "#7fd3ff", -20], [312, 150, "#ffd84d", 60], [40, 140, "#ffd84d", -30]]], ["sparkle", 46, 190, 0.8]] },
  ];
  for (const s of STICKERS) if (s.scene2) { const k = s.scene2; s.fx = [[`__scene_${k}`], ...(s.fx ?? [])]; P2[`__scene_${k}`] = SCN[k]; }
  const COVER = { id: "main", c: { eyes: "happy", mouth: "open", arms: { r: [150, 32, 6] }, y: 196 }, fx: [["sparkle", 326, 90, 0.9], ["sparkle", 44, 110, 0.6]] };
  const SHEET = [
    { c: { eyes: "dot" } }, { c: { eyes: "happy", mouth: "open", arms: { r: [150, 32, 6] } } }, { c: { eyes: "closed", mouth: "w", rot: 10 } }, { c: { eyes: "big", mouth: "o", arms: { l: [150, 32], r: [150, 32] } } },
    { c: { eyes: "angry", mouth: "open" } }, { c: { eyes: "sad", mouth: "frown" } }, { c: { eyes: "cry", mouth: "big", hat: true } }, { c: { eyes: "heart", mouth: "cat", blush: true, scarf: true } },
  ];
  return { character, STICKERS, COVER, SHEET, PROPS: P2, TITLE: "かがみもちのモッチ (Mocchi)", baseY: 196, baseScale: 1.0 };
}
