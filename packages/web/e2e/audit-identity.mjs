import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { apiCall, serve } from "./g1lib.mjs";

const engine = process.argv[2] === "webkit" ? webkit : chromium;
const server = await serve({ warmPools: false });
const browser = await engine.launch({ executablePath: process.env.AUDIT_BROWSER_EXECUTABLE });
try {
  const context = await browser.newContext({ baseURL: server.base, serviceWorkers: "block" });
  const ada = await context.newPage();
  const other = await context.newPage();
  await ada.goto("/welcome");
  await other.goto("/welcome");
  const password = "fictional shared-device test password";
  const register = async (page, displayName) => {
    const email = `${displayName.toLowerCase()}@example.com`;
    assert.equal((await apiCall(page, "POST", "/api/auth/register", { email, password, displayName })).status, 200);
    assert.equal((await apiCall(page, "PATCH", "/api/me/profile", { onboarded: true, selectedGrade: 1 })).status, 200);
  };
  const logout = async (page) => assert.equal((await apiCall(page, "POST", "/api/auth/logout", {})).status, 200);
  const settings = async (page, name) => {
    await page.goto("/settings");
    await page.getByRole("heading", { name: "Settings" }).waitFor();
    assert.equal(await page.getByLabel("Nickname").inputValue(), name);
  };

  await register(ada, "Ada");
  await settings(ada, "Ada");
  await ada.route("**/api/me/profile", (route) =>
    route.request().method() === "PATCH" ? route.abort("internetdisconnected") : route.continue());
  await ada.getByLabel("Nickname").fill("Ada from the old tab");
  await ada.getByRole("button", { name: "Save nickname" }).click();
  await ada.getByRole("button", { name: "Try again" }).waitFor();

  await logout(other);
  await register(other, "Ben");
  await settings(other, "Ben");
  await ada.unroute("**/api/me/profile");
  const blockedSave = ada.waitForResponse((response) =>
    response.url().endsWith("/api/me/profile") && response.request().method() === "PATCH");
  await ada.getByRole("button", { name: "Try again" }).click();
  assert.equal((await blockedSave).status(), 409);
  assert.equal((await apiCall(other, "GET", "/api/me")).body.user.displayName, "Ben");

  await logout(ada);
  assert.equal((await apiCall(ada, "POST", "/api/auth/login", { email: "ada@example.com", password })).status, 200);
  const blockedExport = other.waitForResponse((response) => response.url().endsWith("/api/me/export"));
  await other.getByRole("button", { name: "Download my data" }).click();
  const exportResponse = await blockedExport;
  assert.equal(exportResponse.status(), 409);
  assert.deepEqual(Object.keys(await exportResponse.json()), ["error"]);
  assert.equal((await apiCall(ada, "GET", "/api/me")).body.user.displayName, "Ada");
  await context.close();
  console.log(`${engine.name()}: both account-switch directions and an interrupted nickname save passed`);
} finally {
  await browser.close();
  await server.close();
}
