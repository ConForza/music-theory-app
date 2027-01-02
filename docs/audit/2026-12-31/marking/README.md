# Marking and generator audit

Review commit `4c1f8a03b02b3f91435dd9c712786800bfcb6ec7` applies to all entries. Paths below start at repository root. All numbered findings here are confirmed. Each seeded case uses the default template scope unless otherwise stated. Use the generator ID with prefix `t.`. The short descriptions below identify original app items, not exam questions.

## What was tested

| Grade | Templates | Instances | Templates with calculated verdicts | Verdict comparisons | Other checks | Seed-zero reference responses | Wrong alternatives rejected |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 42 | 1,932 | 11 | 1,455 | 292 | 35 | 70 |
| 2 | 40 | 1,840 | 8 | 1,535 | 386 | 33 | 62 |
| 3 | 40 | 1,840 | 7 | 1,533 | 340 | 34 | 76 |
| 4 | 60 | 2,760 | 12 | 5,127 | 460 | 48 | 105 |
| 5 | 63 | 2,898 | 15 | 5,378 | 460 | 48 | 121 |
| Total | 245 | 11,270 | 53 | 15,028 | 1,938 | 198 | 434 |

The last two columns are a separate, overlapping test. The union of the 53 and 198 covers the 245 registered generators. A single keyed best-fit option can be a poor question. M05 is a concrete example. Do not read these counts as 11,270 teacher-approved questions.

From this directory with the root lockfile installed, run

```sh
node --import tsx survey.mjs > /tmp/survey.tsv
diff -u survey.tsv /tmp/survey.tsv
node --import tsx anchors.mjs > /tmp/anchors.tsv
node --import tsx targeted.mjs
node --import tsx control-probe.mjs
```

The last command needs Playwright Chromium and WebKit. Set CHROMIUM to a compatible executable where necessary. CAPTURE=1 regenerates the local screenshots. Run [scope.mjs](scope.mjs) from repo root per its header. The scripts print differences to stderr, so read it even after a zero exit. The survey reran byte-for-byte, no mismatches or duplicate option IDs/normalised labels were logged. Seed-zero responses were all accepted, alternative counts matched and there were no stderr exceptions. [choices.tsv](choices.tsv) freezes slot and label separately from the live key. [anchors.mjs](anchors.mjs) also constructs chord, spelling, position, beam, tuplet and multipart responses without calling the engine's solution builder. These hand-set answers cover a representative case per listed template. Some record the only available or most plausible option, not evidence all distractors are unambiguous.

[Survey](survey.tsv) rows show counts of distinct prompts plus notation/input context, full ordered variants, keyed slot frequencies (one-based), methods and checks. Seeds 0–44 plus 2147483647. Seed 0 regenerated for equality. Independent letter steps and semitone arithmetic check interval quality, compound aliases, harmonic versus ascending/descending melodic forms, key movement, accidentals and enharmonic spellings. Rational note values expressed in crotchets check totals and bar boundaries. Alternative time signatures of equal capacity are not ruled out merely on arithmetic. Enumerated chord roots, bass and possible cadence combinations test membership and cadence endpoints, not every judgement of musical style. The 1,938 additional checks include 1,616 range/palette checks on example solutions, 276 metre checks and 46 key-option checks. These use some app data and are **feasibility** checks. They cannot detect silent conversion of a learner's actual input. The mounted React controls did.

No constant keyed slot across all 46 samples of a whole choice template. Some small pools repeat quickly. The note-value template produces three distinct forms and slot counts 10/17/0/19. Grade 5 duration facts put 31 of 46 keys second. Small samples and fixed numerical ordering limit what can be inferred. Avoid making answer position a cue. The separate six-paper audit measures reuse at paper level. The authored-lesson inventory scanned 859 choice parts including nested choices across 1,285 fixed items and found no exact normalised duplicate labels or identical ordered top-level choice stems within a lesson. Semantic synonyms still need human review.

