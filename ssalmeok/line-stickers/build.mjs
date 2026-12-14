import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as NUDI from "./stickers.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SET = process.argv[2] ?? "nudi";
const OUT = path.join(DIR, "raw", SET);
const FONT = path.join(DIR, "fonts", "MPLUSRounded1c-ExtraBold.ttf");
fs.mkdirSync(OUT, { recursive: true });

const C = {
  line: "#2f2a5a",
  body: "#9fa8ff",
  bodyHi: "#c9cdff",
  rim: "#ffb347",
  spot: "#ffe36e",
  orange: "#ff8a3d",
  orangeHi: "#ffc08a",
  cheek: "#ff9fb8",
  white: "#ffffff",
};
const LW = 5;

const f = (n) => +n.toFixed(2);

function antenna(x, y, ang, len) {
  const r = (ang * Math.PI) / 180;
  const x2 = x + Math.sin(r) * len, y2 = y - Math.cos(r) * len;
  const tx = x + Math.sin(r) * (len - 6), ty = y - Math.cos(r) * (len - 6);
  return `
  <line x1="${f(x)}" y1="${f(y)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${C.line}" stroke-width="${18 + LW * 2}" stroke-linecap="round"/>
  <line x1="${f(x)}" y1="${f(y)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${C.orange}" stroke-width="18" stroke-linecap="round"/>
  <circle cx="${f(tx)}" cy="${f(ty)}" r="5" fill="${C.orangeHi}"/>`;
}

function gill(cx, cy, spread, droop) {
  let s = "";
  const angs = [-60, -30, 0, 30, 60].map((a) => a * spread + 20 + droop);
  for (const pass of ["o", "f"]) {
    for (const a of angs) {
      const t = `rotate(${f(a)} ${cx} ${cy})`;
      s += pass === "o"
        ? `<ellipse cx="${cx}" cy="${cy - 22}" rx="${9 + LW}" ry="${24 + LW}" fill="${C.line}" transform="${t}"/>`
        : `<ellipse cx="${cx}" cy="${cy - 22}" rx="9" ry="24" fill="${C.orange}" transform="${t}"/><ellipse cx="${cx}" cy="${cy - 30}" rx="3.5" ry="11" fill="${C.orangeHi}" transform="${t}"/>`;
    }
  }
  return s;
}

const BODY = "M -112 38 C -118 -22 -72 -78 0 -78 C 72 -78 118 -22 112 38 C 70 52 -70 52 -112 38 Z";
const SKIRT = "M -118 36 Q -100 58 -78 50 Q -56 62 -34 54 Q -12 64 10 55 Q 32 64 54 54 Q 76 62 96 50 Q 116 56 118 36 Q 0 54 -118 36 Z";

