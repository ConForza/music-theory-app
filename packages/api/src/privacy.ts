/**
 * The privacy notice (student release): a plain page at /privacy, readable WITHOUT signing in (parents read it before handing over a class
 * code), with a short part for students and a fuller part for parents and carers.
 *
 * The text below describes what this code actually does. The owner fills in who runs the service and how to contact them, reads the
 * page, and approves THAT TEXT: MTP_PRIVACY_NOTICE_APPROVED=YYYY-MM-DD/<revision>, where the revision (shown at the foot of the page) is a
 * fingerprint of the exact wording as filled in from the settings. Any change to the wording, the operator, contact, hosting, backup period
 * or guest period gives a new revision, so the old approval no longer applies: the page shows DRAFT again and the student release refuses
 * to start (config.ts#studentReleaseProblem) until the new text is approved. The date must be a real date, not in the future.
 *
 * It is a starting point written from the code, not legal advice: the lawful basis, children's-code assessment, processor and transfer
 * terms and retention choices are the owner's (docs/PRIVACY_PLAN.md, docs/release/STUDENT_RELEASE.md).
 */
import { createHash } from "node:crypto";
import { backupSettingsFromEnv } from "./backups.ts";
import { retentionPolicyFromEnv } from "./retention.ts";

export const PRIVACY_PATH = "/privacy";
export const PRIVACY_STYLE_PATH = "/privacy.css";

export interface PrivacySettings {
  /** Who runs the service (the data controller), e.g. "Jane Smith Piano Studio". */
  operator: string | null;
  /** How to reach them about data: an email address. */
  contact: string | null;
  /** Where the data is hosted, as shown to readers. */
  hosting: string;
  /** Owner-supplied wording about the lawful basis and hosting arrangements. */
  lawfulBasis: string | null;
  hostingDetails: string | null;
  /** Days an automatic backup is kept (null: automatic backups are off). */
  backupDays: number | null;
  /** Days after which an inactive guest's data is deleted, when the owner has approved deletion; null otherwise. */
  guestDays: number | null;
  /** The date (YYYY-MM-DD) the owner approved THIS revision of the text; null shows the draft banner. */
  approvedOn: string | null;
  /** Why an approval that was given does not apply (bad date, future date, another revision); null when approved or none given. */
  approvalProblem: string | null;
}
type Content = Omit<PrivacySettings, "approvedOn" | "approvalProblem">;

/** A real calendar date in YYYY-MM-DD form (not 2026-02-30), or null. */
function realDate(v: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : d;
}

/** The fingerprint of the notice's wording as filled in from these settings (everything but the approval itself). */
export function noticeRevision(s: Content): string {
  return createHash("sha256").update(noticeBody(s)).digest("hex").slice(0, 8);
}

export function privacySettingsFromEnv(env: Record<string, string | undefined>, now = new Date()): PrivacySettings {
  const clean = (v: string | undefined) => (v && v.trim() ? v.trim().slice(0, 200) : null);
  let backupDays: number | null;
  try {
    backupDays = backupSettingsFromEnv(env)?.keep ?? null;
  } catch {
    backupDays = null; // a malformed backup setting stops start-up elsewhere
  }
  const retention = retentionPolicyFromEnv(env);
  const content: Content = {
    operator: clean(env.MTP_PRIVACY_OPERATOR),
    contact: clean(env.MTP_PRIVACY_CONTACT),
    hosting: clean(env.MTP_PRIVACY_HOSTING) ?? "",
    lawfulBasis: env.MTP_PRIVACY_LAWFUL_BASIS?.trim() || null,
    hostingDetails: env.MTP_PRIVACY_HOSTING_DETAILS?.trim() || null,
    backupDays,
    guestDays: retention.deleteGuests ? retention.guestInactiveDays : null,
  };
  const revision = noticeRevision(content);
  const approved = clean(env.MTP_PRIVACY_NOTICE_APPROVED);
  let approvedOn: string | null = null;
  let approvalProblem: string | null = null;
  if (approved) {
    const m = /^(\S+)\/([0-9a-f]{8})$/.exec(approved);
    const date = m ? realDate(m[1]!) : null;
    if (!m) approvalProblem = `"${approved}" is not in the form YYYY-MM-DD/${revision}`;
    else if (!date) approvalProblem = `"${m[1]}" is not a real date`;
    else if (date.getTime() > now.getTime()) approvalProblem = `${m[1]} is in the future`;
    else if (m[2] !== revision) approvalProblem = `it approves revision ${m[2]}, but the notice is now revision ${revision} (its text or settings changed): read it again and approve the new revision`;
    else approvedOn = m[1]!;
  }
  return { ...content, approvedOn, approvalProblem };
}