### Input checks in the browser

The [mounted control probe](control-probe.mjs) exercised seed 0 on Chromium and WebKit at 320 × 568 and 1280 × 800. Direct tap or click on treble A4, typed ledger positions G3 and C6, alto D4, C double sharp 4, B♭3 D♭4 F4, tenor F3 and B♭2 D♭3 G♭3 produced the intended values and were accepted in all 32 combinations. A drag from treble B4 to A4 committed B4, correctly rejected for an A4 question. The stave uses pointer-down placement, keyboard nudging and typing (`packages/web/src/components/exercise/StaveEditor.tsx:111–154,199`). No separate drag-and-drop answer mode was found. The four drag attempts confirm the origin is used. No promise of dragging was identified, so this is a teaching point for the controls, not a scored defect. The tests cover selected real interactions and input ranges. They cannot certify every generated spelling, touch gesture or multi-part sequence.

## Confirmed findings

<a id="m01"></a>

### M01 · P1 · Signature input silently supplies a correct accidental · Grades 1–5 where writing signatures

Generate `t.g1.key-write`, seed 0, treble G major. Type F5 or Fx5 under “Type the notes instead”, then write and check. Also select natural, move to F5 with the arrow keys and press Enter. In both engines all three paths submitted F♯5 and earned correct. Only a single sharp on F5 is correct because G major needs a leading note a semitone below G. F♭5 failed and F#5 succeeded as controls. [Chromium](chromium-F5.png) · [WebKit](webkit-F5.png) · [live control and grader test](control-probe.mjs).

`packages/web/src/components/exercise/StaveEditor.tsx:111–127,155–169,230–248` chooses a flat for any negative alteration and sharp otherwise. `AnswerInput.tsx:58–59` in the same directory also serialises every non-flat mark as sharp. The fix in #20 concerned other modes. Restrict signatures to explicit single sharps/flats or the empty-signature control, disable invalid palette signs and reject malformed typed input before submission. Assert identical typed, tapped and keyboard responses for both clefs, Unicode signs, naturals, doubles, blanks and out-of-range octaves. No invalid token may produce a correct answer without a deliberate correction.

<a id="m02"></a>

### M02 · P1 · Incorrect empty-signature feedback · Grade 2 and shared signature writer

Generate `t.g2.key-signature`, seed 1, C major. Submit F#5. Rejection is correct, but the reason says “C major uses only flats.” C major has neither sharps nor flats. Choosing the explicit empty answer passes. Confirmed in both browsers through the mounted input and server grader. `packages/engine/src/graders/theory.ts:34–43` falls through the sign test at zero. Give zero a separate branch. Test C major and A minor with empty, sharp, flat and mixed responses, and compare rendered reasons with positive and negative signature counts.

<a id="m03"></a>

### M03 · P1 · Backwards corrective advice in descending harmonic minor · Grade 2

Run [targeted.mjs](targeted.mjs), `t.g2.scale-build-minor`, seed 1. For descending D harmonic minor substitute C natural for C♯. The seventh must remain raised in descent. The correct spelling D5 C♯5 B♭4 A4 G4 F4 E4 D4 passes. With C5 the grader says too many notes were raised, although the pupil raised **too few**. `packages/engine/src/graders/theory.ts:277–285` uses one ascending explanation when the other form is outside scope. Generate feedback from the mismatched degree and direction. Test every Grade 2 minor in both directions, with a missing raised seventh, raised sixth and both, without requiring Grade 3 terminology.

<a id="m04"></a>

### M04 · P1 · Misleading semitone distance · Grade 4 enharmonic spelling

`t.g4.enharmonic`, seed 0 asks for a different letter sounding like E. D double sharp and F flat pass. D sharp fails, correctly, but the message says 11 semitones apart. D♯ is one semitone below E. F natural is reported one away. `packages/engine/src/graders/pitch.ts:59` uses a directed modulo distance with undirected wording. Give the nearest pitch-class distance or state a direction. Verify both neighbours of E and C, octave wrap, tritone and valid single/double alternatives. All 3,220 computed enharmonic verdicts agreed, which illustrates why reasons need their own tests.

