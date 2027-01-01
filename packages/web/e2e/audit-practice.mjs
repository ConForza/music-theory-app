import { chromium, webkit } from "playwright";
import { guest, serve } from "./g1lib.mjs";

const engine = process.argv[2] === "webkit" ? webkit : chromium;
const server = await serve();
const browser = await engine.launch();
try {
  const ctx = await browser.newContext({ baseURL: server.base, hasTouch: true });
  const { page } = await guest(ctx);
  await page.goto("/practice");
  const start = () => page.getByRole("link", { name: /^Start .*keyboard/i }).first().click();
  const answer = async (label, correct) => {
    await page.getByRole("button", { name: label }).first().tap();
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await page.getByText(correct ? "Correct!" : "Not quite", { exact: true }).waitFor();
    await page.getByRole("button", { name: correct ? "Continue" : "Try again", exact: true }).click();
  };
  const play = async ({ wrong = false, reload = false } = {}) => {
    if (wrong) await answer(/^D\d?\b/i, false);
    await answer(/^C\d?\b/i, true);
    if (reload) await page.reload();
    await answer(/^A sharp|^B flat/i, true);
    await page.getByRole("radio", { name: "A tone", exact: true }).check();
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByText(`${wrong ? 2 : 3} of 3 right first time.`, { exact: true }).waitFor();
  };
  for (const options of [{}, { reload: true }, { wrong: true }]) {
    await start();
    await play(options);
    await page.getByRole("link", { name: "More practice sets" }).click();
  }
  console.log(`${engine.name()}: perfect repeat, reload and first-miss score verified`);
  await ctx.close();
} finally {
  await browser.close();
  await server.close();
}