/** What is missing before the notice can be shown to students (empty when ready). */
export function privacyProblems(s: PrivacySettings): string[] {
  const out: string[] = [];
  if (!s.operator) out.push("MTP_PRIVACY_OPERATOR (who runs the service, as parents should see it)");
  if (!s.contact || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.contact)) out.push("MTP_PRIVACY_CONTACT (an email address parents can write to about their child's data)");
  if (!s.hosting) out.push("MTP_PRIVACY_HOSTING (the verified hosting provider and storage region)");
  if (!s.lawfulBasis) out.push("MTP_PRIVACY_LAWFUL_BASIS (the owner's approved basis for processing)");
  if (!s.hostingDetails) out.push("MTP_PRIVACY_HOSTING_DETAILS (the owner's verified processor, recipient and transfer information)");
  if (!s.approvedOn) {
    const rev = noticeRevision(s);
    out.push(`MTP_PRIVACY_NOTICE_APPROVED=<the date you approved it>/${rev}, after reading ${PRIVACY_PATH} (revision ${rev})${s.approvalProblem ? `; the current value does not apply: ${s.approvalProblem}` : ""}`);
  }
  return out;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** The notice's wording, filled in from the settings: everything the owner approves (no banner, no approval date, no revision). */
function noticeBody(s: Content): string {
  const who = s.operator ? esc(s.operator) : "[the person or studio running this service]";
  const mail = s.contact ? `<a href="mailto:${esc(s.contact)}">${esc(s.contact)}</a>` : "[contact email]";
  const backups =
    s.backupDays !== null
      ? `We keep automatic backup copies of the database so a mistake can be put right. The app removes its managed snapshots older than ${s.backupDays} days when scheduled cleanup runs. Deleted data may still be in a snapshot until cleanup. Before using a restored copy, the operator reapplies recorded account deletions made after the snapshot.`
      : "Automatic backups are disabled.";
  const guests =
    s.guestDays !== null
      ? `The server stores guest progress. A guest sign-in lasts 60 days and stops working earlier if the learner signs out. Automatic cleanup can delete a guest profile and its progress once it is more than ${s.guestDays} days old, has been inactive for more than ${s.guestDays} days, and has no unexpired sign-in. These conditions make the profile eligible for the next cleanup run.`
      : "The server stores guest progress. A guest sign-in lasts 60 days and stops working earlier if the learner signs out. Automatic guest deletion is disabled. A learner with access can delete the guest profile in Settings. Contact the operator for help with a guest profile you can no longer access.";
  return `<p class="lead">Music Theory Path is run by ${who}.</p>

<section aria-labelledby="students">
<h2 id="students">For students</h2>
<ul>
<li>We store your chosen name, answers and progress on the server. If you create an account, we also store your email and a protected record used to check your password.</li>
<li>Your progress is private to your sign-in in the app. There are no leaderboards, public profiles or chats.</li>
<li>There are no adverts, and we don't sell your information. Our hosting provider helps us run the app.</li>
<li>Use a nickname if you like: it doesn't have to be your real name.</li>
<li>While signed in, you can download your profile and learning records or delete your profile in <strong>Settings</strong> → <strong>Your data</strong>.</li>
<li>If something worries you, talk to your parent, carer or teacher.</li>
</ul>
</section>

<section aria-labelledby="parents">
<h2 id="parents">For parents and carers</h2>

<h3>Who is responsible</h3>
<p>${who} is responsible for this information (the "data controller"). Contact: ${mail}.</p>

<h3>What we collect</h3>
<ul>
<li><strong>Profile</strong>: a display name, including for guests. Registered profiles include an email address and a password hash. The original password is never stored.</li>
<li><strong>Learning records</strong>: answers to questions, lesson progress, practice and examination results, hints used, points (XP), streaks, badges and review schedules.</li>
<li><strong>Settings</strong>: daily goal, time zone (for daily streaks) and the optional extra-time setting for practice examinations.</li>
<li><strong>Sign-in cookies</strong>: small files that keep the device signed in. They are needed for the app to work; we use no advertising or tracking cookies and no analytics.</li>
</ul>
<p>We do not ask for a child's age, date of birth, school, address, photo or real name, and nobody else using the app can see any of this.</p>

<h3>Why we use it</h3>
<p>Only to provide the course: to save progress, mark answers, choose review questions and show the learner their own results. We never use it for advertising, profiling for marketing, or selling, and we do not send marketing email.</p>

<p>Lawful basis for processing: ${esc(s.lawfulBasis ?? "[the operator must confirm the applicable basis]")}.</p>

<h3>Where it is kept, and who else handles it</h3>
<p>The app and its database are hosted by ${esc(s.hosting || "[verified provider and storage region]")}. The host's systems see the device's internet address to deliver pages.</p>
<p>${esc(s.hostingDetails ?? "[owner's processor, recipient and transfer information, including any independently stored backups]")}</p>

<h3>How long we keep it</h3>
<ul>
<li>An account and its learning records are kept until the learner deletes the account (Settings → Your data), or you ask us to delete it.</li>
<li>${guests}</li>
<li>${backups}</li>
</ul>

<h3>Your rights</h3>
<p>Write to ${mail} to ask about accessing, correcting, restricting, transferring or deleting your child's information, objecting to its use, or withdrawing consent if it is the applicable basis. The operator checks identity and authority and explains which rights apply. Learners can download their profile and learning records or delete their profile in <strong>Settings</strong> → <strong>Your data</strong>. Deleting removes it from the live database and ends its sign-ins. The backup section explains how copies are handled.</p>
<p>If you are unhappy with how we have handled information, please tell us first. You can also complain to the Information Commissioner's Office (ICO): <a href="https://ico.org.uk/make-a-complaint/">ico.org.uk/make-a-complaint</a> or 0303 123 1113.</p>

<h3>About the course</h3>
<p>Music Theory Path teaches towards the ABRSM Grades 1–5 music theory syllabus. It is not affiliated with or endorsed by ABRSM, and its practice examinations are not official examinations.</p>
</section>`;
}

