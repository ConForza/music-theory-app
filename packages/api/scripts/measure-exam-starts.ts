/** Synthetic concurrent starts and unrelated profile saves over HTTP. Run with node --import tsx. */
import { once } from "node:events";
import { createApp } from "../src/app.ts";
import { loadCourse } from "../src/course.ts";
import { openDb } from "../src/db.ts";
import { createHttpServer } from "../src/server.ts";

const grade = Number(process.argv[2] ?? "5");
const parallel = Number(process.argv[3] ?? "4");
if (!Number.isInteger(grade) || grade < 1 || grade > 5 || !Number.isInteger(parallel) || parallel < 2 || parallel > 16) {
  throw new Error("Usage: node --import tsx packages/api/scripts/measure-exam-starts.ts <grade 1–5> <parallel learners 2–16>");
}

const db = openDb(":memory:");
const app = createApp({ db, course: loadCourse() });
const cold = process.argv.includes("--cold");
const warmStart = performance.now();
const candidates = cold ? null : app.engagement.review.warmPools();
console.log(JSON.stringify({ grade, parallel, cold, warmMs: Math.round(performance.now() - warmStart), candidates }));
const server = createHttpServer(app);
server.listen(0, "127.0.0.1");
await once(server, "listening");
const address = server.address();
if (!address || typeof address === "string") throw new Error("No TCP address");
const host = `http://127.0.0.1:${address.port}`;

async function request(path: string, method: string, body: unknown, cookie?: string, binding?: string) {
  const started = performance.now();
  const response = await fetch(host + path, {
    method,
    headers: {
      "content-type": "application/json",
      connection: "close",
      ...(cookie ? { cookie } : {}),
      ...(binding ? { "x-learner-session": binding } : {}),
    },
    body: JSON.stringify(body),
  });
  const raw = await response.text();
  const duration = Math.round(performance.now() - started);
  if (!response.ok || !raw) throw new Error(`${method} ${path}: HTTP ${response.status} after ${duration} ms`);
  return { duration, result: JSON.parse(raw), cookies: response.headers.getSetCookie() };
}

try {
  const pupils = await Promise.all(Array.from({ length: parallel + 1 }, async () => {
    const guest = await request("/api/auth/guest", "POST", {});
    return { cookie: guest.cookies[0]!.split(";")[0]!, binding: guest.result.session.binding as string | undefined };
  }));
  const saver = pupils.pop()!;
  const save = (grade: number) => request("/api/me/profile", "PATCH", { selectedGrade: grade }, saver.cookie, saver.binding);
  const isolated = await Promise.all([save(2), save(3), save(4)]);
  const starts = pupils.map(({ cookie, binding }, i) => request(`/api/exams/${grade}/start`, "POST", { mode: "mock", seed: 11 + i * 12 }, cookie, binding));
  const [paperResults, saveResults] = await Promise.all([Promise.allSettled(starts), Promise.allSettled([save(2), save(3), save(4)])]);
  const papers = paperResults.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
  const saves = saveResults.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
  const resumed = await Promise.allSettled(pupils.map(({ cookie, binding }) => request(`/api/exams/${grade}/start`, "POST", { mode: "mock" }, cookie, binding)));
  const ids = papers.map((p) => p.result.id);
  const failures = [...paperResults, ...saveResults, ...resumed].flatMap((r) => r.status === "rejected" ? [String(r.reason)] : []);
  const samePapers = new Set(ids).size === pupils.length && resumed.every((r, i) => r.status === "fulfilled" && r.value.result.id === ids[i]);
  const stats = (rows: { duration: number }[]) => {
    const sorted = rows.map((r) => r.duration).sort((a, b) => a - b);
    return { ms: sorted, p95: sorted[Math.ceil(sorted.length * 0.95) - 1], max: sorted.at(-1) };
  };
  console.log(JSON.stringify({
    isolatedSaves: stats(isolated), simultaneousStarts: stats(papers), simultaneousSaves: stats(saves),
    resumed: stats(resumed.flatMap((r) => r.status === "fulfilled" ? [r.value] : [])), samePapers, failures,
  }, null, 2));
  if (failures.length || !samePapers) process.exitCode = 1;
} finally {
  server.close();
  db.close();
}