function eyes(type, k = {}) {
  const ex = k.ex ?? 32, ey = k.ey ?? -6;
  const L = [-ex, ex];
  const stroke = `stroke="${C.line}" stroke-width="6" stroke-linecap="round" fill="none"`;
  switch (type) {
    case "normal":
    case "wide": {
      const ry = type === "wide" ? 15 : 12, rx = type === "wide" ? 11 : 9;
      return L.map((x) => `<ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry}" fill="${C.line}"/><circle cx="${x + 3}" cy="${ey - 5}" r="${type === "wide" ? 4.5 : 3.6}" fill="#fff"/><circle cx="${x - 3}" cy="${ey + 5}" r="1.8" fill="#fff"/>`).join("");
    }
    case "look": {
      const dx = k.dx ?? 4;
      return L.map((x) => `<ellipse cx="${x + dx}" cy="${ey}" rx="9" ry="12" fill="${C.line}"/><circle cx="${x + dx + 3}" cy="${ey - 5}" r="3.6" fill="#fff"/>`).join("");
    }
    case "happy":
      return L.map((x) => `<path d="M ${x - 11} ${ey + 4} Q ${x} ${ey - 12} ${x + 11} ${ey + 4}" ${stroke}/>`).join("");
    case "closed":
      return L.map((x) => `<path d="M ${x - 11} ${ey - 2} Q ${x} ${ey + 9} ${x + 11} ${ey - 2}" ${stroke}/>`).join("");
    case "flat":
      return L.map((x) => `<path d="M ${x - 11} ${ey} L ${x + 11} ${ey}" ${stroke}/>`).join("");
    case "half":
      return L.map((x) => `<path d="M ${x - 11} ${ey - 2} L ${x + 11} ${ey - 2}" ${stroke}/><path d="M ${x - 9} ${ey - 2} Q ${x} ${ey + 11} ${x + 9} ${ey - 2} Z" fill="${C.line}"/>`).join("");
    case "dot":
      return L.map((x) => `<circle cx="${x}" cy="${ey}" r="5" fill="${C.line}"/>`).join("");
    case "wink":
      return `<path d="M ${-ex - 11} ${ey + 4} Q ${-ex} ${ey - 12} ${-ex + 11} ${ey + 4}" ${stroke}/>` +
        `<ellipse cx="${ex}" cy="${ey}" rx="9" ry="12" fill="${C.line}"/><circle cx="${ex + 3}" cy="${ey - 5}" r="3.6" fill="#fff"/>`;
    case "star":
      return L.map((x) => `<g transform="translate(${x} ${ey})"><path d="${starPath(0, 0, 14, 6)}" fill="${C.spot}" stroke="${C.line}" stroke-width="3.5" stroke-linejoin="round"/></g>`).join("");
    case "teary":
      return L.map((x) => `<ellipse cx="${x}" cy="${ey}" rx="10" ry="13" fill="${C.line}"/><circle cx="${x + 3}" cy="${ey - 5}" r="4.5" fill="#fff"/><circle cx="${x - 3}" cy="${ey + 3}" r="2.6" fill="#fff"/><path d="M ${x - 10} ${ey + 7} Q ${x} ${ey + 13} ${x + 10} ${ey + 7}" stroke="#7fd3ff" stroke-width="4" fill="none" stroke-linecap="round"/>`).join("");
    case "angry":
      return L.map((x, i) => `<ellipse cx="${x}" cy="${ey + 2}" rx="9" ry="10" fill="${C.line}"/><circle cx="${x + 3}" cy="${ey - 2}" r="3" fill="#fff"/><path d="M ${x - 13} ${ey - (i ? 12 : 20)} L ${x + 13} ${ey - (i ? 20 : 12)}" ${stroke}/>`).join("");
    case "sad":
      return L.map((x, i) => `<ellipse cx="${x}" cy="${ey + 2}" rx="9" ry="11" fill="${C.line}"/><circle cx="${x + 3}" cy="${ey - 3}" r="3.4" fill="#fff"/><path d="M ${x - 12} ${ey - (i ? 21 : 15)} L ${x + 12} ${ey - (i ? 15 : 21)}" ${stroke}/>`).join("");
    case "x":
      return L.map((x) => `<path d="M ${x - 9} ${ey - 9} L ${x + 9} ${ey + 9} M ${x + 9} ${ey - 9} L ${x - 9} ${ey + 9}" ${stroke}/>`).join("");
    case "swirl":
      return L.map((x) => `<path d="M ${x} ${ey} m -2 0 a 2 2 0 1 1 4 0 a 5 5 0 1 1 -9 0 a 8 8 0 1 1 15 2" ${stroke} stroke-width="4"/>`).join("");
    case "heart":
      return L.map((x) => `<path d="${heartPath(x, ey, 13)}" fill="#ff5c8a" stroke="${C.line}" stroke-width="3.5" stroke-linejoin="round"/>`).join("");
  }
  return "";
}

