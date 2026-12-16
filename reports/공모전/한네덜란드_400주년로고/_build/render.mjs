import { createRequire } from 'node:module'; import fs from 'node:fs';
const { Resvg } = createRequire('D:/Temp/claude/s/021853995275/scratchpad/rs/x.js')('@resvg/resvg-js');
const [,, i, o, w] = process.argv;
fs.writeFileSync(o, new Resvg(fs.readFileSync(i,'utf8'), { fitTo:{mode:'width',value:+w}, background:'#ffffff' }).render().asPng());
