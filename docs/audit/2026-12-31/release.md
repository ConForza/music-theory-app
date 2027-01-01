# Implementation tracker and release acceptance

Baseline `4c1f8a03b02b3f91435dd9c712786800bfcb6ec7`. Each row links to reproduction, affected features, observed and expected results, implementation location, likely cause, fix and independent checks. **All findings are confirmed and open.** A confirmed limitation does not imply it occurred on Railway. The package order, owners by role and acceptance criteria below are audit recommendations. No work has been assigned, approved or implemented.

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
| Musical truth and input | All reachable P1s closed. Teacher solves assigned lessons and unseen variants including corrections on each intended device. | All grades reviewed, convention decisions signed, scope gaps addressed. | **Fail** M01–06. Checked examples and coverage tables available. |
| Trust in results | Replay and mock interruptions cannot give false totals, lose access or strand a pupil. Defer mocks if necessary by making them unavailable. | Versioned rubric, independent test set and evidence supporting any readiness claim. | **Fail** U01, D08. Readiness hidden in code defaults. |
| Pupil separation | Separate accounts, two-tab switch, sibling and shared tablet, revocation, recovery, explicit guest exit. | Repeat under wider enrolment and abuse conditions, verify ownership and operator procedures. | **Fail** D01, D04. Separate-session controls passed locally. |
| Safeguarding | Named operator, appropriate family contact, approved child-readable notice, recorded risk assessment, minimal data, verified retention and deletion. | Reassess scale, processors, regions, rights requests and monitoring with competent privacy review. | **Fail** D07. No legal determination made. |
| Scope and pacing | Correct the assigned material or explicitly supplement a disclosed gap. No unreviewed exam equivalence. | Clear C01–04, M07–08 and A01. Test progression and vocabulary with fresh pupils. | **Partial**. Broad coverage and specific gaps. |
| Device access | Pass real Safari and installed iOS flows on target phones, including keyboard, rotation, audio, offline recovery and session continuity. Close access blockers for that cohort. | Wider device, browser, assistive technology and lower-power performance matrix. | **Partial**. Two local engines. U02 and U03 open. |
| Operations | Verify exact deployed candidate in isolated staging, secure cookies/origin/proxy, class revocation, logs, backup, deletion replay, timed recovery, rollback and school-network limits. | Include independent recovery, operational monitoring, incident ownership and measured capacity. | **Open**. Local recovery passed with D06 caveat. Hosted state unknown. |
| Release proof | Candidate CI, desktop and phone evidence, controlled invitation list, teacher acceptance and a route to pause access immediately. | Green release validator for all 80 outcomes, 245 templates, 235 nodes, release approval and dated syllabus check. Review dependency and attribution evidence. | **Blocked**. Main CI passed. Five formal gates failed. |

### How to run a small pilot once the gates pass

1. Start with reviewed short assignments and a known adult contact for each pupil. Record allowed grades, device types and whether saved progress matters. Class codes control entry. They do not isolate unreviewed features. A verbal instruction alone is insufficient containment for a reachable P1.
2. Use a synthetic rehearsal to confirm the owner can pause entry, identify the last good build, recover a deleted-account-safe snapshot and verify that a returning family sees only its own work. Set an acceptable loss window and time to recover.
3. Observe one guided lesson, an independent answer, a deliberate mistake, a second attempt and a return on another day. Ask the pupil to explain the correction without a hint. Report the template, seed or fixed item ID and build, omitting names and credentials.
4. Pause affected access immediately for cross-account effects, contradictory marking, missing progress, a failed backup or inaccessible core controls. Preserve minimal evidence. Reopen only after the corresponding independent checks pass on the deployed candidate.

The formal public validator is a higher bar than the documented private preview policy. It cannot replace the pupil-facing checks above. A limited release can be reconsidered without adding payments, subscriptions or a new hosting architecture.
