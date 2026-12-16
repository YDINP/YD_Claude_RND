// v2 렌더러: 상위 판매작 기준(얇은 손그림 선·파스텔 평면 채색·팔/소품/장면 연기·꽉 찬 화면·작은 손글씨 문구)
import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SET = process.argv[2];
const only = process.argv[3];
const OUT = path.join(DIR, "raw", SET);
fs.mkdirSync(OUT, { recursive: true });
const FONTS = ["Yomogi-Regular.ttf", "ZenMaruGothic-Black.ttf", "MPLUSRounded1c-ExtraBold.ttf"].map((f) => path.join(DIR, "fonts", f));

export const INK = "#4b3a33";
export const LW = 4.5;
export const f = (n) => +(+n).toFixed(2);
const rad = (d) => (d * Math.PI) / 180;

// ---------- 얼굴 ----------
export function eyes(type, ex, ey, o = {}) {
  const st = `stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  const L = [-ex, ex];
  const R = o.eyeR ?? 7;
  switch (type) {
    case "dot": return L.map((x) => `<ellipse cx="${x}" cy="${ey}" rx="${R * 0.8}" ry="${R}" fill="${INK}"/><circle cx="${x + 2}" cy="${ey - 3}" r="${R * 0.32}" fill="#fff"/>`).join("");
    case "big": return L.map((x) => `<ellipse cx="${x}" cy="${ey}" rx="${R * 1.15}" ry="${R * 1.4}" fill="${INK}"/><circle cx="${x + 2.5}" cy="${ey - 4}" r="${R * 0.5}" fill="#fff"/><circle cx="${x - 2.5}" cy="${ey + 4}" r="${R * 0.25}" fill="#fff"/>`).join("");
    case "smallDot": return L.map((x) => `<circle cx="${x}" cy="${ey}" r="${R * 0.55}" fill="${INK}"/>`).join("");
    case "happy": return L.map((x) => `<path d="M ${x - 8} ${ey + 3} Q ${x} ${ey - 8} ${x + 8} ${ey + 3}" ${st}/>`).join("");
    case "closed": return L.map((x) => `<path d="M ${x - 8} ${ey - 2} Q ${x} ${ey + 6} ${x + 8} ${ey - 2}" ${st}/>`).join("");
    case "line": return L.map((x) => `<path d="M ${x - 8} ${ey} L ${x + 8} ${ey}" ${st}/>`).join("");
    case "half": return L.map((x) => `<path d="M ${x - 8} ${ey - 2} L ${x + 8} ${ey - 2}" ${st}/><path d="M ${x - 6} ${ey - 2} Q ${x} ${ey + 8} ${x + 6} ${ey - 2} Z" fill="${INK}"/>`).join("");
    case "wink": return `<path d="M ${-ex - 8} ${ey + 3} Q ${-ex} ${ey - 8} ${-ex + 8} ${ey + 3}" ${st}/><ellipse cx="${ex}" cy="${ey}" rx="${R * 0.8}" ry="${R}" fill="${INK}"/><circle cx="${ex + 2}" cy="${ey - 3}" r="${R * 0.32}" fill="#fff"/>`;
    case "x": return L.map((x) => `<path d="M ${x - 7} ${ey - 7} L ${x + 7} ${ey + 7} M ${x + 7} ${ey - 7} L ${x - 7} ${ey + 7}" ${st}/>`).join("");
    case "cry": return L.map((x) => `<path d="M ${x - 8} ${ey - 1} Q ${x} ${ey + 6} ${x + 8} ${ey - 1}" ${st}/><path d="M ${x - 2} ${ey + 6} Q ${x - 6} ${ey + 22} ${x} ${ey + 30} Q ${x + 6} ${ey + 22} ${x + 2} ${ey + 6} Z" fill="#9fd8ff" stroke="${INK}" stroke-width="2.5"/>`).join("");
    case "teary": return L.map((x) => `<ellipse cx="${x}" cy="${ey}" rx="${R * 1.1}" ry="${R * 1.3}" fill="${INK}"/><circle cx="${x + 2.5}" cy="${ey - 4}" r="${R * 0.5}" fill="#fff"/><circle cx="${x - 2}" cy="${ey + 3}" r="${R * 0.3}" fill="#fff"/><path d="M ${x - 8} ${ey + 7} Q ${x} ${ey + 11} ${x + 8} ${ey + 7}" stroke="#7fd3ff" stroke-width="3" fill="none" stroke-linecap="round"/>`).join("");
    case "star": return L.map((x) => `<path d="${starPath(x, ey, 10, 4.5)}" fill="#ffd84d" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`).join("");
    case "heart": return L.map((x) => `<path d="${heartPath(x, ey, 9)}" fill="#ff6b93" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`).join("");
    case "angry": return L.map((x, i) => `<ellipse cx="${x}" cy="${ey + 1}" rx="${R * 0.8}" ry="${R * 0.85}" fill="${INK}"/><path d="M ${x - 10} ${ey - (i ? 9 : 15)} L ${x + 10} ${ey - (i ? 15 : 9)}" ${st}/>`).join("");
    case "sad": return L.map((x, i) => `<ellipse cx="${x}" cy="${ey + 1}" rx="${R * 0.8}" ry="${R}" fill="${INK}"/><circle cx="${x + 2}" cy="${ey - 2}" r="${R * 0.3}" fill="#fff"/><path d="M ${x - 9} ${ey - (i ? 16 : 11)} L ${x + 9} ${ey - (i ? 11 : 16)}" ${st}/>`).join("");
    case "swirl": return L.map((x) => `<path d="M ${x} ${ey} m -1.5 0 a 1.5 1.5 0 1 1 3 0 a 4 4 0 1 1 -7 0 a 6.5 6.5 0 1 1 12 1.5" ${st} stroke-width="3"/>`).join("");
    case "shine": return L.map((x) => `<ellipse cx="${x}" cy="${ey}" rx="${R * 1.2}" ry="${R * 1.45}" fill="${INK}"/><circle cx="${x + 2.5}" cy="${ey - 4}" r="${R * 0.55}" fill="#fff"/><circle cx="${x - 3}" cy="${ey + 3}" r="${R * 0.3}" fill="#fff"/><circle cx="${x + 3}" cy="${ey + 5}" r="${R * 0.18}" fill="#fff"/>`).join("");
  }
  return "";
}
export function mouth(type, my, o = {}) {
  const st = `stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  switch (type) {
    case "w": return `<path d="M -9 ${my} Q -4.5 ${my + 6} 0 ${my} Q 4.5 ${my + 6} 9 ${my}" ${st}/>`;
    case "smile": return `<path d="M -6 ${my} Q 0 ${my + 6} 6 ${my}" ${st}/>`;
    case "open": return `<path d="M -10 ${my - 1} Q 0 ${my - 1} 10 ${my - 1} Q 9 ${my + 13} 0 ${my + 13} Q -9 ${my + 13} -10 ${my - 1} Z" fill="${INK}"/><path d="M -5 ${my + 8} Q 0 ${my + 4} 5 ${my + 8} Q 0 ${my + 12} -5 ${my + 8} Z" fill="#ff8aa6"/>`;
    case "big": return `<path d="M -15 ${my - 2} Q 0 ${my - 4} 15 ${my - 2} Q 13 ${my + 22} 0 ${my + 22} Q -13 ${my + 22} -15 ${my - 2} Z" fill="${INK}"/><path d="M -8 ${my + 15} Q 0 ${my + 8} 8 ${my + 15} Q 0 ${my + 20} -8 ${my + 15} Z" fill="#ff8aa6"/>`;
    case "o": return `<ellipse cx="0" cy="${my + 3}" rx="4.5" ry="5.5" fill="${INK}"/>`;
    case "flat": return `<path d="M -6 ${my + 2} L 6 ${my + 2}" ${st}/>`;
    case "frown": return `<path d="M -7 ${my + 5} Q 0 ${my - 2} 7 ${my + 5}" ${st}/>`;
    case "wavy": return `<path d="M -10 ${my + 2} Q -7 ${my - 2} -3.5 ${my + 2} Q 0 ${my + 6} 3.5 ${my + 2} Q 7 ${my - 2} 10 ${my + 2}" ${st}/>`;
    case "cat": return `<path d="M -9 ${my - 1} Q -4.5 ${my + 6} 0 ${my} Q 4.5 ${my + 6} 9 ${my - 1}" ${st}/>`;
    case "tongue": return `<path d="M -7 ${my} Q 0 ${my + 6} 7 ${my}" ${st}/><path d="M 1 ${my + 3} q 2 9 8 6 q 3 -3 -2 -8" fill="#ff8aa6" stroke="${INK}" stroke-width="2.5"/>`;
    case "drool": return `<path d="M -7 ${my} Q 0 ${my + 7} 7 ${my}" ${st}/><path d="M 6 ${my + 2} q 2 8 0 12 q -4 -2 0 -12 Z" fill="#a8ddff" stroke="${INK}" stroke-width="2"/>`;
    case "none": return "";
  }
  return "";
}
export function starPath(cx, cy, R, r) {
  let d = "";
  for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r : R; d += `${i ? "L" : "M"} ${f(cx + Math.cos(a) * rr)} ${f(cy + Math.sin(a) * rr)} `; }
  return d + "Z";
}
export function heartPath(cx, cy, s) {
  return `M ${cx} ${f(cy + s * 0.9)} C ${f(cx - s * 1.6)} ${f(cy - s * 0.1)} ${f(cx - s * 0.9)} ${f(cy - s * 1.2)} ${cx} ${f(cy - s * 0.45)} C ${f(cx + s * 0.9)} ${f(cy - s * 1.2)} ${f(cx + s * 1.6)} ${f(cy - s * 0.1)} ${cx} ${f(cy + s * 0.9)} Z`;
}