export function privacyPage(s: PrivacySettings): string {
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<meta name="robots" content="noindex">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<title>Privacy notice · Music Theory Path</title>
<link rel="stylesheet" href="${PRIVACY_STYLE_PATH}">
</head>
<body>
<main>
${s.approvedOn ? "" : `<p class="draft" role="note"><strong>Draft.</strong> This notice has not been approved by the person running this service yet.</p>`}
<h1>Privacy notice</h1>
${noticeBody(s)}
<p class="rev">${s.approvedOn ? `Approved on ${longDate(s.approvedOn)}. ` : ""}Notice revision ${noticeRevision(s)}.</p>
<p class="back"><a href="/">Back to the app</a></p>
</main>
</body>
</html>`;
}

export const PRIVACY_STYLE = `:root{--bg:#f4f6fb;--surface:#fff;--ink:#1c1d2b;--muted:#5b5e76;--line:#d9dbe7;--brand:#0b7f74;--warn-bg:#fff4d6;--warn-ink:#5c4300;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--bg:#11121b;--surface:#1c1e2b;--ink:#eef0fa;--muted:#a9adc6;--line:#2b2e45;--brand:#3fd6c6;--warn-bg:#3a3010;--warn-ink:#ffe7a3}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:1.0625rem/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:42rem;margin:0 auto;padding:max(1.5rem,env(safe-area-inset-top)) max(1rem,env(safe-area-inset-right)) max(2rem,env(safe-area-inset-bottom)) max(1rem,env(safe-area-inset-left))}
h1{font-size:1.8rem;margin:.5rem 0}.lead{color:var(--muted)}
section{background:var(--surface);border:2px solid var(--line);border-radius:20px;padding:.25rem 1.25rem 1rem;margin:1.25rem 0}
h2{font-size:1.35rem}h3{font-size:1.05rem;margin:1.25rem 0 .25rem}ul{padding-left:1.25rem}li{margin:.35rem 0}
a{color:var(--brand)}.draft{background:var(--warn-bg);color:var(--warn-ink);border-radius:12px;padding:.75rem 1rem}.back{margin-top:1.5rem}.rev{color:var(--muted);font-size:.85rem}`;

export function privacyResponse(path: string, method: string, s: PrivacySettings): Response | null {
  if (method !== "GET" && method !== "HEAD") return null;
  if (path === PRIVACY_PATH) return new Response(privacyPage(s), { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
  if (path === PRIVACY_STYLE_PATH) return new Response(PRIVACY_STYLE, { status: 200, headers: { "content-type": "text/css; charset=utf-8", "cache-control": "no-cache" } });
  return null;
}
