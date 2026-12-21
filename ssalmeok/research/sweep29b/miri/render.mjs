// node render.mjs : Adobe용 SVG 30개(문양당 1색) → 미리캔버스 «배경» PNG 4000px (out/). JPG 변환은 to_jpg.py
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const H = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(H, "../../../line-stickers/package.json"));
const { Resvg } = require("@resvg/resvg-js");
const P = path.join(H, "../../prod11-proto"), D = path.join(H, "../../sweep29/adobe3"), O = path.join(H, "out");
fs.mkdirSync(O, { recursive: true });
const src = [
  ...fs.readdirSync(path.join(P, "batch")).filter((f) => /^b1_.*_1\.svg$/.test(f)).map((f) => path.join(P, "batch", f)),
  ...fs.readdirSync(path.join(P, "batch2")).filter((f) => /^c1_.*_1\.svg$/.test(f)).map((f) => path.join(P, "batch2", f)),
  ...fs.readdirSync(D).filter((f) => f.endsWith(".svg")).map((f) => path.join(D, f)),
];
for (const f of src) fs.writeFileSync(path.join(O, path.basename(f, ".svg") + ".png"), new Resvg(fs.readFileSync(f, "utf8"), { fitTo: { mode: "width", value: 4000 } }).render().asPng());
console.log(src.length);
