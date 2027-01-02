import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { guest, noOverflow, serve } from "./g1lib.mjs";

const engine = process.argv[2] === "webkit" ? webkit : chromium;
const server = await serve({ warmPools: false });
const browser = await engine.launch({ executablePath: process.env.AUDIT_BROWSER_EXECUTABLE });
try {
  const context = await browser.newContext({
    baseURL: server.base, viewport: { width: 320, height: 600 }, isMobile: true, hasTouch: true,
  });
  const { page } = await guest(context);
  await page.goto("/lesson/G4-U5-L24?explore=1");
  await page.getByRole("button", { name: "Let's go" }).click();
  const graceNotes = page.getByRole("img", { name: "A small note appears before each of the two full-sized notes." });
  await graceNotes.waitFor();
  assert.equal(await graceNotes.locator(".n-grace").count(), 2, "two small notes accompany two main notes");
  await noOverflow(page, "G4-U5-L24");
  for (const [node, description, glyph] of [
    ["G2-U5-L24", /thick horizontal line.*number 4/, "4"],
    ["G4-U5-L23", /square-topped sign/, "\uE610"],
    ["G5-U5-L23", /Ped\. and a star/, "\uE650"],
  ]) {
    await page.goto(`/lesson/${node}?explore=1`);
    await page.getByRole("button", { name: "Let's go" }).click();
    const figure = page.getByRole("img", { name: description });
    await figure.waitFor();
    assert.ok((await figure.locator("text").allTextContents()).includes(glyph), `${node} printed the expected symbol`);
    await noOverflow(page, node);
  }
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("heading", { name: "Read the example" }).waitFor();
  assert.equal(await page.getByRole("button", { name: /Play all/ }).count(), 0);
  await page.getByRole("button", { name: "Try some questions" }).click();
  const question = page.locator("section.question");
  await question.getByText(/una corda/).first().waitFor();
  for (const [name, correct] of [["change to a different clef", false], ["use the soft pedal", true]]) {
    await question.getByRole("radio", { name, exact: true }).check();
    const receipt = page.waitForResponse((response) => response.url().endsWith("/attempts") && response.request().method() === "POST");
    await page.getByRole("button", { name: "Check" }).click();
    const answer = await receipt;
    assert.equal(answer.status(), 200);
    assert.equal((await answer.json()).correct, correct);
    if (!correct) await page.getByRole("button", { name: /Try again/ }).click();
  }
  console.log(`${engine.name()}: signs, grace notes, their text equivalents and distinct answers passed at 320 px with simulated touch`);
  await context.close();
} finally {
  await browser.close();
  await server.close();
}
