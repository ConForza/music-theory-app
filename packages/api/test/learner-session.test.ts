import { describe, expect, it } from "vitest";
import { register, setup } from "./helpers.ts";

describe("session-bound learner data", () => {
  it("rejects stale reads and writes in either account-switch direction, including queued saves", async () => {
    const { client } = setup();
    const browser = client();
    const first = await register(browser, "ada");
    const a = first.body.session.binding as string;
    expect((await browser.post("/api/auth/logout")).status).toBe(200);
    const second = await register(browser, "bob");
    const b = second.body.session.binding as string;
    expect(a).not.toBe(b);
    const stale = async (binding: string) => {
      const headers = { "x-learner-session": binding };
      for (const [method, path, body] of [
        ["GET", "/api/me/export", undefined],
        ["GET", "/api/progress", undefined],
        ["PATCH", "/api/me/profile", { displayName: "Stale profile edit" }],
        ["POST", "/api/lessons/G1-U3-L03/attempts", {}],
        ["POST", "/api/auth/logout", {}],
      ] as const) {
        const response = await browser.call(method, path, body, headers);
        expect(response.status, path).toBe(409);
        expect(response.body).toEqual({ error: { code: "session_changed", message: expect.any(String) } });
        expect(response.headers.getSetCookie()).toHaveLength(0);
      }
    };
    await stale(a);
    expect((await browser.get("/api/me")).body.user.displayName).toBe("bob");
    await browser.post("/api/auth/logout");
    const ada = await browser.post("/api/auth/login", { email: "ada@example.com", password: "correct horse battery" });
    expect(ada.status).toBe(200);
    await stale(b);
    await stale(a);
    expect((await browser.get("/api/me")).body.user.displayName).toBe("ada");
  });

  it("denies missing session intent and refuses guest exit until access loss is confirmed", async () => {
    const { app, client } = setup();
    const browser = client();
    const guest = await browser.post("/api/auth/guest");
    for (const path of ["/api/me", "/api/me/export", "/api/progress"]) {
      const response = await app.fetch(new Request(`http://test.local${path}`, { headers: { cookie: browser.cookie } }));
      expect(response.status, path).toBe(409);
    }
    expect((await browser.post("/api/auth/logout")).body.error.code).toBe("guest_exit_confirmation");
    expect((await browser.get("/api/me")).body.user.id).toBe(guest.body.user.id);
    expect((await browser.post("/api/auth/logout", { discardGuestAccess: true })).status).toBe(200);
    expect((await browser.get("/api/me")).status).toBe(401);
  });

  it("ignores a learner write interrupted by session revocation while its body is arriving", async () => {
    const { app, client, db } = setup();
    const browser = client();
    await register(browser, "ada");
    let stream!: ReadableStreamDefaultController<Uint8Array>;
    const body = new ReadableStream<Uint8Array>({ start(controller) { stream = controller; } });
    const pending = app.fetch(new Request("http://test.local/api/me/profile", {
      method: "PATCH",
      headers: { cookie: browser.cookie, "x-learner-session": browser.binding!, "content-type": "application/json" },
      body,
      duplex: "half",
    } as RequestInit));
    await browser.post("/api/auth/logout");
    stream.enqueue(new TextEncoder().encode(JSON.stringify({ displayName: "After exit" })));
    stream.close();
    expect((await pending).status).toBe(401);
    expect(db.prepare("SELECT display_name FROM users").get()).toEqual({ display_name: "ada" });
  });

  it("returns a recoverable conflict for concurrent duplicate registration", async () => {
    const { client, db } = setup();
    const results = await Promise.all([register(client(), "ada"), register(client(), "ada")]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(results.find((r) => r.status === 409)?.body.error.code).toBe("email_taken");
    expect(db.prepare("SELECT COUNT(*) AS n FROM users").get()).toEqual({ n: 1 });
  });
});