// ---------- 팔 (손가락 없는 둥근 손) ----------
// a: 0=아래, 90=바깥 수평, 170=위로 번쩍, 음수=몸 앞쪽으로 / side -1=왼쪽, 1=오른쪽
export function arm(sx, sy, side, a, len, fill, o = {}) {
  const ex = sx + side * Math.sin(rad(a)) * len, ey = sy + Math.cos(rad(a)) * len;
  const bend = o.bend ?? 0;
  const mx = (sx + ex) / 2 + side * bend, my = (sy + ey) / 2 - Math.abs(bend) * 0.3;
  const w = o.w ?? 15, hr = o.hr ?? 10;
  const d = `M ${f(sx)} ${f(sy)} Q ${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}`;
  return {
    svg: `<path d="${d}" stroke="${INK}" stroke-width="${w + LW * 2}" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" fill="none"/><circle cx="${f(ex)}" cy="${f(ey)}" r="${hr}" fill="${fill}" stroke="${INK}" stroke-width="${LW}"/>`,
    hand: [ex, ey],
  };
}

// 4호부터: 팔과 손 사이 안쪽 선을 없앤 팔 (관처럼 보이지 않게)
export function armSoft(sx, sy, side, a, len, fill, o = {}) {
  const ex = sx + side * Math.sin(rad(a)) * len, ey = sy + Math.cos(rad(a)) * len;
  const bend = o.bend ?? 0, w = o.w ?? 16, hr = o.hr ?? 11.5;
  const d = `M ${f(sx)} ${f(sy)} Q ${f((sx + ex) / 2 + side * bend)} ${f((sy + ey) / 2 - Math.abs(bend) * 0.3)} ${f(ex)} ${f(ey)}`;
  return {
    svg: `<path d="${d}" stroke="${INK}" stroke-width="${w + LW * 2}" stroke-linecap="round" fill="none"/><circle cx="${f(ex)}" cy="${f(ey)}" r="${hr + LW}" fill="${INK}"/><path d="${d}" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" fill="none"/><circle cx="${f(ex)}" cy="${f(ey)}" r="${hr}" fill="${fill}"/>`,
    hand: [ex, ey],
  };
}

