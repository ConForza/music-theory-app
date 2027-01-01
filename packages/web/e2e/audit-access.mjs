import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { guest, serve } from "./g1lib.mjs";

const engine = process.argv[2] === "webkit" ? webkit : chromium;
const server = await serve({ warmPools: false });
const browser = await engine.launch({ executablePath: process.env.AUDIT_BROWSER_EXECUTABLE });
try {
  const ctx = await browser.newContext({ baseURL: server.base, hasTouch: true });
  const { page } = await guest(ctx);
  await page.goto("/learn");
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.waitFor();

  for (const width of [320, 859, 860, 932, 1024]) {
    for (const height of [320, 355, 430]) {
      await page.setViewportSize({ width, height });
      const links = nav.getByRole("link");
      for (let i = 0; i < await links.count(); i++) {
        const link = links.nth(i);
        await link.focus();
        const reachable = await link.evaluate((a) => {
          const box = a.getBoundingClientRect();
          return box.height > 0 && box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth;
        });
        assert.ok(reachable, `navigation link ${i} at ${width} × ${height}`);
      }
    }
  }

  await page.setViewportSize({ width: 932, height: 355 });
  await nav.getByRole("link", { name: "Settings" }).tap();
  await page.getByRole("heading", { name: "Settings" }).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await nav.getByRole("link", { name: "Learn" }).tap();
  const opener = page.getByRole("button", { name: /locked/i }).first();
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  for (const key of ["Shift+Tab", "Shift+Tab", "Shift+Tab", "Tab", "Tab", "Tab"]) {
    await page.keyboard.press(key);
    assert.ok(await dialog.evaluate((d) => d.contains(document.activeElement)), `focus after ${key}`);
  }
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await opener.evaluate((button) => button === document.activeElement));
  console.log(`${engine.name()}: navigation at 15 viewports and modal keyboard checks passed (simulated touch).`);
  await ctx.close();
} finally {
  await browser.close();
  await server.close();
}
