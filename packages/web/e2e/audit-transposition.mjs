import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { guest, serve } from "./g1lib.mjs";

const engine = process.argv[2] === "webkit" ? webkit : chromium;
const server = await serve({ warmPools: false });
const browser = await engine.launch({ executablePath: process.env.AUDIT_BROWSER_EXECUTABLE });
try {
  const context = await browser.newContext({ baseURL: server.base });
  await context.addInitScript(() => {
    window.testFrequencies = [];
    class Param {
      value = 0;
      setValueAtTime() { return this; }
      exponentialRampToValueAtTime() { return this; }
      setTargetAtTime() { return this; }
      cancelScheduledValues() { return this; }
    }
    window.AudioContext = class {
      currentTime = 0;
      state = "running";
      destination = {};
      createGain() { return { gain: new Param(), connect: (node) => node }; }
      createOscillator() {
        const frequency = new Param();
        return {
          frequency, connect: (node) => node, stop() {},
          start() { window.testFrequencies.push(frequency.value); },
        };
      }
    };
  });
  const { page } = await guest(context);
  await page.goto("/lesson/G5-U3-L05?explore=1");
  await page.getByRole("button", { name: /Let's go/ }).click();
  for (const [label, expected] of [
    ["Listen to written pitches", [440, 493.883, 554.365, 440]],
    ["Listen to concert pitches", [391.995, 440, 493.883, 391.995]],
  ]) {
    await page.evaluate(() => { window.testFrequencies.length = 0; });
    await page.getByRole("button", { name: label, exact: true }).click();
    const fundamental = await page.evaluate(() => window.testFrequencies.filter((_, i) => i % 3 === 0));
    assert.equal(fundamental.length, expected.length, label);
    fundamental.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 0.01, `${label}: pitch ${i + 1} was ${value} Hz`));
  }
  console.log(`${engine.name()}: both labelled clarinet controls scheduled the expected pitches`);
  await context.close();
} finally {
  await browser.close();
  await server.close();
}