<a id="m05"></a>

### M05 · P1 · A question supplies its own answer and omits the requested number · Grade 4

`t.g4.degree-name`, seed 0 asks which degree is the dominant. Count from tonic through supertonic, mediant and subdominant to **fifth**. The offered answers are Dominant, Mediant, Tonic and Subdominant. Dominant earns credit without knowing the number. The mediant variant similarly needs third. Both malformed stems together appeared 12 times in 128 seeds (0–127). `packages/engine/src/generate/grade4-pitch.ts:528–541` mixes the two directions of recall. Supply ordinals when a name is given or ask for the name of a numbered degree. Assert answer domain and one correct option for each of the seven degrees in both directions.

<a id="m06"></a>

### M06 · P1 · Unmarked chords in two-stave questions · Grade 4

`t.g4.chord-passage-pick`, seed 0 asks for the dominant in D♭ major. The fifth degree is A♭, so the A♭–C–E♭ harmony in bar 1 is V. Chord A passes but only D is printed. [Chromium](chromium-passage.png) · [WebKit](webkit-passage.png). The student has to invent the missing label mapping. At least one missing event label in 127/128 pick cases and 126/128 `t.g4.chord-in-passage` cases (0–127). These counts are from the score model, with the seed-zero pick rendered.

`packages/engine/src/generate/grade4-harmony.ts:386–395,417–430` attaches the label to the treble event and replaces it with an unlabelled rest if all notes are lower. Anchor the identifier to the bar or a sounding staff. Verify each reference appears once on screen and in the accessible description across bass-only, split and treble-only placements, at narrow and wide widths. Check pitches independently against the bass and key.

<a id="m07"></a>

### M07 · P2 · Chromatic spelling instruction contradicts the worked answer · Grade 4

`t.g4.chromatic-scale`, seed 0, ascending from F. Enter F F♯ G G♯ A A♯ B C C♯ D D♯ E F from F4 to F5. Twelve semitone steps are correct and accepted. The prompt and solution limit every letter to two uses, yet F appears three times including the return. `packages/engine/src/generate/families.ts:429`, `packages/engine/src/solution.ts:36`, `packages/curriculum/src/music/chromatic.ts:31–36`. The checker counts the first twelve pitches. Explicitly exclude the returning tonic in instructions and feedback. Confirm sharp and flat alternatives in both directions, valid repeated endpoint and an actual third use inside the counting window.

<a id="m08"></a>

### M08 · P2 · Irregular division hint obscures the duration · Grade 5

`t.g5.division-write`, seed 0, complete 7/4 with nine semiquavers in the time of a minim. The accepted 9:8 group lasts eight ordinary semiquavers, two crotchet units. Hint one calls it one beat with no indicated beat unit. That could mean a two-crotchet group in irregular time, but invites a one-crotchet answer. Hint two correctly names the minim. Same pattern in all 128 tested seeds. `content/exercises/templates/grade-5.json:1831`, `content/lessons/G5-U1-L03.json:820–821,1185–1186`, `packages/engine/src/generate/grade5-rhythm.ts:484–502`. Derive the hint from the replaced duration. Test written totals, ratio, beam, correct grouping and a too-short group, and compare both hints with the unit students are asked to count.

## Reading the evidence

The probes are local review aids. They do not install dependencies, alter app behaviour or feed the production build. Guard generator revisions when changing prompts or answers so stored work is not silently reinterpreted. Retest fixed JSON alongside runtime questions. Fixed exercises often have null seeds and must be located by lesson and item ID. A part that is right deserves acknowledgement even if one whole-item mark is retained. In practice show each success, guide just the failed part and allow retry. Keep mock answers blind until submission and disclose how all-or-nothing marks differ from diagnostic part feedback.
