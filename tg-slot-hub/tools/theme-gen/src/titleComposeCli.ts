import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { buildTitleSvg, type ComposeSpec } from './titleSvg.js'
import { logError, logInfo } from './log.js'
import { processLogo } from './postProcess.js'
import { resolveGameDir, writeBuffer } from './paths.js'

const USAGE = `사용법: pnpm --filter @tgslot/theme-gen title-compose <게임 폴더> --text "제목" --banner <글자 없는 배너 png> [--top #fff2b0] [--bottom #e0a030] [--stroke #3a2410] [--stroke-px 5]

글자 없는 배너 그림 위에 굵은 고딕 글자(세로 그라데이션 + 외곽선)를 합성해 theme/title.webp 로 굽는다.
Codex 가 제목 철자를 세 번 틀렸을 때만 쓰는 대체 경로다. 배너는 art/raw/title-banner.png 처럼 둔다(gitignore).`

function arg(args: string[], name: string, fallback?: string): string | undefined {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : fallback
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const target = args[0]
  const text = arg(args, '--text')
  const bannerPath = arg(args, '--banner')
  if (target === undefined || text === undefined || bannerPath === undefined) {
    console.log(USAGE)
    process.exit(2)
  }
  const gameDir = resolveGameDir(target)
  const banner = readFileSync(bannerPath)
  const meta = await sharp(banner).metadata()
  const spec: ComposeSpec = {
    text,
    width: meta.width ?? 1536,
    height: meta.height ?? 512,
    top: arg(args, '--top', '#fff2b0') as string,
    bottom: arg(args, '--bottom', '#e0a030') as string,
    stroke: arg(args, '--stroke', '#3a2410') as string,
    strokePx: Number(arg(args, '--stroke-px', '5')),
  }
  const merged = await sharp(banner)
    .ensureAlpha()
    .composite([{ input: Buffer.from(buildTitleSvg(spec)) }])
    .png()
    .toBuffer()
  const out = await processLogo(merged, 1080)
  const outPath = join(gameDir, 'theme', 'title.webp')
  writeBuffer(outPath, out)
  logInfo(`title-compose: ${text} → ${outPath}`)
}

main().catch((error: unknown) => {
  logError(error)
  process.exit(1)
})
