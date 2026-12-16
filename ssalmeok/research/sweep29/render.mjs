// node render.mjs <폴더> <가로px> : 폴더의 svg → png (resvg)
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), "../../line-stickers/package.json"));
const { Resvg } = require("@resvg/resvg-js");
const [dir, w] = [process.argv[2], +process.argv[3]];
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".svg"))) fs.writeFileSync(path.join(dir, f.replace(".svg", ".png")), new Resvg(fs.readFileSync(path.join(dir, f), "utf8"), { fitTo: { mode: "width", value: w } }).render().asPng());
