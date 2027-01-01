# Security, privacy, recovery and interrupted work

All entries are confirmed on `4c1f8a03b02b3f91435dd9c712786800bfcb6ec7`. Unless specified, paths below start at `packages/`. Each finding applies across grades. Synthetic local fixtures only. The browser harnesses start the actual HTTP server, student class-code gate and production web assets on loopback. They use memory databases and local HTTP cookies, not a Railway startup or a test of HTTPS termination. No live account, token or real pupil data is required.

Run from repository root after building. Repeat browser scripts with argument `webkit` for the second engine. Set CHROMIUM_PATH for a non-default executable. Set CAPTURE to a scratch folder to take new screenshots.

```sh
node --import tsx docs/audit/2026-12-31/data/two-tabs.mjs
node --import tsx docs/audit/2026-12-31/data/student.mjs
node --import tsx docs/audit/2026-12-31/data/progress.mjs
node --import tsx docs/audit/2026-12-31/data/recovery.mjs
```

## Findings

<a id="d01"></a>

### D01 · P1 · Shared browser operates on the wrong pupil

[Two-tab reproduction](two-tabs.mjs). Create two synthetic registered pupils. Open Settings as Ada in tab A. Within a minute sign out and sign in as Bob in tab B, then return to A. A still shows Ada. Downloading data returned Bob's export. Saving Ada2 in A changed **Bob** to Ada2. Reloading B and querying the local database confirmed Ada stayed Ada. Chromium 158 and WebKit 26.6 agreed. Separate sessions did not expose one another's data in the independent ownership probes. This requires a shared browser and a second sign-in.

The cookie is shared. `web/src/state/app.tsx:175–199,253–273` throttles revalidation and maintains local state. `web/src/pages/Settings.tsx:64–114,219–237` keys the form locally. `api/src/app.ts:324–350,383–400` applies export/profile to the current cookie, while deletion already checks the intended pupil. Expect dismissal or reauthentication before another identity can read or write. Bind sensitive requests and queued learner writes to the intended account/session on the server and invalidate stale tabs. A broadcast alone cannot close the race. Test both tab orders, focus inside 60 seconds, suspended PWA, guest upgrade and offline replay. Assert no payload leaves the server and no profile, progress or account is changed for a mismatched identity.

<a id="d02"></a>

### D02 · P2 · Saved practice-exam feedback disappears on retry

[API](progress.mjs) and [browser](student.mjs). Grade 1 practice examination, paper seed 111, question seed 2083834090. Two semibreves equal eight crotchet units. Choose four, allow the server to save, then drop the response. The retry kept one row and the correct negative verdict but showed only [“Not quite”](chromium-practice-retry.png). The original explained the factor-of-two mistake. Three unique commands plus three retries produced three rows. The worked solution also disappears from the third retry.

`api/src/prep.ts:518–528,555–573` passes null instead of grading details on replay. Persist or reconstruct the original feedback for the exact version. Verify equivalent reasons, parts, marks and third-miss solution after each lost response, without duplicating evidence or revealing a blind mock answer.

<a id="d03"></a>

### D03 · P2 · Late answer contaminates a fresh lesson run

[API reproduction](progress.mjs). Open G1-U1-L01 on two devices as one learner. Hold back an answer of 1 to the first question (correct value 2, fixed item, null seed). Finish run 1 with all eight correct on the other device and reopen it. Deliver the delayed, previously unsent answer with its own ID. HTTP 200, run 2 now shows one failed attempt before the new pupil action. Eight correct new submissions yield 7/8 first time. Restarting the file database preserved 17 rows including the stale one.

`api/src/app.ts:420–424`, `api/src/progress.ts:183–225,255–301,340`. The request names the item and command, while the server selects the current run. Require the original run and content version on write, including phase and hint changes. Reject mismatches, retain same-command idempotency. Repeat across replay and content update, verify eight of eight and unchanged prior history. The control duplicated one command, got one replay, rejected different content under the same ID with 409, awarded 10 XP once and showed no attempts in a separate learner's export.

<a id="d04"></a>

### D04 · P1 · A guest can lose the only route back to progress in one tap

[Student reproduction](student.mjs). Make guest progress, visit Settings and choose Sign out. There was no warning or upgrade step at this action. Both engines returned 401 for the old session, the next guest had a different ID and zero previous responses, and the old database row retained a response but zero sessions. This is irreversible loss of normal guest **access**, not observed deletion of registered work.

`web/src/pages/Settings.tsx:237`, `web/src/components/SignOutButton.tsx:39–54,74–84`, `web/src/pages/Profile.tsx:26–33`. The same exit action serves both account types. Offer save to an account, cancel or explicitly discard guest access. Do not trap a pupil on a shared machine. Test both sign-out routes, offline failure, cancellation and successful conversion. Re-sign-in must recover all recorded answers after conversion.

<a id="d05"></a>

### D05 · P3 · Concurrent registration produces an internal error

[Progress probe](progress.mjs), final block. Submit the same unused synthetic address twice concurrently. Received 200 and 500, one row. A later duplicate correctly returns 409. `api/src/app.ts:238–265,618–625`, `api/src/auth.ts:47–48`. Both requests can pass the preliminary lookup before the unique insert. Map only the known duplicate case to the normal controlled outcome. Test concurrent submissions, one stored account and a recoverable message for the second request. No observed takeover or duplicated account.

<a id="d06"></a>

### D06 · P2 · Restore instructions need an explicit damaged-target branch

