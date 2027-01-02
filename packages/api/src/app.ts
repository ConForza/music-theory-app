import { z } from "zod";
import * as auth from "./auth.ts";
import { COOKIE, RateLimiter } from "./auth.ts";
import { clientKey } from "./net.ts";
import type { Course } from "./course.ts";
import type { Db } from "./db.ts";
import { tx } from "./db.ts";
import type { ErasureLog } from "./erasures.ts";
import { ApiError } from "./errors.ts";
import { PHASES, ProgressService } from "./progress.ts";
import { PracticeService } from "./practice.ts";
import { backfillPracticeExposure, backfillVisibleIdentity } from "./backfill.ts";
import { NodeRunService } from "./node-run.ts";
import { PrepService } from "./prep.ts";
import { RevisionService } from "./revision.ts";
import { TopicPracticeService } from "./topic-practice.ts";
import { DEFAULT_PREP, gatesFromEnv, type PrepConfig, type ReleaseGates } from "./prep-config.ts";
import { Engagement } from "./engagement.ts";
import { ManualClock, isValidTimezone, systemClock, type Clock } from "./clock.ts";
import { LearnerResponse } from "@mtp/engine";

export const Settings = z
  .object({
    theme: z.enum(["system", "light", "dark"]).default("system"),
    motion: z.enum(["system", "reduce", "full"]).default("system"),
    sound: z.boolean().default(true),
    /** Brief 10 accommodation: extra time (percent) added to a timed mock examination. Never changes a score. */
    examExtraTime: z.number().int().refine((v) => [0, 25, 50, 100].includes(v), "Choose 0, 25, 50 or 100.").default(0),
  })
  .strict();
export type Settings = z.infer<typeof Settings>;
/**
 * A settings change names only what it changes. It must NOT be `Settings.partial()`: that keeps each field's default, so a patch of
 * one preference would silently carry the defaults for the others and overwrite the learner's saved choices.
 */
const SettingsPatch = z
  .object({
    theme: z.enum(["system", "light", "dark"]).optional(),
    motion: z.enum(["system", "reduce", "full"]).optional(),
    sound: z.boolean().optional(),
    examExtraTime: z.number().int().refine((v) => [0, 25, 50, 100].includes(v), "Choose 0, 25, 50 or 100.").optional(),
  })
  .strict();

export interface AppOptions {
  db: Db;
  course: Course;
  /** Mark cookies Secure (set when served over HTTPS). */
  secureCookies?: boolean;
  /** Preview policy, see path-state.ts. Defaults to true while most lessons are unwritten. */
  waiveUnwrittenPrerequisites?: boolean;
  /** Origins allowed for state-changing requests besides the request's own host. */
  allowedOrigins?: string[];
  /**
   * How many reverse proxies we run in front of this process (0 = none, the default). Only then is `x-forwarded-for`
   * read, and only the entry that many hops from the right. See docs/development/DEPLOYMENT.md.
   */
  trustedProxyHops?: number;
  /** The server's clock (tests and browser journeys inject one). Never taken from a request. */
  clock?: Clock;
  /** New practice papers or placement checks one learner may start per 10 minutes (default 4). Planning one costs the server's single thread about 0.4 to 3 s, so it is rationed; resuming an open one is free. */
  prepStartsPer10Min?: number;
  /** New topic-practice sessions one learner may start per 10 minutes (default 30). Planning one generates up to 20 questions; viewing or resuming is free. */
  topicStartsPer10Min?: number;
  /** Brief 10 product defaults (tests override them; production uses DEFAULT_PREP). */
  prep?: PrepConfig;
  /** What learners may be shown. Omitted: read from the environment (`MTP_SHOW_READINESS`), which is OFF unless set to `teacher-approved`. */
  releaseGates?: ReleaseGates;
  /**
   * New guest accounts one client address may create per 15 minutes (default 60: room for a class or a household behind one address,
   * far below what an automated loop needs). Counted per process; see docs/development/DEPLOYMENT.md.
   */
  guestCreationsPer15Min?: number;
  /** New accounts one client address may register per 15 minutes (default 20). A class registering from one school network may need more. */
  registrationsPer15Min?: number;
  /**
   * Where account deletions are logged (student release, erasures.ts) so a restored backup cannot bring an erased learner back. When
   * given, a deletion is logged durably BEFORE it happens, and nothing is deleted if the log cannot be written.
   */
  erasures?: ErasureLog;
  /** Expose POST /api/test/clock so browser journeys can move time forward. For tests only; never enable in production. */
  testClock?: boolean;
}

/** What the HTTP server knows about the connection; never taken from request headers. */
export interface Connection {
  remoteAddress?: string;
}

const Email = z.string().trim().toLowerCase().email().max(254);
const Password = z.string().min(8, "Use at least 8 characters.").max(128);
const DisplayName = z.string().trim().min(1, "Choose a nickname.").max(30);
const Uuid = z.string().uuid();
const ProfilePatch = z
  .object({
    experience: z.enum(["new", "some"]).optional(),
    selectedGrade: z.number().int().min(1).max(5).optional(),
    onboarded: z.boolean().optional(),
    displayName: DisplayName.optional(),
    settings: SettingsPatch.optional(),
    /** IANA timezone; the day boundaries for goals, streaks and review dates. */
    timezone: z.string().min(1).max(64).refine(isValidTimezone, "Unknown timezone.").optional(),
    /** Sessions per day; 0 turns the daily goal (and the streak display) off. */
    dailyGoal: z.number().int().min(0).max(5).optional(),
  })
  .strict();
