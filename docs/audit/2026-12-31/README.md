# Music Theory Path · Independent student-release audit

**31 December 2026 – 1 January 2027** · [ConForza/music-theory-app at 4c1f8a0](https://github.com/ConForza/music-theory-app/tree/4c1f8a03b02b3f91435dd9c712786800bfcb6ec7) · Draft curriculum 0.2.1

**Private student release — no-go. Public release — no-go.** I would use selected examples with an adult reviewer beside me. I would not yet send my pupils home with this app for independent study. It can credit an accidental the pupil did not enter, give the opposite correction to the one needed, and tell a pupil who repeated a set perfectly that they got zero right. On a shared device an old tab can export and change the next pupil's profile.

This is an audit of fetched main at `4c1f8a03b02b3f91435dd9c712786800bfcb6ec7`, not an attestation about a particular Railway instance. All account and recovery tests used synthetic local data. No production records were inspected. The only proposed changes are these reports, screenshots and reproducible evidence.

## What changes the decision

| Priority | Confirmed | Consequence |
|---|---:|---|
| P0 | 0 | No demonstrated critical compromise, destruction of stored work or general loss of the core application. |
| P1 | 11 | Six musical or marking failures, one false practice result, three identity, access or privacy problems and one interrupted mock journey. |
| P2 | 15 | Recoverable work, syllabus and hint gaps, unclear transposition audio, mobile and keyboard barriers, recovery and tooling or timing concerns. |
| P3 | 3 | Duplicate registration error, stale review evidence and local test portability. |
| **Total** | **29** | Distinct findings. Open hardware, professional sign-off and hosting verifications are gates, excluded from this total. |

1. **Protect pupil identity and continuity first.** Bind actions to the intended learner, handle guest exit explicitly and make the child and parent explanations accurate. D01 required a second login in the same browser. D04 removed the only ordinary route back to a guest's work while the rows survived. Both warrant action before invitations.
2. **Correct the feedback pupils will trust.** Fix M01–06 and U01. In G major, typing F5 or Fx5 earned credit as F♯5. In descending D harmonic minor, omitting C♯ elicited advice that too many notes had been raised. In the sampled Grade 4 dominant-identification family, 127 of 128 scores lacked at least one chord label. Test the whole journey from the pupil's action to the explanation.
3. **Make results dependable.** D08 can strand a learner after they cancel early finishing. Resolve it before offering mocks. Address timer and retry effects, keep readiness off and describe the limited sample of skills accurately. Correct or supplement omissions in assigned material, especially Grade 2 terminology, Grade 3 pickups and Grade 4 French.
4. **Prove the candidate in its real setting.** Rehearse on isolated Railway staging with a known build, class access, family recovery, interrupted answers, verified independent backup and deletion-safe restore. Check small and wide iPhones in Safari and as installed apps. A feature deferred from the pilot must actually be unavailable if it contains an unresolved P1.

A small invite-only pilot could then be reconsidered for **teacher-reviewed assignments**. Public release also requires formal course approval, documented syllabus currency, accessible wider journeys, safe enrolment and operational evidence at scale. Passing checks alone cannot settle these questions.

## Evidence and scope

| Read | What it contains |
|---|---|
| [Register, implementation tracker and acceptance matrix](release.md) | Every ID, priority, remediation package, dependency and evidence needed to close it |
| [Curriculum and teaching analysis](curriculum.md) · [Outcome matrix](outcomes.md) | Official source links, 80 mapped outcomes, 149 lesson files, progression, exam relevance and classroom judgement |
| [Question and marking report](marking/README.md) · [Template results](marking/survey.tsv) | 245 generators, 11,270 seeded samples, independent calculations, wrong-answer controls and rendered reproductions |
| [Browser, notation and sound](ui/README.md) | Chromium and WebKit screenshots, keyboard and touch, viewport readings, offline recovery, 411 rendered fragments and 1,857 playback events |
| [Security, privacy and persistence](data/README.md) | Shared-device switching, sessions, saved attempts, interrupted exams, local WAL backup and restore |
| [Technical baseline and verification](technical.md) · [Selected local output](observations.txt) | Prior findings, architecture, test outcomes, CI links, dependency and licence review, release controls and limitations |

**Confidence.** The comparison covered every registered generator and mapped every repository outcome. It combined independent pitch, rhythm and harmony calculations with worked examples and selected real controls. It did not prove every possible combination of seed, scope and learner response. Small focused probes were expanded where faults clustered. Local checks included first use, grade selection, practice, wrong answers, revision, placement, interrupted sessions and return. The [baseline CI](https://github.com/ConForza/music-theory-app/actions/runs/47077982553) passed. Formal release validation failed five checks. Physical iOS, installed Home Screen behaviour, live Railway configuration, pupil comprehension and teacher approval remain unverified.

To reproduce the evidence, use a disposable checkout of the reviewed source with this audit directory copied in, install the root lockfile and build, then follow the commands in each report. Keep databases, class credentials and screenshot destinations synthetic and local. The probes are audit aids. They neither change production behaviour nor form a new CI gate.