function mouth(type, k = {}) {
  const my = k.my ?? 16;
  const st = `stroke="${C.line}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  switch (type) {
    case "smile": return `<path d="M -9 ${my} Q 0 ${my + 9} 9 ${my}" ${st}/>`;
    case "w": return `<path d="M -12 ${my} Q -6 ${my + 8} 0 ${my} Q 6 ${my + 8} 12 ${my}" ${st}/>`;
    case "open": return `<path d="M -13 ${my - 2} Q 0 ${my - 2} 13 ${my - 2} Q 11 ${my + 16} 0 ${my + 16} Q -11 ${my + 16} -13 ${my - 2} Z" fill="${C.line}"/><path d="M -7 ${my + 10} Q 0 ${my + 4} 7 ${my + 10} Q 0 ${my + 15} -7 ${my + 10} Z" fill="#ff7a9a"/>`;
    case "o": return `<ellipse cx="0" cy="${my + 4}" rx="6" ry="7" fill="${C.line}"/>`;
    case "flat": return `<path d="M -8 ${my + 2} L 8 ${my + 2}" ${st}/>`;
    case "frown": return `<path d="M -10 ${my + 6} Q 0 ${my - 3} 10 ${my + 6}" ${st}/>`;
    case "wavy": return `<path d="M -14 ${my + 3} Q -9 ${my - 3} -4 ${my + 3} Q 0 ${my + 8} 4 ${my + 3} Q 9 ${my - 3} 14 ${my + 3}" ${st}/>`;
    case "pout": return `<path d="M -7 ${my} Q 0 ${my - 6} 7 ${my}" ${st}/><path d="M -5 ${my + 6} Q 0 ${my + 2} 5 ${my + 6}" ${st}/>`;
    case "cat": return `<path d="M -12 ${my - 1} Q -6 ${my + 9} 0 ${my} Q 6 ${my + 9} 12 ${my - 1}" ${st}/><path d="M -9 ${my + 3} Q 0 ${my + 22} 9 ${my + 3}" fill="#ff7a9a" stroke="${C.line}" stroke-width="4"/>`;
    case "none": return "";
  }
  return "";
}

function starPath(cx, cy, R, r) {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r : R;
    d += `${i ? "L" : "M"} ${f(cx + Math.cos(a) * rr)} ${f(cy + Math.sin(a) * rr)} `;
  }
  return d + "Z";
}
function heartPath(cx, cy, s) {
  return `M ${cx} ${f(cy + s * 0.9)} C ${f(cx - s * 1.6)} ${f(cy - s * 0.1)} ${f(cx - s * 0.9)} ${f(cy - s * 1.2)} ${cx} ${f(cy - s * 0.45)} C ${f(cx + s * 0.9)} ${f(cy - s * 1.2)} ${f(cx + s * 1.6)} ${f(cy - s * 0.1)} ${cx} ${f(cy + s * 0.9)} Z`;
}

function nudiCharacter(o = {}) {
  const sx = o.sx ?? 1, sy = o.sy ?? 1, rot = o.rot ?? 0;
  const aL = o.aL ?? -18, aR = o.aR ?? 18, aLen = o.aLen ?? 46;
  const body = o.color ?? C.body;
  const spots = [[-70, -20, 7], [-52, -52, 5], [64, -30, 6], [82, 4, 5], [-86, 12, 5], [50, -58, 4]];
  const back =
    gill(62, -48, o.gillSpread ?? 1, o.gillDroop ?? 0) +
    antenna(-30, -58, aL, aLen) + antenna(30, -58, aR, aLen);
  const front = `
  <path d="${SKIRT}" fill="${C.rim}" stroke="${C.line}" stroke-width="${LW}" stroke-linejoin="round"/>
  <path d="${BODY}" fill="${body}" stroke="${C.line}" stroke-width="${LW}" stroke-linejoin="round"/>
  <path d="M -80 -30 C -64 -60 -30 -68 -6 -66" stroke="${C.bodyHi}" stroke-width="9" stroke-linecap="round" fill="none"/>
  ${spots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.spot}"/>`).join("")}
  ${o.cheeks === false ? "" : `<ellipse cx="-56" cy="14" rx="13" ry="8" fill="${o.cheekColor ?? C.cheek}" opacity="0.85"/><ellipse cx="56" cy="14" rx="13" ry="8" fill="${o.cheekColor ?? C.cheek}" opacity="0.85"/>`}
  ${o.blushLines ? `<path d="M -66 10 l -6 8 M -56 10 l -6 8 M -46 10 l -6 8 M 50 10 l -6 8 M 60 10 l -6 8 M 70 10 l -6 8" stroke="#ff6f91" stroke-width="3.5" stroke-linecap="round"/>` : ""}
  ${eyes(o.eyes ?? "normal", o)}
  ${mouth(o.mouth ?? "smile", o)}
  ${o.gloom ? `<path d="M -60 -60 L -60 -30 M -40 -66 L -40 -40 M -20 -70 L -20 -48" stroke="#5b4fa8" stroke-width="4" stroke-linecap="round" opacity="0.7"/>` : ""}`;
  return `<g transform="translate(${o.x ?? 0} ${o.y ?? 0}) rotate(${rot}) scale(${sx} ${sy})">${back}${front}</g>`;
}

const FX = {
  sparkle: (x, y, s = 1, c = C.spot) => `<path d="M ${x} ${y - 16 * s} Q ${x + 3 * s} ${y - 3 * s} ${x + 16 * s} ${y} Q ${x + 3 * s} ${y + 3 * s} ${x} ${y + 16 * s} Q ${x - 3 * s} ${y + 3 * s} ${x - 16 * s} ${y} Q ${x - 3 * s} ${y - 3 * s} ${x} ${y - 16 * s} Z" fill="${c}" stroke="${C.line}" stroke-width="3" stroke-linejoin="round"/>`,
  heart: (x, y, s = 14, c = "#ff5c8a") => `<path d="${heartPath(x, y, s)}" fill="${c}" stroke="${C.line}" stroke-width="3.5" stroke-linejoin="round"/>`,
  drop: (x, y, s = 1) => `<path d="M ${x} ${y - 14 * s} Q ${x + 10 * s} ${y + 2 * s} ${x} ${y + 8 * s} Q ${x - 10 * s} ${y + 2 * s} ${x} ${y - 14 * s} Z" fill="#8fd8ff" stroke="${C.line}" stroke-width="3" stroke-linejoin="round"/>`,
  bubble: (x, y, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dff4ff" stroke="${C.line}" stroke-width="3"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.25}" fill="#fff"/>`,
  anger: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M -14 -4 Q -4 -4 -4 -14 M 4 -14 Q 4 -4 14 -4 M 14 4 Q 4 4 4 14 M -4 14 Q -4 4 -14 4" stroke="#ff3b3b" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,
  note: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M 0 0 L 0 -26 L 14 -30 L 14 -6" stroke="${C.line}" stroke-width="4" fill="none" stroke-linejoin="round"/><ellipse cx="-4" cy="2" rx="7" ry="5.5" fill="${C.line}"/><ellipse cx="10" cy="-4" rx="7" ry="5.5" fill="${C.line}"/></g>`,
  z: (x, y, s = 1) => `<text x="${x}" y="${y}" font-family="Rounded Mplus 1c ExtraBold" font-size="${30 * s}" fill="#7d73d9" stroke="#fff" stroke-width="${6 * s}" paint-order="stroke" stroke-linejoin="round">Z</text>`,
  q: (x, y, s = 1, ch = "?") => `<text x="${x}" y="${y}" font-family="Rounded Mplus 1c ExtraBold" font-size="${42 * s}" fill="#ff8a3d" stroke="${C.line}" stroke-width="${4 * s}" paint-order="stroke" stroke-linejoin="round">${ch}</text>`,
  lines: (x, y, n = 3, len = 26, gap = 14, c = C.line) => Array.from({ length: n }, (_, i) => `<path d="M ${x} ${y + i * gap} l ${len} 0" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>`).join(""),
  confetti: (pts) => pts.map(([x, y, c, r]) => `<rect x="${x - 5}" y="${y - 3}" width="10" height="6" rx="2" fill="${c}" stroke="${C.line}" stroke-width="2" transform="rotate(${r} ${x} ${y})"/>`).join(""),
  steam: (x, y) => [0, 16, 32].map((d) => `<path d="M ${x + d} ${y} q -7 -10 0 -20 q 7 -10 0 -20" stroke="#b9b3e8" stroke-width="4.5" fill="none" stroke-linecap="round"/>`).join(""),
  moon: (x, y) => `<path d="M ${x} ${y - 20} A 20 20 0 1 0 ${x + 18} ${y + 10} A 15 15 0 1 1 ${x} ${y - 20} Z" fill="${C.spot}" stroke="${C.line}" stroke-width="3.5" stroke-linejoin="round"/>`,
  sun: (x, y) => `${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path d="M ${f(x + Math.cos(a) * 22)} ${f(y + Math.sin(a) * 22)} L ${f(x + Math.cos(a) * 30)} ${f(y + Math.sin(a) * 30)}" stroke="#ffb347" stroke-width="5" stroke-linecap="round"/>`; }).join("")}<circle cx="${x}" cy="${y}" r="15" fill="${C.spot}" stroke="${C.line}" stroke-width="3.5"/>`,
  cloud: (x, y) => `<path d="M ${x - 34} ${y + 10} Q ${x - 44} ${y - 6} ${x - 26} ${y - 10} Q ${x - 22} ${y - 28} ${x - 2} ${y - 22} Q ${x + 12} ${y - 34} ${x + 26} ${y - 16} Q ${x + 44} ${y - 12} ${x + 36} ${y + 10} Z" fill="#c9c5e6" stroke="${C.line}" stroke-width="3.5" stroke-linejoin="round"/>` + [-22, -2, 18].map((d) => `<path d="M ${x + d} ${y + 18} l -4 12" stroke="#6fc3ff" stroke-width="4" stroke-linecap="round"/>`).join(""),
  bulb: (x, y) => `<path d="M ${x} ${y - 24} a 17 17 0 0 1 10 31 l 0 6 l -20 0 l 0 -6 a 17 17 0 0 1 10 -31 Z" fill="${C.spot}" stroke="${C.line}" stroke-width="3.5" stroke-linejoin="round"/><rect x="${x - 9}" y="${y + 15}" width="18" height="7" rx="3" fill="#b9b3e8" stroke="${C.line}" stroke-width="3"/>` + [[-30, -16], [30, -16], [0, -38]].map(([dx, dy]) => `<path d="M ${x + dx * 0.8} ${y + dy * 0.8} l ${dx * 0.25} ${dy * 0.25}" stroke="${C.line}" stroke-width="4" stroke-linecap="round"/>`).join(""),
  cup: (x, y) => `<path d="M ${x - 22} ${y - 14} L ${x + 22} ${y - 14} Q ${x + 20} ${y + 14} ${x} ${y + 14} Q ${x - 20} ${y + 14} ${x - 22} ${y - 14} Z" fill="#fff" stroke="${C.line}" stroke-width="4" stroke-linejoin="round"/><path d="M ${x + 20} ${y - 8} q 14 0 10 12 q -3 6 -12 6" stroke="${C.line}" stroke-width="4" fill="none"/><ellipse cx="${x}" cy="${y - 12}" rx="17" ry="3.5" fill="#c98a5a"/>`,
  check: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="24" fill="#8ee08a" stroke="${C.line}" stroke-width="4"/><path d="M -11 0 L -3 9 L 12 -9" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  flower: (x, y, c = "#ffb3c8") => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${y - 9}" rx="7" ry="10" fill="${c}" stroke="${C.line}" stroke-width="2.5" transform="rotate(${a} ${x} ${y})"/>`).join("") + `<circle cx="${x}" cy="${y}" r="6" fill="${C.spot}" stroke="${C.line}" stroke-width="2.5"/>`,
  speed: (x, y) => [0, 22, 44].map((d, i) => `<path d="M ${x} ${y + d} l ${-40 + i * 8} 0" stroke="#9d97cf" stroke-width="5" stroke-linecap="round"/>`).join(""),
  shadow: (x, y, w = 100) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="10" fill="#2f2a5a" opacity="0.12"/>`,
};

const H = { C, LW, f, eyes, mouth, FX, heartPath, starPath };
const SETDEF = SET === "nudi" ? { character: nudiCharacter, STICKERS: NUDI.STICKERS, COVER: NUDI.COVER } : (await import(`./sets/${SET}.mjs`)).make(H);
const { character, STICKERS, COVER } = SETDEF;
Object.assign(FX, SETDEF.FX ?? {});

function text(t, o = {}) {
  const size = o.size ?? 54, x = o.x ?? 185, y = o.y ?? 66, fill = o.fill ?? "#5b4fd1", rot = o.rot ?? 0;
  return `<text x="${x}" y="${y}" text-anchor="middle" font-family="Rounded Mplus 1c ExtraBold" font-size="${size}" fill="${fill}" stroke="#fff" stroke-width="${size * 0.22}" stroke-linejoin="round" paint-order="stroke" transform="rotate(${rot} ${x} ${y})" letter-spacing="${o.ls ?? 0}">${t.includes("\n") ? t.split("\n").map((l, i) => `<tspan x="${x}" dy="${i ? size * 1.2 : 0}">${l}</tspan>`).join("") : t}</text>`;
}

export function svgFor(s, w = 370, h = 320) {
  const ch = character({ x: 185, y: SETDEF.baseY ?? 230, ...s.c, sx: (s.c?.sx ?? 1) * (s.scale ?? 1), sy: (s.c?.sy ?? 1) * (s.scale ?? 1) });
  const fx = (s.fx ?? []).map(([name, ...args]) => FX[name](...args)).join("");
  const fxBack = (s.fxBack ?? []).map(([name, ...args]) => FX[name](...args)).join("");
  const tx = s.text ? text(s.text, s.t ?? {}) : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 370 320">${fxBack}${ch}${fx}${tx}</svg>`;
}

function render(svg, file, width) {
  const r = new Resvg(svg, { fitTo: { mode: "width", value: width }, font: { fontFiles: [FONT], loadSystemFonts: false, defaultFontFamily: "Rounded Mplus 1c ExtraBold" }, background: "rgba(0,0,0,0)" });
  fs.writeFileSync(file, r.render().asPng());
}

const only = process.argv[3];
for (const s of [...STICKERS, COVER]) {
  if (only && s.id !== only) continue;
  const svg = svgFor(s);
  fs.writeFileSync(path.join(OUT, `${s.id}.svg`), svg);
  render(svg, path.join(OUT, `${s.id}.png`), 370 * 2);
}
console.log("rendered", STICKERS.length);