const AttemptBody = z
  .object({
    attemptId: Uuid,
    itemId: z.string().min(1).max(100),
    /** Every learner answer shape the engine accepts (bounded and spelling-aware); never a correctness claim. */
    response: LearnerResponse,
  })
  .strict();

interface Ctx {
  req: Request;
  url: URL;
  params: string[];
  user?: auth.User;
  token?: string;
  body: () => Promise<unknown>;
  requireLiveSession: () => void;
  cookies: string[];
  /** Rate-limiting identity of the caller, derived from the connection (see net.ts). */
  client: string;
}
type Handler = (ctx: Ctx) => Promise<unknown> | unknown;
interface Route {
  method: string;
  pattern: RegExp;
  needsAuth: boolean;
  handler: Handler;
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (header ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i <= 0) continue;
    const raw = part.slice(i + 1).trim();
    // A malformed value (e.g. a lone "%") is kept as sent rather than failing the whole request; it then simply matches no session.
    try {
      out[part.slice(0, i).trim()] = decodeURIComponent(raw);
    } catch {
      out[part.slice(0, i).trim()] = raw;
    }
  }
  return out;
}

export function createApp(opts: AppOptions) {
  const { db, course } = opts;
  const clock: Clock = opts.testClock ? (opts.clock ?? new ManualClock()) : (opts.clock ?? systemClock);
  const engagement = new Engagement(db, course, clock, course.ix.c.policy);
  const progress = new ProgressService(db, course, { waiveUnwrittenPrerequisites: opts.waiveUnwrittenPrerequisites ?? true }, engagement, clock);
  const policy = { waiveUnwrittenPrerequisites: opts.waiveUnwrittenPrerequisites ?? true };
  const nodes = new NodeRunService(db, course, policy, clock, engagement);
  const practice = new PracticeService(db, course, clock);
  const planLimiter = new RateLimiter(opts.prepStartsPer10Min ?? 4, 10 * 60_000);
  const prep = new PrepService(db, course, clock, nodes, opts.prep ?? DEFAULT_PREP, (userId) => {
    try {
      planLimiter.check(`plan:${userId}`);
    } catch {
      throw new ApiError(429, "rate_limited", "You've started several papers in a short time. Finish or resume one, or wait a few minutes before starting another. Your open paper is still saved.");
    }
  }, opts.releaseGates ?? gatesFromEnv());
  const planIpLimiter = new RateLimiter(60, 10 * 60_000);
  const revision = new RevisionService(db, course, clock, engagement, prep, opts.prep ?? DEFAULT_PREP);
  const topicLimiter = new RateLimiter(opts.topicStartsPer10Min ?? 30, 10 * 60_000);
  const topics = new TopicPracticeService(db, course, clock, engagement, (userId) => {
    try {
      topicLimiter.check(`topic:${userId}`);
    } catch {
      throw new ApiError(429, "rate_limited", "You've started a lot of practice sessions in a short time. Carry on with the one you have, or wait a few minutes.");
    }
  });
  // One-time recovery for historical practice without exposure identities; idempotent on startup.
  backfillPracticeExposure(db, practice, clock);
  // Review of PR #26 (P1): give earlier help records their order-insensitive identity too; idempotent on startup.
  backfillVisibleIdentity(db, course, practice, clock);
  // Sign-in is limited per account (so one account cannot be guessed at) and, more loosely, per address. Registration is
  // limited per address with headroom for a classroom or household sharing one; the caps are per process.
  const loginLimiter = new RateLimiter(10);
  const loginIpLimiter = new RateLimiter(60);
  const registerLimiter = new RateLimiter(opts.registrationsPer15Min ?? 20);
  // Guest accounts need no email or password, so creating them is limited per address as registration is (audit #19: 300 from one address in 1.4 s).
  const guestLimiter = new RateLimiter(opts.guestCreationsPer15Min ?? 60);
  const routes: Route[] = [];
  const route = (method: string, path: string, needsAuth: boolean, handler: Handler) =>
    routes.push({ method, pattern: new RegExp(`^${path.replace(/:[a-zA-Z]+/g, "([^/]+)")}$`), needsAuth, handler });

  const sessionCookie = (token: string, maxAge: number) =>
    `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${opts.secureCookies ? "; Secure" : ""}`;
  const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${opts.secureCookies ? "; Secure" : ""}`;
  const parse = <T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> => {
    const r = schema.safeParse(data);
    if (!r.success) throw new ApiError(400, "bad_request", r.error.issues[0]?.message ?? "Invalid request.", { issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
    return r.data;
  };
  const profileOf = (userId: string) => {
    const p = db.prepare("SELECT experience, selected_grade, onboarded, settings, timezone, daily_goal FROM profiles WHERE user_id = ?").get(userId) as {
      experience: string | null; selected_grade: number; onboarded: number; settings: string; timezone: string; daily_goal: number;
    };
    return { experience: p.experience, selectedGrade: p.selected_grade, onboarded: p.onboarded === 1, settings: Settings.parse(JSON.parse(p.settings)), timezone: p.timezone, dailyGoal: p.daily_goal };
  };
  /**
   * `session.expiresAt` is when THIS sign-in ends (the server's stored expiry, never a client value). A guest has no other way back to
   * their progress, so the app warns them before it; `guestAccessEndsInDays` is the whole days left, computed with the server's clock.
   */
  const me = (user: auth.User, token?: string) => {
    const expiresAt = auth.sessionExpiry(db, token);
    const days = expiresAt ? Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 86400_000)) : null;
    return { user, profile: profileOf(user.id), session: { binding: token ? auth.sessionBinding(token) : null, expiresAt, guestAccessEndsInDays: user.isGuest ? days : null, guestWarningDays: auth.GUEST_WARNING_DAYS } };
  };
  const startSession = (ctx: Ctx, userId: string) => {
    const s = auth.createSession(db, userId);
    ctx.cookies.push(sessionCookie(s.token, s.maxAgeSeconds));
    ctx.token = s.token;
  };
  const nodeParam = (id: string) => {
    if (!course.ix.nodeById.has(id)) throw new ApiError(404, "not_found", "That lesson does not exist.");
    return id;
  };

  route("GET", "/api/health", false, () => ({ ok: true, curriculumVersion: course.version }));
  route("GET", "/api/course", false, () => course.view);

  // ---- accounts -----------------------------------------------------------
  const sessionEnded = () => new ApiError(401, "session_ended", "Your sign-in has changed. Reopen the app to continue.");
  const matchIntendedSession = (ctx: Ctx) => {
    const expected = ctx.req.headers.get("x-learner-session");
    if (ctx.user && (!ctx.token || expected !== auth.sessionBinding(ctx.token))) {
      throw new ApiError(409, "session_changed", "Someone else may have signed in here. Reopen the app to continue.");
    }
    if (!ctx.user && expected && expected !== "signed-out") throw sessionEnded();
    ctx.requireLiveSession();
  };

  route("POST", "/api/auth/guest", false, async (ctx) => {
    matchIntendedSession(ctx);
    // A caller who already has a session gets it back and creates nothing, so only genuinely new accounts are counted.
    if (ctx.user) return me(ctx.user, ctx.token);
    guestLimiter.check(`guest:${ctx.client}`);
    const user = auth.createUser(db, { displayName: "Guest" });
    startSession(ctx, user.id);
    return me(user, ctx.token);
  });

  route("POST", "/api/auth/register", false, async (ctx) => {
    const body = parse(z.object({ email: Email, password: Password, displayName: DisplayName }).strict(), await ctx.body());
    matchIntendedSession(ctx);
    registerLimiter.check(`reg:${ctx.client}`);
    const existing = auth.findByEmail(db, body.email);
    if (existing) {
      // A retry of a registration whose response was lost: the caller's own session already belongs to this account (a
      // guest upgraded in place), and the same password proves it is the same request. Answer as the first call did,
      // creating nothing. A caller with no session, or another account's, still gets email_taken and must sign in.
      if (ctx.user?.id === existing.id) {
        loginLimiter.check(`login:${body.email}`);
        if (existing.passwordHash && (await auth.verifyPassword(body.password, existing.passwordHash))) {
          ctx.requireLiveSession();
          return me(ctx.user, ctx.token);
        }
      }
      throw auth.emailTaken();
    }
    const passwordHash = await auth.hashPassword(body.password);
    ctx.requireLiveSession();
    if (auth.findByEmail(db, body.email)) throw auth.emailTaken();
    if (ctx.user?.isGuest) {
      // Upgrade in place: the guest's progress stays attached to the same learner. The privilege changes, so the guest session is replaced.
      // The guest identity was read before the body and the slow hash, so it is checked again, and the guest token consumed, in the same
      // transaction as the upgrade: a registration that raced a sign-out or sign-in is refused rather than reviving a session.
      // If this reply is lost the old cookie no longer signs in; the form then signs in with the details just typed (see AccountForm).
      const { user, session } = auth.upgradeGuestWithSession(db, ctx.token, ctx.user.id, { displayName: body.displayName, email: body.email, passwordHash });
      ctx.cookies.push(sessionCookie(session.token, session.maxAgeSeconds));
      ctx.token = session.token;
      return me(user, ctx.token);
    }
    const user = auth.createUser(db, { displayName: body.displayName, email: body.email, passwordHash });
    if (ctx.token) auth.destroySession(db, ctx.token);
    startSession(ctx, user.id);
    return me(user, ctx.token);
  });

  route("POST", "/api/auth/login", false, async (ctx) => {
    // `onlyIfSignedOut`: the registration form's recovery after a lost reply. It may sign in only if this device has no live session (or
    // already has this very account's); it must never replace a different learner who signed in meanwhile.
    const body = parse(z.object({ email: Email, password: z.string().min(1).max(128), onlyIfSignedOut: z.boolean().optional() }).strict(), await ctx.body());
    loginIpLimiter.check(`loginip:${ctx.client}`);
    loginLimiter.check(`login:${body.email}`);
    const found = auth.findByEmail(db, body.email);
    // Same error and similar work whether or not the account exists.
    const ok = found?.passwordHash ? await auth.verifyPassword(body.password, found.passwordHash) : (await auth.hashPassword(body.password), false);
    if (!found || !ok) throw new ApiError(401, "bad_credentials", "That email and password don't match.");
    ctx.requireLiveSession();
    if (body.onlyIfSignedOut && ctx.user) {
      if (ctx.user.id === found.id) return me(ctx.user, ctx.token);
      throw new ApiError(409, "signed_in", "Someone else is signed in on this device. Sign out first, then sign in.");
    }
    if (!body.onlyIfSignedOut) matchIntendedSession(ctx);
    // The password was checked against the hash read before the slow scrypt step. A reset or change may have committed meanwhile (and
    // ended every session); the session is issued only if the stored hash is still the one verified, checked in the same transaction.
    const issued = tx(db, () => {
      if (!auth.passwordHashIs(db, found.id, found.passwordHash)) return false;
      if (ctx.token) auth.destroySession(db, ctx.token);
      startSession(ctx, found.id);
      return true;
    });
    if (!issued) throw new ApiError(401, "bad_credentials", "That email and password don't match.");
    const { passwordHash: _omit, ...user } = found;
    return me(user, ctx.token);
  });

  // Change password (student release): a learner given a temporary password by their teacher replaces it. Every other session of the
  // account ends; this device stays signed in. Refused if the password changed since it was checked (a concurrent reset).
  route("POST", "/api/me/password", true, async (ctx) => {
    const body = parse(z.object({ currentPassword: z.string().min(1).max(128), newPassword: Password }).strict(), await ctx.body());
    const user = ctx.user!;
    if (user.isGuest || !user.email) throw new ApiError(400, "bad_request", "Guests have no password. Create an account to set one.");
    loginLimiter.check(`login:${user.email}`);
    const found = auth.findByEmail(db, user.email);
    if (!found?.passwordHash || found.id !== user.id || !(await auth.verifyPassword(body.currentPassword, found.passwordHash))) {
      throw new ApiError(401, "bad_credentials", "Your current password isn't right.");
    }
    const next = await auth.hashPassword(body.newPassword);
    const changed = tx(db, () => {
      ctx.requireLiveSession();
      if (!auth.passwordHashIs(db, user.id, found.passwordHash)) return false;
      auth.setPassword(db, user.id, next, ctx.token);
      return true;
    });
    if (!changed) throw new ApiError(409, "password_changed", "Your password was changed somewhere else just now. Sign in again.");
    return { ok: true };
  });

  route("POST", "/api/auth/logout", false, async (ctx) => {
    // When the cookie is already expired, ending the local sign-in is harmless.
    if (!ctx.user && ctx.req.headers.has("x-learner-session")) throw sessionEnded();
    matchIntendedSession(ctx);
    const { discardGuestAccess } = parse(z.object({ discardGuestAccess: z.literal(true).optional() }).strict(), await ctx.body());
    if (ctx.user?.isGuest && !discardGuestAccess) {
      throw new ApiError(409, "guest_exit_confirmation", "Save your progress to an account or confirm that you want to end guest access.");
    }
    auth.destroySession(db, ctx.token);
    ctx.cookies.push(clearCookie());
    return { ok: true };
  });

  route("GET", "/api/me", true, (ctx) => me(ctx.user!, ctx.token));

  route("PATCH", "/api/me/profile", true, async (ctx) => {
    const patch = parse(ProfilePatch, await ctx.body());
    const cur = profileOf(ctx.user!.id);
    const settings = Settings.parse({ ...cur.settings, ...(patch.settings ?? {}) });
    const maxGoal = course.ix.c.policy.daily?.maxSessions ?? 5;
    if ((patch.dailyGoal ?? 0) > maxGoal) throw new ApiError(400, "bad_request", `Choose a goal of ${maxGoal} sessions a day or fewer.`);
    db.prepare("UPDATE profiles SET experience = ?, selected_grade = ?, onboarded = ?, settings = ?, timezone = ?, daily_goal = ?, updated_at = ? WHERE user_id = ?").run(
      patch.experience ?? cur.experience,
      patch.selectedGrade ?? cur.selectedGrade,
      (patch.onboarded ?? cur.onboarded) ? 1 : 0,
      JSON.stringify(settings),
      patch.timezone ?? cur.timezone,
      patch.dailyGoal ?? cur.dailyGoal,
      new Date().toISOString(),
      ctx.user!.id,
    );
    if (patch.displayName) db.prepare("UPDATE users SET display_name = ? WHERE id = ?").run(patch.displayName, ctx.user!.id);
    return me({ ...ctx.user!, displayName: patch.displayName ?? ctx.user!.displayName }, ctx.token);
  });

  route("GET", "/api/me/export", true, (ctx) => {
    const id = ctx.user!.id;
    const all = (sql: string) => db.prepare(sql).all(id);
    return {
      exportedAt: new Date().toISOString(),
      user: ctx.user,
      profile: profileOf(id),
      lessonProgress: all("SELECT * FROM lesson_progress WHERE user_id = ?"),
      attempts: all("SELECT * FROM attempts WHERE user_id = ? ORDER BY created_at"),
      hintUses: all("SELECT * FROM hint_uses WHERE user_id = ? ORDER BY rowid"),
      practiceAttempts: all("SELECT * FROM practice_attempts WHERE user_id = ? ORDER BY created_at"),
      practiceHintUses: all("SELECT * FROM practice_hint_uses WHERE user_id = ? ORDER BY rowid"),
      // Brief 05: server-built practice, review, challenge and assessment runs and their results.
      nodeSessions: all("SELECT * FROM node_sessions WHERE user_id = ? ORDER BY started_at"),
      nodeAttempts: all("SELECT * FROM node_attempts WHERE user_id = ? ORDER BY created_at"),
      assessmentResults: all("SELECT * FROM assessment_results WHERE user_id = ? ORDER BY completed_at"),
      // Brief 04. Engagement and understanding are exported separately, as they are stored.
      xpLedger: all("SELECT * FROM xp_ledger WHERE user_id = ? ORDER BY rowid"),
      dailyActivity: all("SELECT * FROM daily_activity WHERE user_id = ? ORDER BY occurred_at"),
      achievements: all("SELECT * FROM achievements_awarded WHERE user_id = ? ORDER BY awarded_at"),
      masteryEvidence: all("SELECT * FROM mastery_evidence WHERE user_id = ? ORDER BY occurred_at, rowid"),
      conceptMastery: all("SELECT * FROM concept_mastery WHERE user_id = ? ORDER BY concept_id"),
      reviewSessions: all("SELECT * FROM review_sessions WHERE user_id = ? ORDER BY started_at"),
      reviewAttempts: all("SELECT * FROM review_attempts WHERE user_id = ? ORDER BY created_at"),
      questionExposure: all("SELECT * FROM question_exposure WHERE user_id = ? ORDER BY occurred_at"),
      // Brief 10: placement checks, practice examinations (questions, raw responses, hints, results) and revision sessions.
      prepAttempts: all("SELECT * FROM prep_attempts WHERE user_id = ? ORDER BY started_at"),
      prepResponses: all("SELECT * FROM prep_responses WHERE user_id = ? ORDER BY created_at"),
      prepHintUses: all("SELECT * FROM prep_hint_uses WHERE user_id = ? ORDER BY created_at"),
      placementStarts: all("SELECT * FROM placement_starts WHERE user_id = ? ORDER BY accepted_at"),
      revisionSessions: all("SELECT * FROM revision_sessions WHERE user_id = ? ORDER BY started_at"),
      revisionAttempts: all("SELECT * FROM revision_attempts WHERE user_id = ? ORDER BY created_at"),
      // Flexible learning: targeted topic practice (formative; never evidence).
      topicPracticeSessions: all("SELECT * FROM topic_practice_sessions WHERE user_id = ? ORDER BY started_at"),
      topicPracticeAttempts: all("SELECT * FROM topic_practice_attempts WHERE user_id = ? ORDER BY created_at"),
      topicPracticeHintUses: all("SELECT * FROM topic_practice_hint_uses WHERE user_id = ? ORDER BY created_at"),
    };
  });

  // Deleting an account names the learner the confirmation was shown for. The session cookie is per browser, so a request confirmed in one
  // tab can reach the server after another tab signed someone else in; it must then delete nobody (review of the PWA PR), not whoever the
  // cookie now belongs to.
  route("DELETE", "/api/me", true, async (ctx) => {
    const body = parse(z.object({ userId: Uuid }).strict(), await ctx.body());
    if (body.userId !== ctx.user!.id) {
      throw new ApiError(409, "account_changed", "A different account is now signed in on this device, so nothing was deleted. Check who is signed in, then try again.");
    }
    // Logged first and durably (erasures.ts): if the log cannot be written, nothing is deleted and the learner sees an error.
    opts.erasures?.record(ctx.user!.id);
    auth.deleteUser(db, ctx.user!.id);
    ctx.cookies.push(clearCookie());
    return { ok: true };
  });

  // ---- progress & lessons -------------------------------------------------
  route("GET", "/api/progress", true, (ctx) => progress.overview(ctx.user!.id));

  // `?explore=1` / `{ explore: true }` (flexible learning): open an authored lesson ahead of the guided path. It never opens unwritten content
  // or a server-built node, and the server decides what that does to unlocking (see path-state.ts); the flag only states the learner's intent.
  route("GET", "/api/lessons/:nodeId", true, (ctx) => progress.lessonFor(ctx.user!.id, nodeParam(ctx.params[0]!), { explore: ctx.url.searchParams.get("explore") === "1" }));

  route("POST", "/api/lessons/:nodeId/start", true, async (ctx) => {
    const b = parse(z.object({ explore: z.boolean().optional() }).strict(), await ctx.body());
    return progress.start(ctx.user!.id, nodeParam(ctx.params[0]!), { explore: b.explore === true });
  });

  const lessonRun = z.object({ run: z.number().int().positive(), contentVersion: z.number().int().positive() }).strict();
  route("PUT", "/api/lessons/:nodeId/phase", true, async (ctx) => {
    const b = parse(lessonRun.extend({ phase: z.enum(PHASES) }), await ctx.body());
    return progress.setPhase(ctx.user!.id, nodeParam(ctx.params[0]!), b.phase, b);
  });

  route("POST", "/api/lessons/:nodeId/hint", true, async (ctx) => {
    const b = parse(lessonRun.extend({ itemId: z.string().min(1).max(100), level: z.number().int().min(1).max(10) }), await ctx.body());
    return progress.hint(ctx.user!.id, nodeParam(ctx.params[0]!), b.itemId, b.level, b);
  });

  route("POST", "/api/lessons/:nodeId/attempts", true, async (ctx) => {
    const b = parse(AttemptBody.merge(lessonRun), await ctx.body());
    return progress.attempt(ctx.user!.id, nodeParam(ctx.params[0]!), b.attemptId, b.itemId, b.response, b);
  });

  route("POST", "/api/lessons/:nodeId/complete", true, async (ctx) => {
    const b = parse(lessonRun, await ctx.body());
    return progress.complete(ctx.user!.id, nodeParam(ctx.params[0]!), b);
  });

  // ---- practice, review, challenge and assessment runs (Brief 05) ----------------------------------------------------
  route("POST", "/api/nodes/:nodeId/start", true, (ctx) => nodes.start(ctx.user!.id, nodeParam(ctx.params[0]!)));
  route("GET", "/api/nodes/:nodeId/session", true, (ctx) => nodes.view(ctx.user!.id, nodeParam(ctx.params[0]!)));
  route("POST", "/api/nodes/:nodeId/hint", true, async (ctx) => {
    const b = parse(z.object({ itemId: z.string().min(1).max(100), level: z.number().int().min(1).max(10) }).strict(), await ctx.body());
    return nodes.hint(ctx.user!.id, nodeParam(ctx.params[0]!), b.itemId, b.level);
  });
  route("POST", "/api/nodes/:nodeId/attempts", true, async (ctx) => {
    const b = parse(AttemptBody, await ctx.body());
    return nodes.attempt(ctx.user!.id, nodeParam(ctx.params[0]!), b.attemptId, b.itemId, b.response);
  });
  route("POST", "/api/nodes/:nodeId/complete", true, (ctx) => nodes.complete(ctx.user!.id, nodeParam(ctx.params[0]!)));
  route("GET", "/api/results", true, (ctx) => ({ results: nodes.results(ctx.user!.id) }));

  // ---- practice lab (Brief 03) -------------------------------------------
  route("GET", "/api/practice", true, () => practice.catalogue());
  route("GET", "/api/practice/sets/:setId", true, (ctx) => practice.set(ctx.params[0]!));
  route("POST", "/api/practice/generate", true, async (ctx) => {
    const b = parse(z.object({ templateId: z.string().regex(/^t\.g[1-5]\.[a-z0-9-]+$/), seed: z.number().int().min(0).max(2 ** 31 - 1).optional() }).strict(), await ctx.body());
    return practice.generate(b.templateId, b.seed);
  });
  route("POST", "/api/practice/hint", true, async (ctx) => {
    const b = parse(z.object({ itemId: z.string().min(1).max(100), level: z.number().int().min(1).max(10) }).strict(), await ctx.body());
    return practice.hint(ctx.user!.id, b.itemId, b.level);
  });
  route("POST", "/api/practice/attempts", true, async (ctx) => {
    const b = parse(AttemptBody, await ctx.body());
    return practice.attempt(ctx.user!.id, b.attemptId, b.itemId, b.response);
  });

  // ---- engagement, mastery and review (Brief 04) --------------------------------------------------------------------
  route("GET", "/api/engagement", true, (ctx) => engagement.snapshot(ctx.user!.id));
  route("GET", "/api/xp", true, (ctx) => ({ total: engagement.xp.total(ctx.user!.id), recent: engagement.xp.recent(ctx.user!.id, 20) }));
  route("GET", "/api/achievements", true, (ctx) => {
    const t = engagement.time(ctx.user!.id);
    return { disclaimer: engagement.achievements.disclaimer, achievements: engagement.achievements.list(ctx.user!.id, engagement.mastery.all(ctx.user!.id, t.date)) };
  });
  route("GET", "/api/review", true, (ctx) => engagement.reviewOverview(ctx.user!.id));
  route("GET", "/api/mastery/:conceptId", true, (ctx) => {
    const d = engagement.conceptDetail(ctx.user!.id, ctx.params[0]!);
    if (!d) throw new ApiError(404, "not_found", "Unknown topic.");
    return d;
  });
  route("POST", "/api/review/sessions", true, (ctx) => engagement.review.start(ctx.user!.id));
  route("GET", "/api/review/sessions/:id", true, (ctx) => engagement.review.view(ctx.user!.id, ctx.params[0]!));
  route("POST", "/api/review/sessions/:id/attempts", true, async (ctx) => {
    const b = parse(AttemptBody, await ctx.body());
    return engagement.review.attempt(ctx.user!.id, ctx.params[0]!, b.attemptId, b.itemId, b.response);
  });
  route("POST", "/api/review/sessions/:id/complete", true, (ctx) => engagement.review.complete(ctx.user!.id, ctx.params[0]!));

  // ---- placement and practice examinations (Brief 10) ----------------------------------------------------------------
  const ExamStart = z.object({ mode: z.enum(["practice", "mock"]), timed: z.boolean().optional(), extraTimePercent: z.number().int().min(0).max(100).optional(), seed: z.number().int().min(0).max(2 ** 31 - 1).optional() }).strict();
  route("GET", "/api/prep", true, (ctx) => prep.overview(ctx.user!.id));
  route("POST", "/api/exams/:grade/start", true, async (ctx) => {
    planIpLimiter.check(`planip:${ctx.client}`);
    const b = parse(ExamStart, await ctx.body());
    // The learner's saved accommodation applies unless this request chooses another.
    const extra = b.extraTimePercent ?? profileOf(ctx.user!.id).settings.examExtraTime;
    return prep.startExam(ctx.user!.id, Number(ctx.params[0]), { mode: b.mode, timed: b.timed, extraTimePercent: extra, seed: b.seed });
  });
  route("POST", "/api/placement/start", true, async (ctx) => {
    planIpLimiter.check(`planip:${ctx.client}`);
    const b = parse(z.object({ seed: z.number().int().min(0).max(2 ** 31 - 1).optional() }).strict(), await ctx.body());
    return prep.startPlacement(ctx.user!.id, b.seed);
  });
  route("GET", "/api/prep/attempts/:id", true, (ctx) => prep.view(ctx.user!.id, ctx.params[0]!));
  route("POST", "/api/prep/attempts/:id/timer", true, (ctx) => prep.startTimer(ctx.user!.id, ctx.params[0]!));
  route("GET", "/api/prep/attempts/:id/result", true, (ctx) => prep.result(ctx.user!.id, ctx.params[0]!));
  route("POST", "/api/prep/attempts/:id/hint", true, async (ctx) => {
    const b = parse(z.object({ itemId: z.string().min(1).max(100), level: z.number().int().min(1).max(10) }).strict(), await ctx.body());
    return prep.hint(ctx.user!.id, ctx.params[0]!, b.itemId, b.level);
  });
  route("POST", "/api/prep/attempts/:id/answers", true, async (ctx) => {
    const b = parse(AttemptBody, await ctx.body());
    return prep.answer(ctx.user!.id, ctx.params[0]!, b.attemptId, b.itemId, b.response);
  });
  route("POST", "/api/prep/attempts/:id/complete", true, async (ctx) => {
    const b = parse(z.object({ allowUnanswered: z.boolean().optional() }).strict(), await ctx.body());
    return prep.complete(ctx.user!.id, ctx.params[0]!, b);
  });
  route("POST", "/api/prep/attempts/:id/abandon", true, (ctx) => prep.abandon(ctx.user!.id, ctx.params[0]!));
  route("POST", "/api/prep/attempts/:id/accept", true, async (ctx) => {
    const b = parse(z.object({ startGrade: z.number().int().min(1).max(5) }).strict(), await ctx.body());
    return prep.accept(ctx.user!.id, ctx.params[0]!, b.startGrade);
  });
  route("GET", "/api/prep/results", true, (ctx) => ({ results: prep.history(ctx.user!.id), grades: [1, 2, 3, 4, 5].map((g) => ({ grade: g, readiness: prep.readinessFor(ctx.user!.id, g), progress: prep.progressFor(ctx.user!.id, g) })) }));

  // ---- personalised revision (Brief 10) --------------------------------------------------------------------------------------
  const RevisionStart = z.object({ mode: z.enum(["quick", "weak", "explore", "mixed"]), minutes: z.number().int().min(1).max(60).optional(), conceptId: z.string().min(1).max(100).optional(), grade: z.number().int().min(1).max(5).optional(), unitId: z.string().min(1).max(100).optional(), familyId: z.string().min(1).max(100).optional() }).strict();
  route("GET", "/api/revision", true, (ctx) => revision.overview(ctx.user!.id));
  route("GET", "/api/revision/explore", true, (ctx) => revision.explore(ctx.user!.id));
  route("POST", "/api/revision/sessions", true, async (ctx) => {
    const { mode, ...params } = parse(RevisionStart, await ctx.body());
    return revision.start(ctx.user!.id, mode, params);
  });
  route("GET", "/api/revision/sessions/:id", true, (ctx) => revision.view(ctx.user!.id, ctx.params[0]!));
  route("POST", "/api/revision/sessions/:id/attempts", true, async (ctx) => {
    const b = parse(AttemptBody, await ctx.body());
    return revision.attempt(ctx.user!.id, ctx.params[0]!, b.attemptId, b.itemId, b.response);
  });
  route("POST", "/api/revision/sessions/:id/complete", true, (ctx) => revision.complete(ctx.user!.id, ctx.params[0]!));
  route("POST", "/api/revision/sessions/:id/abandon", true, (ctx) => revision.abandon(ctx.user!.id, ctx.params[0]!));

  // ---- targeted topic practice (flexible learning) -----------------------------------------------------------------------------
  // Any grade, area, unit or topic, with no lesson required first. Formative: never completion, XP, mastery or readiness evidence.
  const TopicStart = z.object({ grade: z.number().int().min(1).max(5), kind: z.enum(["grade", "area", "unit", "topic"]), id: z.string().min(1).max(100), count: z.union([z.literal(5), z.literal(10), z.literal(20)]) }).strict();
  const topicIpLimiter = new RateLimiter(180, 10 * 60_000);
  route("GET", "/api/topic-practice", true, (ctx) => topics.overview(ctx.user!.id));
  route("POST", "/api/topic-practice/sessions", true, async (ctx) => {
    const b = parse(TopicStart, await ctx.body());
    topicIpLimiter.check(`topicip:${ctx.client}`);
    return topics.start(ctx.user!.id, b);
  });
  route("GET", "/api/topic-practice/sessions/:id", true, (ctx) => topics.view(ctx.user!.id, ctx.params[0]!));
  route("POST", "/api/topic-practice/sessions/:id/hint", true, async (ctx) => {
    const b = parse(z.object({ itemId: z.string().min(1).max(100), level: z.number().int().min(1).max(10) }).strict(), await ctx.body());
    return topics.hint(ctx.user!.id, ctx.params[0]!, b.itemId, b.level);
  });
  route("POST", "/api/topic-practice/sessions/:id/attempts", true, async (ctx) => {
    const b = parse(AttemptBody, await ctx.body());
    return topics.attempt(ctx.user!.id, ctx.params[0]!, b.attemptId, b.itemId, b.response);
  });
  route("POST", "/api/topic-practice/sessions/:id/complete", true, (ctx) => topics.complete(ctx.user!.id, ctx.params[0]!));
  route("POST", "/api/topic-practice/sessions/:id/abandon", true, (ctx) => topics.abandon(ctx.user!.id, ctx.params[0]!));

  if (opts.testClock) {
    route("POST", "/api/test/clock", false, async (ctx) => {
      const b = parse(z.object({ set: z.string().datetime().optional(), advanceDays: z.number().min(0).max(400).optional(), advanceMinutes: z.number().min(0).max(100000).optional() }).strict(), await ctx.body());
      const mc = clock as ManualClock;
      if (b.set) mc.set(b.set);
      if (b.advanceDays) mc.advanceDays(b.advanceDays);
      if (b.advanceMinutes) mc.advanceMs(b.advanceMinutes * 60_000);
      return { now: clock.now().toISOString() };
    });
  }

  // ---- dispatcher ---------------------------------------------------------
  const sameOrigin = (req: Request, url: URL) => {
    const origin = req.headers.get("origin");
    if (!origin) return true;
    return origin === url.origin || (opts.allowedOrigins ?? []).includes(origin);
  };

  async function fetch(req: Request, conn: Connection = {}): Promise<Response> {
    const url = new URL(req.url);
    const headers = new Headers({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
    const cookies: string[] = [];
    try {
      const match = routes.map((r) => ({ r, m: r.pattern.exec(url.pathname) })).find((x) => x.m);
      if (!match || !url.pathname.startsWith("/api/")) throw new ApiError(404, "not_found", "Not found.");
      const allowed = routes.filter((r) => r.pattern.test(url.pathname)).some((r) => r.method === req.method);
      const route = routes.find((r) => r.method === req.method && r.pattern.test(url.pathname));
      if (!route || !allowed) throw new ApiError(405, "method_not_allowed", "Method not allowed.");
      const unsafe = req.method !== "GET" && req.method !== "HEAD";
      if (unsafe) {
        if (!sameOrigin(req, url)) throw new ApiError(403, "bad_origin", "Cross-site requests are not allowed.");
        const ct = req.headers.get("content-type") ?? "";
        if (req.headers.get("content-length") !== "0" && req.body && !ct.includes("application/json")) {
          throw new ApiError(415, "unsupported_media_type", "Send JSON.");
        }
      }
      const token = parseCookies(req.headers.get("cookie"))[COOKIE];
      const session = auth.resolveSession(db, token);
      const user = session?.user;
      if (route.needsAuth && !user) throw new ApiError(401, "unauthenticated", "Please sign in to continue.");
      const requireLiveSession = () => {
        if (user && auth.userForToken(db, token)?.id !== user.id) throw sessionEnded();
      };
      const ctx: Ctx = {
        req,
        url,
        params: route.pattern.exec(url.pathname)!.slice(1).map(decodeURIComponent),
        user,
        token,
        cookies,
        requireLiveSession,
        client: clientKey(req.headers, conn.remoteAddress, opts.trustedProxyHops ?? 0),
        body: async () => {
          const text = await req.text();
          requireLiveSession();
          if (text.length > 65536) throw new ApiError(413, "too_large", "Request too large.");
          if (!text) return {};
          try {
            return JSON.parse(text);
          } catch {
            throw new ApiError(400, "bad_json", "Invalid JSON.");
          }
        },
      };
      const bootstrap = req.method === "GET" && url.pathname === "/api/me" && req.headers.get("x-learner-session") === "bootstrap";
      const recoveryEmail = req.method === "GET" && url.pathname === "/api/me" ? req.headers.get("x-learner-recovery-email") : null;
      const recovered = recoveryEmail !== null && user?.email === recoveryEmail;
      if (route.needsAuth && !bootstrap && !recovered) matchIntendedSession(ctx);
      if (user && route.needsAuth) {
        db.prepare("UPDATE users SET last_seen_at = ? WHERE id = ?").run(new Date().toISOString(), user.id);
      }
      const data = await route.handler(ctx);
      // Renewal is written only once the request has succeeded, and never sets a cookie: the cookie already lasts to the session's absolute
      // limit (see auth.ts). A handler that ended the session (sign-out, account deletion) leaves nothing to renew: the conditional write
      // finds no live row.
      if (session && route.needsAuth) auth.commitRenewal(db, session);
      for (const c of cookies) headers.append("set-cookie", c);
      return new Response(JSON.stringify(data), { status: 200, headers });
    } catch (e) {
      if (e instanceof ApiError) {
        return new Response(JSON.stringify({ error: { code: e.code, message: e.message, ...e.extra } }), { status: e.status, headers });
      }
      console.error(e);
      return new Response(JSON.stringify({ error: { code: "internal", message: "Something went wrong on our side. Please try again." } }), { status: 500, headers });
    }
  }

  return { fetch, progress, practice, engagement, nodes, prep, revision, topics, clock, db };
}
export type App = ReturnType<typeof createApp>;
