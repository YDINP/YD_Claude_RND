"""Codex CLI 내장 image_gen 으로 컷 생성 -> raw/ 로 회수 (세종사이버대_K빌런/build/gen_gpt.py 에서 확장).
사용: python gen.py spec.json 태그
spec = {"style": "...", "size": "1024x1536", "refs": ["ref.png", ...], "images": [{"id": "01", "en": "..."}]}
refs 가 있으면 codex exec -i 로 붙여 인물 일관성 참조로 쓴다.
"""
import datetime, glob, json, os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = os.environ.get("CODEX_MODEL", "gpt-5.6-sol")

def main():
    spec = json.load(open(sys.argv[1], encoding="utf-8")); tag = sys.argv[2]
    style, items, size = spec["style"], spec["images"], spec.get("size", "1024x1536")
    refs = [os.path.join(HERE, r) for r in spec.get("refs", [])]
    lines = [f"Image {i+1}: {it['en']}" for i, it in enumerate(items)]
    ref_note = ("The attached image(s) are the CHARACTER REFERENCE SHEET. Keep every character's face, hair, age, body and clothing "
                "exactly consistent with the reference. " if refs else "")
    prompt = (f"Use your built-in image_gen tool to generate exactly {len(items)} images (size {size}), one image_gen call per image, "
              f"strictly in the order listed. Do not write any files and do not run scripts; just generate the images and stop. "
              f"{ref_note}Apply this SHARED STYLE to every image: {style}\n\n" + "\n".join(lines) + "\n\nDo not ask questions.")
    home = os.environ["CODEX_HOME"]; codex = shutil.which("codex.cmd") or shutil.which("codex")
    t0 = datetime.datetime.now().astimezone().isoformat(timespec="seconds")
    cmd = [codex, "exec", "--json", "-m", MODEL, "-s", "read-only", "--skip-git-repo-check", "-c", 'windows.sandbox="unelevated"', "-C", HERE]
    for r in refs: cmd += ["-i", r]
    p = subprocess.run(cmd + ["-"], input=prompt, capture_output=True, text=True, encoding="utf-8", timeout=2400)
    raw = os.path.join(HERE, "raw"); os.makedirs(raw, exist_ok=True)
    open(os.path.join(raw, f"codex_{tag}.jsonl"), "w", encoding="utf-8", newline="").write(p.stdout)
    tid = next(json.loads(l)["thread_id"] for l in p.stdout.splitlines() if '"thread.started"' in l)
    pngs = sorted(glob.glob(os.path.join(home, "generated_images", tid, "*.png")), key=os.path.getmtime)
    print("thread", tid, "images", len(pngs))
    rec = []
    for it, src in zip(items, pngs):
        dst = os.path.join(raw, f"{tag}_{it['id']}.png"); shutil.copy2(src, dst)
        rec.append(dict(id=it["id"], file=os.path.relpath(dst, HERE), prompt=it["en"], refs=spec.get("refs", [])))
    log = os.path.join(HERE, "생성기록.json")
    allr = json.load(open(log, encoding="utf-8")) if os.path.exists(log) else []
    allr.append(dict(service="OpenAI ChatGPT (Codex CLI 내장 image_gen)", model=MODEL, thread_id=tid, tag=tag, style=style,
                     started=t0, finished=datetime.datetime.now().astimezone().isoformat(timespec="seconds"), runs=rec))
    open(log, "w", encoding="utf-8", newline="").write(json.dumps(allr, ensure_ascii=False, indent=2) + "\n")
    if len(pngs) < len(items): print("부족", p.stderr[-2000:])

if __name__ == "__main__":
    main()
