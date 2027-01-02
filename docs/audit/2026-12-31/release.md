# Implementation tracker and release acceptance

Baseline `4c1f8a03b02b3f91435dd9c712786800bfcb6ec7`. The register records the audit observations. The remediation ledger below records the fixes and their evidence. This review used synthetic data. The live private-preview service and its storage need their own acceptance checks.

**Decision for the current candidate: no-go for pupil invitations and wider release.** Keep the private preview for review until the operator approves the notice and recovery rehearsal, the teacher approves the assignments, and physical iPhone Safari and installed-app journeys pass.

## Register

| ID | Priority | Grade or surface | Package | Closure evidence required |
|---|---|---|---|---|
| [D01](data/README.md#d01) | P1 | All, shared devices | 1 | Stale tab cannot export or mutate a different learner |
| [D04](data/README.md#d04) | P1 | All, guest exit | 1 | Preserve, cancel or explicitly discard access on both exits |
| [D07](data/README.md#d07) | P1 | All, child and parent notices | 1 | Approved wording matches storage, basis and tested retention |
| [M01](marking/README.md#m01) | P1 | G1–5 signature writer | 2 | Natural, blank and double signs never become a credited sharp |
| [M02](marking/README.md#m02) | P1 | G2 and shared writer | 2 | Zero-sign keys explain absence of sharps and flats |
| [M03](marking/README.md#m03) | P1 | G2 harmonic minor | 2 | Descending omissions receive the correct directional advice |
| [M04](marking/README.md#m04) | P1 | G4 enharmonics | 2 | Both adjacent pitches get unambiguous distances |
| [M05](marking/README.md#m05) | P1 | G4 degree names | 2 | Name-to-number tasks offer numbers, with one right option |
| [M06](marking/README.md#m06) | P1 | G4 chord reading | 2 | Every requested label present once, visible and spoken |
| [U01](ui/README.md#u01) | P1 | Practice Lab | 3 | Two perfect runs each show 3/3 |
| [D08](data/README.md#d08) | P1 | Mock examinations | 3 | Keep going resumes the correct item without refresh |
| [D02](data/README.md#d02) | P2 | Practice papers | 3 | Same retry returns identical teaching feedback |
| [D03](data/README.md#d03) | P2 | All, lesson replay | 3 | Late old command cannot damage a new run |
| [D09](data/README.md#d09) | P2 | Timed mocks | 3 | Deadline starts exactly at the declared action |
| [M07](marking/README.md#m07) | P2 | G4 chromatic scale | 4 | Endpoint rule agrees with worked examples |
| [M08](marking/README.md#m08) | P2 | G5 irregular division | 4 | Hint gives actual replaced duration |
| [C01](curriculum.md#c01) | P2 | G2–5 terminology | 4 | Approved grade index maps words, signs and abbreviations to retrieval |
| [C02](curriculum.md#c02) | P2 | G3 upbeats, optional bindings | 4 | Core pickup recognition tested on a partial opening |
| [C03](curriculum.md#c03) | P2 | G1–5 exams | 4 | Claims match measured difficulty, weighting and cumulative coverage |
| [C04](curriculum.md#c04) | P2 | G2 minor facts | 4 | First hint guides the relevant task without giving it away |
| [A01](ui/README.md#a01) | P2 | G5 transposition | 4 | Audible convention and controls agree with the caption |
| [U02](ui/README.md#u02) | P2 | All, short landscape | 5 | Every navigation item reachable across the rail breakpoint |
| [U03](ui/README.md#u03) | P2 | All, keyboard | 5 | Reverse tab stays in the dialogue |
| [D06](data/README.md#d06) | P2 | Recovery procedure | 6 | Damaged-target rehearsal preserves the original and erasures |
| [T01](technical.md#t01) | P2 | Developer and CI tools | 6 | Advisory review and clean-install evidence |
| [T03](technical.md#t03) | P2 | Simultaneous paper starts | 6 | Staging timing and unrelated saves within agreed limits |
| [D05](data/README.md#d05) | P3 | Registration | 1 | Concurrent duplicate receives a recoverable response |
| [T02](technical.md#t02) | P3 | Teacher review | 7 | Regenerated evidence current and enforced |
| [T04](technical.md#t04) | P3 | Web tests | 7 | Repeatable onboarding counts in UTC and Europe/London |

## Remediation ledger

“External acceptance” means the application change is in review and the pilot still needs a device, teacher or operator check. A fix SHA identifies a commit that carries the code, tests or documentation. It does not identify a live deployment.

| ID | Status | Fix and PR | Verification evidence |
|---|---|---|---|
| D01 | External acceptance | [623f01a, #37](https://github.com/ConForza/music-theory-app/pull/37) | Server rejects stale scope across both account-switch directions, a same-account new sign-in, missing binding and a paused profile write. Chromium and WebKit reproduced both account switches and a simulated interrupted save with replay. Installed-app account changes and hosted proxy checks remain. |
| D04 | External acceptance | [3e6258a, #37](https://github.com/ConForza/music-theory-app/pull/37) | Both exit paths offer save, cancel or explicit loss of guest access. Synthetic API verifies rejection without consent. Family and physical-device walkthrough remains. |
| D07 | External acceptance | [623f01a, #37](https://github.com/ConForza/music-theory-app/pull/37) | Notice matches live database and session eligibility. Changes to operator-supplied basis, hosting and retention context require fresh approval. Supply and approve the real wording in staging. |
| D05 | Verified locally | [623f01a, #37](https://github.com/ConForza/music-theory-app/pull/37) | Concurrent duplicate registration returns one success and one controlled 409 with one stored user. |
| M01 | External acceptance | [7b752a3, #36](https://github.com/ConForza/music-theory-app/pull/36) | G major seed 0 accepts one F sharp. Blank, natural, double, flat and wrong octave controls reject. Treble and bass editor tests cover typed entries. |
| M02 | Verified locally | [7b752a3, #36](https://github.com/ConForza/music-theory-app/pull/36) | Seed 1 plus A minor accepts only the empty signature and explains the absence of sharps and flats. |
| M03 | External acceptance | [7b752a3, #36](https://github.com/ConForza/music-theory-app/pull/36) | Descending D harmonic minor seed 1 accepts C sharp and B flat. Missing raised seventh, raised sixth and combined error receive distinct advice. |
| M04 | Verified locally | [e1ebeb4, #36](https://github.com/ConForza/music-theory-app/pull/36) | Seed 0 accepts D double sharp and F flat. D sharp and F natural are each one semitone from E. |
| M05 | Verified locally | [13c51d1, #36](https://github.com/ConForza/music-theory-app/pull/36) | Independent degree-to-name table checks all seven degrees in both directions and rejects every distractor. |
| M06 | External acceptance | [7b752a3 and 07199d4, #36](https://github.com/ConForza/music-theory-app/pull/36) | The seed-zero dominant is chord A. Generated passages and nine fixed lesson questions have one letter per bar on a sounding stave with an accessible description. Chromium and WebKit verified all four letters and correct and incorrect answers on a simulated 320 px touch screen. Physical-device score reading remains. |
| U01 | External acceptance | [fb48f0a, #40](https://github.com/ConForza/music-theory-app/pull/40) | Chromium verified a perfect repeat, refresh and a corrected mistake. The scores were 3/3, 3/3 and 2/3. |
| D08 | External acceptance | [fb48f0a, #40](https://github.com/ConForza/music-theory-app/pull/40) | Chromium verified the updated unanswered count, Keep going and advancement with exactly one stored answer. |
| D02 | External acceptance | [fb48f0a and c7af6c1, #40](https://github.com/ConForza/music-theory-app/pull/40) | Migration 013 stores feedback with the answer. Exact first response and third-miss solution survived closing and reopening a synthetic SQLite database. |
| D03 | External acceptance | [fb48f0a, #40](https://github.com/ConForza/music-theory-app/pull/40) | Run and content version guard answers, hints, phases and completion. A stored same-command result can be acknowledged without updating the new run. |
| D09 | External acceptance | [fb48f0a, #40](https://github.com/ConForza/music-theory-app/pull/40) | Timer starts on an explicit request. Manual-clock test covers a reading pause, concurrent timer requests, refresh and grace. |
| M07 | Verified locally | [26c357b, #41](https://github.com/ConForza/music-theory-app/pull/41) | Seed-zero F scale counts letter occurrences before the return. The correct semitone sequence passes and a repeated pitch fails. |
| M08 | Verified locally | [26c357b, #41](https://github.com/ConForza/music-theory-app/pull/41) | Seed-zero nonuplet prompt and first hint both name the minim. The 9:8 group passes and a shorter 9:4 group fails. |
| C01 | External acceptance | [c7f2269](https://github.com/ConForza/music-theory-app/commit/c7f2269), [#43](https://github.com/ConForza/music-theory-app/pull/43) | The [grade index](../../release/ABRSM_TERMINOLOGY_REVIEW.md) maps 126 entries and 159 printed forms to 18 core lessons, each independent item and two kinds of spaced recall. The technical checks cover grade, correct and incorrect answers, accessible notation, completion history and mock coverage. Teacher review of the meanings and signs remains open. |
| C02 | External acceptance | [26c357b, #41](https://github.com/ConForza/music-theory-app/pull/41) | Grade 3 pickup lesson gates unit practice. Independent seeded checks distinguish full and partial bars and test complementary endings. The Grade 2 fixed preview is excluded from generation. |
| C03 | External acceptance | [26c357b, #41](https://github.com/ConForza/music-theory-app/pull/41) | Blueprint 2 includes earlier-grade retrieval and revised allocations. Grade 2 and Grade 3 context uses more of the taught metre. Claims and results describe sampled skills. A six-seed sweep passed for all five grades, including real pickups and cumulative counts. Chromium completed and scored a full mock for each grade. Teacher judgement on distribution and difficulty remains. |
| C04 | Verified locally | [26c357b, #41](https://github.com/ConForza/music-theory-app/pull/41) | Seeds 4 and 5 prompt the relevant operation without identifying the answer. The fixed items receive corresponding hints. |
| A01 | External acceptance | [26c357b, #41](https://github.com/ConForza/music-theory-app/pull/41) | B♭ clarinet has labelled written and concert controls. Chromium and WebKit scheduled all four independently calculated pitches for each control. Acoustic checks remain on target hardware. |
| U02 | External acceptance | [a5b5943, #38](https://github.com/ConForza/music-theory-app/pull/38) | Chromium and WebKit verified 15 viewport combinations and simulated touch access to Settings. Physical safe-area, rotation and virtual-keyboard checks remain. |
| U03 | External acceptance | [a5b5943, #38](https://github.com/ConForza/music-theory-app/pull/38) | Chromium and WebKit verified both Tab directions, Escape and opener focus. The background goes inert while the dialog is open. VoiceOver checks remain. |
| D06 | External acceptance | [36b21d0, #39](https://github.com/ConForza/music-theory-app/pull/39) | Synthetic recovery suite passed 20 tests. Damaged file retained, fresh isolated restore applies erasures, and restarting skips the consumed restore. Hosted recovery rehearsal remains. |
| T01 | Verified locally | [36b21d0, #39](https://github.com/ConForza/music-theory-app/pull/39) | Clean install, TypeScript and lint passed. Both full and production-only npm audits returned zero advisories. |
| T03 | External acceptance | [30f86b3, #39](https://github.com/ConForza/music-theory-app/pull/39) | Local loopback measured 5,065 ms for unrelated saves during two Grade 3 starts and 45,700 ms during four Grade 5 starts. Record classroom-size timing on isolated staging and agree an acceptable limit before assigning mocks. |
| T02 | Verified locally | [26c357b, #41](https://github.com/ConForza/music-theory-app/pull/41) | Regenerated teacher-review matrices and added the strict CI parity check. Local parity passed. Teacher annotation and sign-off remain release gates. |
| T04 | Verified locally | [fb48f0a, #40](https://github.com/ConForza/music-theory-app/pull/40) | Onboarding tests count onboarding payloads and exercise timezone synchronisation separately. Four selected tests passed in UTC and Europe/London. |

See the [controlled pilot runbook and student instructions](../../release/CONTROLLED_PILOT.md).

### Repeatable checks

- Use `npm run validate`, `npm run docs:check`, `npm run signoff:matrix:check` and `npm run validate:release` from the exact candidate. Keep the intentional sign-off failures visible in the pilot decision.
- For keyboard and short-screen navigation run `node --import tsx e2e/audit-access.mjs` from `packages/web` after the production build. Add `webkit` to run the same checks in WebKit. Both runs simulate viewports and touch on Linux.
- For account switching and audio scheduling run `node --import tsx e2e/audit-identity.mjs` and `node --import tsx e2e/audit-transposition.mjs`. Add `webkit` to repeat either check in WebKit. For practice replay run `node --import tsx e2e/audit-practice.mjs`. For mock early-finish cancellation use `ONLY=D08 node --import tsx e2e/prep-exams.mjs`. Run onboarding in both `TZ=UTC` and `TZ=Europe/London`.
- Rehearse restore with the synthetic API backup suite. Compare start and save times using the [concurrent-start probe](../../development/EXAM_START_MEASUREMENTS.md).

## Focused work packages

| Sequence | Work and suggested owner | Dependencies and exit |
|---|---|---|
| 1 | Identity, guest access and family communication. API and web maintainers with the teacher. Separate stale-session protection from notice copy and retention tests. | Start immediately. Agree intended profile binding and family verification before replay work. D05 can ship separately. |
| 2 | Musical marking. Three small changes for signature entry, corrective feedback, and degree/chord question construction. Teacher supplies expected answers before changes. | Parallel with 1. Preserve historical attempts, bump generation identity where the question changes and review fixed items as well. |
| 3 | Attempt lifecycle. Separate practice summary, replay identity and exam acknowledgement/clock changes. | Use the session contract from 1. Keep rubric unchanged. Verify double actions, two devices, retry after commit, restart and old-tab resume. |
| 4 | Taught and tested scope. Teacher and author review marking language, pickup and terms before paper weighting. Separate audio labelling from curriculum migration. | Use corrected generators from 2. Use 3 before comparing results. First narrow claims and disclose boundaries, then approve scope and independent samples. |
| 5 | Reachability. Short displays and modal keyboard containment, then full device checks. | Layout fixes can start now. Repeat the device matrix after 1–4 on the release build, including the highest and lowest pitches. |
| 6 | Operational safeguards. Developer tools update, recovery runbook and latency measurement are independent changes. | Rehearse on a separate volume with synthetic accounts. Repeat after any migration or changed release configuration. No paid service is assumed. |
| 7 | Evidence refresh and candidate review. Maintainer and named teacher. | Refresh after content and test changes. Link each fix SHA, red-before/green-after case, evidence, reviewer and date to this tracker. Reopen only on a demonstrated regression. |

## Acceptance matrix

| Gate | Private pupils | Wider public use | Current evidence |
|---|---|---|---|
| Musical truth and input | All reachable P1s closed. Teacher solves assigned lessons and unseen variants including corrections on each intended device. | All grades reviewed, convention decisions signed, scope gaps addressed. | **External acceptance.** Local marking regressions passed. Review assigned material and repeat rendered checks. |
| Trust in results | Replay and mock interruptions cannot give false totals, lose access or strand a pupil. Defer mocks if necessary by making them unavailable. | Versioned rubric, independent test set and evidence supporting any readiness claim. | **External acceptance.** Candidate fixes are under review. Complete interrupted-flow acceptance with the deployed build. Readiness remains hidden by default. |
| Pupil separation | Separate accounts, two-tab switch, sibling and shared tablet, revocation, recovery, explicit guest exit. | Repeat under wider enrolment and abuse conditions, verify ownership and operator procedures. | **External acceptance.** Synthetic isolation and guest exit checks are available. Confirm shared-device continuity in Safari and the installed app. |
| Safeguarding | Named operator, appropriate family contact, approved child-readable notice, recorded risk assessment, minimal data, verified retention and deletion. | Reassess scale, processors, regions, rights requests and monitoring with competent privacy review. | **Blocked by operator approval.** Verify the hosted notice and record the applicable basis, recipients, retention and recovery terms. |
| Scope and pacing | Correct the assigned material or explicitly supplement a disclosed gap. No unreviewed exam equivalence. | Clear C01–04, M07–08 and A01. Test progression and vocabulary with fresh pupils. | **External acceptance.** Each indexed term and sign now has a lesson and independent retrieval. Teacher review of the index, notation conventions and paper distribution remains open. |
| Device access | Pass real Safari and installed iOS flows on target phones, including keyboard, rotation, audio, offline recovery and session continuity. Close access blockers for that cohort. | Wider device, browser, assistive technology and lower-power performance matrix. | **External acceptance.** Simulated viewport and keyboard evidence are available. Physical iPhone Safari/PWA and VoiceOver remain open. |
| Operations | Verify exact deployed candidate in isolated staging, secure cookies/origin/proxy, class revocation, logs, backup, deletion replay, timed recovery, rollback and school-network limits. | Include independent recovery, operational monitoring, incident ownership and measured capacity. | **External acceptance.** The damaged-target recovery passed on isolated local storage. Hosted configuration, capacity and recovery remain unverified. |
| Release proof | Candidate CI, desktop and phone evidence, controlled invitation list, teacher acceptance and a route to pause access immediately. | Green release validator for all 80 outcomes, 281 templates, 253 nodes, release approval and dated syllabus check. Review dependency and attribution evidence. | **Blocked.** The candidate formal validator still reports teacher sign-off, syllabus currency, 80 unreviewed outcomes, 281 unapproved templates and 253 nodes without approved content. |

### How to run a small pilot once the gates pass

1. Start with reviewed short assignments and a known adult contact for each pupil. Record allowed grades, device types and whether saved progress matters. Class codes control entry. They do not isolate unreviewed features. A verbal instruction alone is insufficient containment for a reachable P1.
2. Use a synthetic rehearsal to confirm the owner can pause entry, identify the last good build, recover a deleted-account-safe snapshot and verify that a returning family sees only its own work. Set an acceptable loss window and time to recover.
3. Observe one guided lesson, an independent answer, a deliberate mistake, a second attempt and a return on another day. Ask the pupil to explain the correction without a hint. Report the template, seed or fixed item ID and build, omitting names and credentials.
4. Pause affected access immediately for cross-account effects, contradictory marking, missing progress, a failed backup or inaccessible core controls. Preserve minimal evidence. Reopen only after the corresponding independent checks pass on the deployed candidate.

The formal public validator is a higher bar than the documented private preview policy. It cannot replace the pupil-facing checks above. A limited release can be reconsidered without adding payments, subscriptions or a new hosting architecture.
