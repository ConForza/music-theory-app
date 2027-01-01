import { chromium, webkit } from "playwright";
import { guest, serve } from "./g1lib.mjs";

const engine = process.argv[2] === "webkit" ? webkit : chromium;
const server = await serve({ warmPools: false });
const browser = await engine.launch();
try {
  const ctx = await browser.newContext({ baseURL: server.base, hasTouch: true });
  const { page } = await guest(ctx);
  let round = 0;
  const start = () => page.goto(`/practice/s.keyboard?run=${++round}`);
  const answer = async (pitch, correct) => {
    await page.locator(`section.question button[data-key="${pitch}"]`).tap();
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await page.getByText(correct ? "Correct!" : "Not quite", { exact: true }).waitFor();
    await page.getByRole("button", { name: correct ? "Continue" : "Try again", exact: true }).click();
  };
  const play = async ({ wrong = false, reload = false } = {}) => {
    if (wrong) await answer(62, false);
    await answer(60, true);
    if (reload) await page.reload();
    await answer(70, true);
    await page.getByRole("radio", { name: "A tone", exact: true }).check();
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByText(`${wrong ? 2 : 3} of 3 right first time.`, { exact: true }).waitFor();
  };
  for (const options of [{}, { reload: true }, { wrong: true }]) {
    await start();
    await play(options);
  }
  console.log(`${engine.name()}: perfect repeat, reload and first-miss score verified`);
  await ctx.close();
} finally {
  await browser.close();
  await server.close();
}