[Recovery probe](recovery.mjs). A good verified snapshot restored into a healthy target. An existing unreadable synthetic SQLite file instead caused “Automatic prerestore backup failed” and stayed byte-identical. Restoring to a fresh isolated destination with current erasure coverage succeeded. `api/src/backups.ts:176–194` deliberately snapshots an existing target. [Release guide](../../../release/STUDENT_RELEASE.md) lines 101–106 mentions corruption and staging without explaining this precondition. Keep the safety check. Document preserving damaged files and sidecars offline, using an empty staging destination and verifying recovery before cutover. Rehearse healthy, unreadable, missing-ledger and repeated-start cases. Do not delete or overwrite the only copy to unblock recovery.

<a id="d07"></a>

### D07 · P1 · Pupil privacy statements can be approved while inconsistent with storage

[Recovery probe](recovery.mjs), final section. Set synthetic operator/contact, approve the rendered notice revision, check student-mode validation. The notice can pass without specifying a lawful basis. Profile says the guest profile lives only in the browser. D04 demonstrates server retention. Changing to a one-day guest limit invalidates the old approval as expected. Reapprove and run retention three days later with an unexpired session. Zero guests deleted, despite the notice describing deletion after the displayed inactivity period. This last case tests an allowed configuration, not the deployed setting.

`api/src/privacy.ts:59–65,106–109,139–153`, `api/src/config.ts:55–82`, `api/src/retention.ts:64–100`, `web/src/pages/Profile.tsx:29,51`. Revision approval verifies text identity, not completeness. Distinguish the browser credential from server records. Require owner-approved wording on basis, rights, hosting, transfers where relevant, session exceptions and actual deletion criteria. Keep protections against deleting reachable work. Re-render the notice with short, long and disabled retention and compare to cleanup with live and expired sessions. A changed basis must require renewed approval.

Use the [ICO privacy information checklist](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/what-privacy-information-should-we-provide/) and [children's risk guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/2-data-protection-impact-assessments/). The teacher should record the applicable basis, assess scope and risks, check the processor and region, and test comprehension with a parent. This is a product transparency finding, not a legal determination.

<a id="d08"></a>

### D08 · P1 · Cancelling early finish can block the mock

[Student reproduction](student.mjs). Grade 1 timed mock, paper 111. Answer 8 correctly on the first item, wait for Answer saved, choose Finish early before Continue. [Confirmation](chromium-finish.png) reports 46 unanswered, API says 45. Choose Keep going. The already-recorded item can be submitted again, receives [an already-answered error](chromium-stuck.png) and gives no Continue button. Reload and continue reaches question 2. Both browsers reproduced it.

`web/src/pages/PrepPlayer.tsx:148–173,227–260`, `api/src/prep.ts:518–546`. Saved state lives in the child and the parent still counts the original snapshot. Reconcile the acknowledged item before opening or leaving confirmation, and preserve or advance the cursor. Test immediate cancel after the first, middle and last responses, with a delayed acknowledgement. Exactly one save per item, accurate count, resume without reload or feedback disclosure.

<a id="d09"></a>

### D09 · P2 · Countdown starts before the labelled action

[Student reproduction](student.mjs), same timed mock. On the [instruction screen](chromium-timer.png) wait 4.2 seconds before pressing Start the timer. With no visible timer the server moved from 4,140 to 4,136 seconds in Chromium and 4,135 in WebKit. `web/src/pages/PrepPages.tsx:83–99,149` creates the attempt. `api/src/prep.ts:410–427` fixes the deadline there. `web/src/pages/PrepPlayer.tsx:69–77,199–201,221–227` starts only the display. Put instructions before the single explicit timed start or show the running timer immediately with accurate wording. Test a long reading pause, extra time, refresh, two tabs, deadline and network grace without resetting the clock.

## Control review and operational evidence

- The preview gate and learner authentication are separate. The local class code allowed onboarding. Student configuration checks gate, cookie, notice and snapshot prerequisites. Gate revocation is not account deletion. Parent-assisted registration with a known contact and a nickname is appropriate for a small pilot. The email is not ownership-verified. Do not treat the typed address, nickname or possession of a class code as a password-reset credential. Test sibling accounts and use an existing family contact. No student-facing administrative console was identified. Password reset is an operator CLI. Protect terminal output and rotate the temporary credential.
- `api/src/auth.ts:14–25,105–161` uses salted scrypt, random sessions, hashed token lookup and renewal rules. `api/src/app.ts:193–194,565–625` sets HttpOnly/SameSite cookies, conditionally Secure, checks supplied origins, content type, size and authentication and returns generic unexpected errors. A missing Origin is allowed. Review the real proxy and cookie policy in staging. The sign-in, registration and guest limits are process-local controls to verify under the intended shared school connection. No production traffic was generated.
- Reviewed parameterised SQLite access, user scoping, React text rendering and escaped privacy fields, response headers in `api/src/server.ts:85–151` and application error boundaries. The duplicate registration error produced a database stack in the local server log, not a record dump in the response. Avoid logging raw exception objects containing future sensitive inputs. This was a defensive source and normal-behaviour audit, not a penetration test or a certification of all paths.
- A different pupil's paper returned 404. Duplicate commands and refresh control cases survived reopening. The WAL snapshot verified two synthetic users and twelve migrations. After a post-snapshot deletion and grade change, an isolated restore with current deletion history returned exactly one pupil at the backed-up Grade 3, zero sessions, no usable passwords and valid foreign keys. Repeating the restore skipped it. Operator reset restored one credential. No production backup was read.
- Before inviting children, decide how much work can be lost. Daily on-volume snapshots help with bad releases. A weekly independent copy alone could lose almost a week after volume loss. For a one-day target, keep a daily encrypted independent copy, verify it, maintain a separately current erasure record through every deletion and rehearse a timed restore. Use existing secure storage. If coverage cannot be established, keep the recovered copy offline. Do not assume a subscription solves the common-volume risk.