// ---------- 소품 ----------
export const PROPS = {
  heart: (x, y, s = 20, c = "#ff7a9c") => `<path d="${heartPath(x, y, s)}" fill="${c}" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/><path d="M ${x - s * 0.9} ${y - s * 0.35} q ${s * 0.15} ${-s * 0.4} ${s * 0.5} ${-s * 0.45}" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0.8"/>`,
  phone: (x, y, r = -10) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 15}" y="${y - 27}" width="30" height="54" rx="6" fill="#6f8bd6" stroke="${INK}" stroke-width="${LW}"/><rect x="${x - 10}" y="${y - 21}" width="20" height="38" rx="2" fill="#dff1ff"/></g>`,
  spoon: (x, y, r = 20) => `<g transform="rotate(${r} ${x} ${y})"><path d="M ${x} ${y - 6} L ${x} ${y - 38}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M ${x} ${y - 6} L ${x} ${y - 38}" stroke="#e8e8f0" stroke-width="4" stroke-linecap="round"/><ellipse cx="${x}" cy="${y - 46}" rx="9" ry="12" fill="#e8e8f0" stroke="${INK}" stroke-width="3.5"/></g>`,
  flag: (x, y, c = "#ff7a5c", t = "") => `<path d="M ${x} ${y + 6} L ${x} ${y - 70}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M ${x} ${y - 70} L ${x + 50} ${y - 58} L ${x} ${y - 44} Z" fill="${c}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,
  sparkle: (x, y, s = 1, c = "#ffd84d") => `<path d="M ${x} ${y - 14 * s} Q ${x + 2.5 * s} ${y - 2.5 * s} ${x + 14 * s} ${y} Q ${x + 2.5 * s} ${y + 2.5 * s} ${x} ${y + 14 * s} Q ${x - 2.5 * s} ${y + 2.5 * s} ${x - 14 * s} ${y} Q ${x - 2.5 * s} ${y - 2.5 * s} ${x} ${y - 14 * s} Z" fill="${c}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`,
  drop: (x, y, s = 1) => `<path d="M ${x} ${y - 12 * s} Q ${x + 8 * s} ${y + 2 * s} ${x} ${y + 7 * s} Q ${x - 8 * s} ${y + 2 * s} ${x} ${y - 12 * s} Z" fill="#a8ddff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`,
  lines: (x, y, n = 3, len = 18, ang = 0) => Array.from({ length: n }, (_, i) => `<path d="M ${x} ${y + i * 12} l ${len} 0" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" transform="rotate(${ang} ${x} ${y})"/>`).join(""),
  burst: (x, y, n = 5, r1 = 46, r2 = 60, a0 = -150, a1 = -30) => Array.from({ length: n }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / (n - 1)); return `<path d="M ${f(x + Math.cos(a) * r1)} ${f(y + Math.sin(a) * r1)} L ${f(x + Math.cos(a) * r2)} ${f(y + Math.sin(a) * r2)}" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`; }).join(""),
  note: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M 0 0 L 0 -22 L 12 -25 L 12 -5" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linejoin="round"/><ellipse cx="-3.5" cy="1.5" rx="6" ry="4.5" fill="${INK}"/><ellipse cx="8.5" cy="-3.5" rx="6" ry="4.5" fill="${INK}"/></g>`,
  q: (x, y, ch = "?", s = 40, c = "#ff9a52") => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Zen Maru Gothic" font-weight="900" font-size="${s}" fill="${c}" stroke="${INK}" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${ch}</text>`,
  anger: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M -12 -3 Q -3 -3 -3 -12 M 3 -12 Q 3 -3 12 -3 M 12 3 Q 3 3 3 12 M -3 12 Q -3 3 -12 3" stroke="#ff5050" stroke-width="4.5" fill="none" stroke-linecap="round"/></g>`,
  z: (x, y, s = 1) => `<text x="${x}" y="${y}" font-family="Zen Maru Gothic" font-weight="900" font-size="${28 * s}" fill="#8f86d9" stroke="#fff" stroke-width="${5 * s}" paint-order="stroke" stroke-linejoin="round">z</text>`,
  steam: (x, y, c = "#c8bfb6") => [0, 14, 28].map((d) => `<path d="M ${x + d} ${y} q -6 -9 0 -18 q 6 -9 0 -18" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join(""),
  speed: (x, y, n = 3) => Array.from({ length: n }, (_, i) => `<path d="M ${x} ${y + i * 18} l ${-34 + i * 7} 0" stroke="#b9aea6" stroke-width="4.5" stroke-linecap="round"/>`).join(""),
  flower: (x, y, c = "#ffb3c8", s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-8" rx="6" ry="9" fill="${c}" stroke="${INK}" stroke-width="2.2" transform="rotate(${a})"/>`).join("")}<circle r="5" fill="#ffd84d" stroke="${INK}" stroke-width="2.2"/></g>`,
  shadow: (x, y, w = 70) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="8" fill="${INK}" opacity="0.12"/>`,
  sweatbig: (x, y) => `<path d="M ${x} ${y - 16} Q ${x + 11} ${y + 3} ${x} ${y + 10} Q ${x - 11} ${y + 3} ${x} ${y - 16} Z" fill="#bfe6ff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  cup: (x, y) => `<path d="M ${x - 18} ${y - 12} L ${x + 18} ${y - 12} Q ${x + 16} ${y + 12} ${x} ${y + 12} Q ${x - 16} ${y + 12} ${x - 18} ${y - 12} Z" fill="#fff" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/><path d="M ${x + 16} ${y - 7} q 12 0 9 10 q -3 5 -10 5" stroke="${INK}" stroke-width="3.5" fill="none"/><ellipse cx="${x}" cy="${y - 10}" rx="14" ry="3" fill="#c9905f"/>`,
  bowl: (x, y) => `<path d="M ${x - 34} ${y - 8} L ${x + 34} ${y - 8} Q ${x + 30} ${y + 24} ${x} ${y + 24} Q ${x - 30} ${y + 24} ${x - 34} ${y - 8} Z" fill="#f2a97e" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/><path d="M ${x - 30} ${y - 8} Q ${x - 14} ${y - 30} ${x} ${y - 12} Q ${x + 16} ${y - 32} ${x + 30} ${y - 8} Z" fill="#fff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,
  pin: (x, y) => `<path d="M ${x} ${y + 24} C ${x - 6} ${y + 9} ${x - 18} ${y} ${x - 18} ${y - 11} A 18 18 0 1 1 ${x + 18} ${y - 11} C ${x + 18} ${y} ${x + 6} ${y + 9} ${x} ${y + 24} Z" fill="#ff7a7a" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/><circle cx="${x}" cy="${y - 11}" r="6" fill="#fff" stroke="${INK}" stroke-width="3"/>`,
  bandaid: (x, y, r = -30) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 24}" y="${y - 9}" width="48" height="18" rx="9" fill="#f6cda6" stroke="${INK}" stroke-width="3.5"/><rect x="${x - 8}" y="${y - 9}" width="16" height="18" fill="#ecb889" stroke="${INK}" stroke-width="3"/></g>`,
  bag: (x, y) => `<rect x="${x - 20}" y="${y - 14}" width="40" height="34" rx="6" fill="#ffcf6b" stroke="${INK}" stroke-width="${LW}"/><path d="M ${x - 10} ${y - 14} q 10 -18 20 0" stroke="${INK}" stroke-width="4" fill="none"/>`,
  pompom: (x, y, c = "#ffd84d") => `<g>${Array.from({ length: 9 }, (_, i) => { const a = rad(i * 40); return `<path d="M ${x} ${y} L ${f(x + Math.cos(a) * 20)} ${f(y + Math.sin(a) * 20)}" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`; }).join("")}<circle cx="${x}" cy="${y}" r="9" fill="${c}" stroke="${INK}" stroke-width="2.5"/></g>`,
  tissue: (x, y) => `<path d="M ${x - 14} ${y - 16} q 14 -8 28 0 l -4 30 q -10 4 -20 0 Z" fill="#fff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,
};

// ---------- 장면 ----------
export const SCENES = {
  bed: { back: () => `<rect x="20" y="236" width="330" height="40" rx="18" fill="#fff6e6" stroke="${INK}" stroke-width="${LW}"/><ellipse cx="270" cy="232" rx="58" ry="22" fill="#fff" stroke="${INK}" stroke-width="${LW}"/>`,
    front: () => `<path d="M 30 252 Q 60 214 120 218 Q 200 212 250 226 Q 320 236 344 262 L 344 296 L 30 296 Z" fill="#b7c9f2" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/><path d="M 60 262 q 20 -6 40 0 M 180 254 q 20 -6 40 0 M 260 266 q 20 -6 40 0" stroke="#8ea6dd" stroke-width="4" fill="none" stroke-linecap="round"/>` },
  wall: { front: () => `<rect x="248" y="40" width="110" height="270" rx="6" fill="#efe3d3" stroke="${INK}" stroke-width="${LW}"/><path d="M 262 70 L 262 290" stroke="#e2d3bf" stroke-width="5" stroke-linecap="round"/>` },
  sofa: { back: () => `<path d="M 40 290 L 40 190 Q 40 160 80 160 L 290 160 Q 330 160 330 190 L 330 290 Z" fill="#f3b08a" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/>`, front: () => `<rect x="30" y="250" width="310" height="46" rx="16" fill="#f7c4a2" stroke="${INK}" stroke-width="${LW}"/>` },
};

// ---------- 글자 ----------
export function text(t, o = {}) {
  const size = o.size ?? 46, x = o.x ?? 185, y = o.y ?? 58, fill = o.fill ?? "#e8735c", rot = o.rot ?? 0, anchor = o.anchor ?? "middle";
  const fam = o.font === "maru" ? `font-family="Zen Maru Gothic" font-weight="900"` : `font-family="Yomogi"`;
  const lines = t.split("\n");
  const body = lines.map((l, i) => `<tspan x="${x}" dy="${i ? size * 1.18 : 0}">${l}</tspan>`).join("");
  const thick = o.font === "maru" ? 0 : size * 0.085;
  return `<g transform="rotate(${rot} ${x} ${y})"><text x="${x}" y="${y}" text-anchor="${anchor}" ${fam} font-size="${size}" fill="#fff" stroke="#fff" stroke-width="${size * 0.28}" stroke-linejoin="round" letter-spacing="${o.ls ?? 0}">${body}</text><text x="${x}" y="${y}" text-anchor="${anchor}" ${fam} font-size="${size}" fill="${fill}" stroke="${fill}" stroke-width="${thick}" stroke-linejoin="round" letter-spacing="${o.ls ?? 0}">${body}</text></g>`;
}

// ---------- 조립 ----------
const WOB = `<filter id="wob" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter>`;

export function svgFor(def, s) {
  const sc = s.scene ? SCENES[s.scene] : null;
  const props = (list) => (list ?? []).map(([n, ...a]) => PROPS[n](...a)).join("");
  const ch = def.character({ ...(s.c ?? {}) });
  const cx = s.c?.x ?? 185, cy = s.c?.y ?? def.baseY ?? 200, scale = s.c?.scale ?? def.baseScale ?? 1;
  const charG = `<g transform="translate(${cx} ${cy}) rotate(${s.c?.rot ?? 0}) scale(${scale * (s.c?.sx ?? 1)} ${scale * (s.c?.sy ?? 1)})">${ch}</g>`;
  const body = `${sc?.back ? sc.back() : ""}${props(s.back)}${charG}${sc?.front ? sc.front() : ""}${props(s.fx)}`;
  const tx = s.text ? text(s.text, s.t ?? {}) : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${370 + 2 * (def.pad ?? 0)}" height="${320 + 2 * (def.pad ?? 0)}" viewBox="${-(def.pad ?? 0)} ${-(def.pad ?? 0)} ${370 + 2 * (def.pad ?? 0)} ${320 + 2 * (def.pad ?? 0)}"><defs>${WOB}</defs><g filter="url(#wob)">${body}</g>${tx}</svg>`;
}

