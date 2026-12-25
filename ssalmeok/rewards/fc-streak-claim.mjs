// Freecash 웹 「스트릭 보상 받기」 하루 1회 (ego lite). 실행: ego-browser nodejs < 이 파일
// 12/15 01:2x 1회 실행 확인: 케이스 «돌려서 확인하기» → ₩13 당첨 → 받기, 잔액 ₩14,666→₩14,680.
// 가드: 창 글자에 결제·구매·입금·KRW·카드가 있으면 누르지 않고 끝낸다. 다른 버튼(친구 초대·첫 인앱 결제)은 건드리지 않는다.
const task = await createTaskSpace("fc streak claim");
const page = task.page("p1");
const bal = async () => (await page.evaluate(() => document.body.innerText.match(/₩\s?[\d,]+/)?.[0] || "?"));
await page.goto("https://freecash.com/ko/earn");
await page.waitForFunction(() => /수익 창출/.test(document.body.innerText), undefined, { timeout: 20000 }).catch(() => {});
const before = await bal();
const opened = await page.evaluate(() => {
  const t = document.body.innerText;
  if (!/연속 달성!/.test(t)) return "NO_STREAK";
  const b = [...document.querySelectorAll("button,a,div")].filter(e => e.innerText?.trim() === "보상 받기").pop();
  if (!b) return "NO_BUTTON";
  b.click(); return "OK";
});
let result = opened;
if (opened === "OK") {
  await page.waitForFunction(() => [...document.querySelectorAll("button")].some(e => e.innerText.trim() === "돌려서 확인하기"), undefined, { timeout: 10000 }).catch(() => {});
  result = await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find(e => e.innerText.trim() === "돌려서 확인하기");
    if (!b) return "NO_SPIN";
    const d = b.closest("[role=dialog]") || document.body;
    if (/결제|구매|입금|KRW|카드/.test(d.innerText)) return "PRICE_GUARD";
    b.click(); return "SPUN";
  });
  if (result === "SPUN") {
    // 뒤에 있는 창은 돌림 연출이 느려 20초를 넘기기도 한다. 「받기」 버튼이 생길 때까지 기다린다.
    await page.waitForFunction(() => [...document.querySelectorAll("[role=dialog] button")].some(e => e.innerText.trim() === "받기"), undefined, { timeout: 90000 }).catch(() => {});
    const got = await page.evaluate(() => {
      const btn = [...document.querySelectorAll("[role=dialog] button")].find(e => e.innerText.trim() === "받기");
      if (!btn) return "";
      const won = btn.closest("[role=dialog]").innerText.match(/당신이 이겼어요\s*₩\s?[\d,]+/)?.[0] || "?";
      btn.click();
      return won.replace(/\s+/g, " ");
    });
    result = got ? "CLAIMED " + got : "SPUN_NOT_CLAIMED";
    if (got) await page.waitForFunction(() => !/당신이 이겼어요/.test(document.body.innerText), undefined, { timeout: 10000 }).catch(() => {});
  }
}
await page.goto("https://freecash.com/ko/earn");
await page.waitForFunction(() => /수익 창출/.test(document.body.innerText), undefined, { timeout: 20000 }).catch(() => {});
console.log(`${new Date().toISOString()} FC streak: ${result} | ${before} -> ${await bal()}`);
await task.finish({ keep: [] });