export function render(svg, file, width = 740) {
  const r = new Resvg(svg, { fitTo: { mode: "width", value: width }, font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: "Yomogi" }, background: "rgba(0,0,0,0)" });
  fs.writeFileSync(file, r.render().asPng());
}

if (SET) {
  const mod = await import(`./sets2/${SET}.mjs`);
  const def = mod.make({ INK, LW, f, eyes, mouth, arm, armSoft, PROPS, heartPath, starPath });
  Object.assign(PROPS, def.PROPS ?? {});
  const list = [...def.STICKERS, def.COVER];
  for (const s of list) {
    if (only && s.id !== only) continue;
    const svg = svgFor(def, s);
    fs.writeFileSync(path.join(OUT, `${s.id}.svg`), svg);
    render(svg, path.join(OUT, `${s.id}.png`), 740 + 4 * (def.pad ?? 0)); // pad: 화면 밖으로 나간 팔·글자 테두리가 잘리지 않게
  }
  if (def.SHEET) {
    const tiles = def.SHEET.map((s) => svgFor(def, s));
    const cols = 4, rows = Math.ceil(tiles.length / cols);
    const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * 370}" height="${rows * 320 + 60}"><rect width="100%" height="100%" fill="#f6f1ea"/><text x="20" y="42" font-family="Zen Maru Gothic" font-weight="900" font-size="30" fill="${INK}">${def.TITLE} — character sheet</text>${tiles.map((t, i) => `<g transform="translate(${(i % cols) * 370} ${60 + Math.floor(i / cols) * 320})">${t.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "").replace(/id="wob"/, `id="wob${i}"`).replace(/url\(#wob\)/g, `url(#wob${i})`)}</g>`).join("")}</svg>`;
    render(sheet, path.join(DIR, `charsheet_${SET}.png`), cols * 370);
  }
  console.log("rendered", list.length, SET);
}
