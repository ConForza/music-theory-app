# Musical scope and teaching judgement

Review of `4c1f8a03b02b3f91435dd9c712786800bfcb6ec7`. [All 80 outcome rows](outcomes.md) · [All 245 generator rows](marking/survey.tsv) · [Answer and feedback defects](marking/README.md) · [Notation and playback](ui/README.md). The numbered findings below are confirmed. Teacher recommendations and review boundaries are distinguished from defects.

## Reference standard and method

I compared the app's decomposition with the [ABRSM outline from 2020](https://www.abrsm.org/sites/default/files/2024-01/music-theory-syllabus-outline-grades-1-5-from-2020.pdf), [qualification specification, April 2023](https://www.abrsm.org/sites/default/files/2023-09/Music%20Theory%20Qual%20Spec%20April%202023%20%5B2023%20rebrand%5D.pdf) (printed pp. 12–18 and 25), and [subject information](https://www.abrsm.org/en-gb/music-theory/about-music-theory). The detailed grade columns resolve questions the short outline leaves open. I found no superseding grade requirements in the material retrieved. Record a dated teacher check against the current qualification before publishing. The draft at `content/release.json:4–28` still calls currency inconclusive. No proprietary paper was used as a fixture. A textbook ordering, an app expectation and an official requirement are three different kinds of evidence.

[Inventory](inventory.py) joins the paths, lesson files, assessment sections and template metadata. 27 units, 151 concepts, 235 path nodes and 149 lesson files including six optional lessons. All 1,285 fixed items were inventoried, with structural choice checks and targeted close reading. Each template was generated and checked independently on at least one example or calculation family. A metadata link does not establish instructional depth. No claim of manual proof of all authored prose, of accessibility of every control or of psychometric equivalence.

| Grade | Outcomes | Lessons incl. optional | Guided / independent | Templates | Judgement on progression |
|---|---:|---:|---:|---:|---|
| 1 | 21 | 38 | 77 / 235 | 42 | Accessible steps from durations into beat groups, two clefs, simple keys and triads. Reinforce octave reference and avoid crediting missing signs. |
| 2 | 13 | 29 | 85 / 171 | 40 | Good shift to changing beat units, triplets, ledger reading and relative keys. Harmonic minor corrections and some term timing need work. |
| 3 | 12 | 26 | 77 / 154 | 40 | Compound pulse, form-sensitive minor, octave changes and interval quality fit. Required pickup work is optional. Context questions scarcely advance. |
| 4 | 18 | 26 | 78 / 156 | 60 | Alto, chromatic spelling, doubles, primary chords and ornaments are substantive. Mislabelled passage tasks and direction vocabulary compromise independent study. |
| 5 | 16 | 30 | 83 / 169 | 63 | Tenor, concert pitch, compound intervals, inversions and cadences extend appropriately. Separate required divisions from extension, and written from sounding examples. |

## Findings

<a id="c01"></a>

### C01 · P2 · Required vocabulary is late or absent · Grades 2–5

No seed, curriculum-level omission. Compare the specification p.18 grade columns with a case-insensitive whole-word search in `content/lessons` and `packages/curriculum/src/music/vocabulary*.ts`. Count explicit instruction and retrieval, not substrings or distractors. Spot checks include the following.

| Earliest grade | Independent expectation | What a pupil gets |
|---|---|---|
| 2 | espressivo means expressively and con moto calls for movement | Tagged firstGrade 3 and explicitly taught in G3-U5-L03 |
| 3 | con forza conveys force | No exact phrase found in those sources |
| 4 | French directions including modéré (moderate), animé, douce, lent, retenu and vite | Grouped into G5-U5-L06 alongside German |
| 5 | con spirito conveys spirit | No exact phrase found in those sources |

`packages/curriculum/src/music/vocabulary.ts:63,65,296–318`, `vocabulary-book.ts:12` in the same folder, `content/lessons/G3-U5-L03.json:11–38,514,618`, `G5-U5-L06.json:22,224`, `docs/curriculum/OPEN_QUESTIONS.md:10,45–46`. The prior terminology work filled a provisional book inventory. These are outstanding specification differences. Referencing an Italian word at another grade does not substitute for teaching it by the required grade.

Create a teacher-reviewed grade index for terms, abbreviations, techniques, signs and ornaments against pp.17–18. Include graphical recognition, contextual meaning and spaced recall. Check each entry has an unassisted task at the proper grade, then test in later contexts. Accept plain English equivalents where appropriate and avoid near-synonyms as competing choices. Keep British notation names throughout, with a short cross-reference for equivalent names. Structured selection and pitch typing do not demonstrate general free-text synonym support.

<a id="c02"></a>

### C02 · P2 · Mandatory Grade 3 pickup skill treated as optional

Compare p.16 with `content/path/grade-3.json:26–34,1250–1288` and `content/lessons/G3-U2-E1.json:8–22,289–328`. Read the lesson objective, then fixed `ind-1`, seed null. One opening crotchet in 4/4 leaves three beats for a complementary ending, as the app marks it. State that convention explicitly. The problem is that pupils can finish without studying the pickup. It is explicitly listed in the specification.

Run [targeted.mjs](marking/targeted.mjs). `t.g3.upbeat-facts`, seed 0, has two complete 2/4 bars. The actual questions ask beats, marked pitch and major key. The answers are 2, C♯ and A major. The first hint invokes a pickup that is absent. All seeds 0–127 had full opening bars. The template declares fixed-only at `content/exercises/templates/grade-3.json:2264–2294`, but the family fallback at `packages/engine/src/generate/index.ts:54` and `families.ts:961–986,1016` produces generic observation. [Scope probe](marking/scope.mjs) found it among candidates. Selection on a real paper was **not** established. Similarly, fixed-only Grade 2 melodic preview produced an ascending A harmonic minor exercise at seed 0 through the generator. There is no evidence here that Grade 2 pupils are being assessed on melodic minor.

Teach pickup recognition on the main path and ask for the missing time or the downbeat on a real partial bar. Enforce fixed-only status independently of family registration. Check that a full bar fails as a pickup, that 1+3 in 4/4 and 1+5 quavers in 6/8 are understood when complementary, and that metadata, accessible text, feedback and actual selected paper content agree.

**Other boundary checks for the same syllabus review.** Grade 1 teaches degree 8 (`G1-U5-L07.json:10,18,107`), but `families.ts:398–415` offers 1–7 for an isolated pitch. `grade2.ts:848–867` asks for 2–7 by name. Neither demonstrates recognition above an octave or below a specified tonic. Use a visible tonic and test 1 versus 8, displaced notes in Grade 2 and notes below in Grade 3. Include Grade 2 3/8 (present in G2-U2-L02), all prescribed triplet sizes and Grade 3 triplet demisemiquavers. A dotted minim rest in 12/8 is discussed at `G3-U1-L04.json:117` before the detailed Grade 4 listing for 6/4 and 9/4. Distinguish additional conventions from required material. Do the same for nonuplets versus Grade 5 quintuplets and sextuplets. These are scope cautions, not assertions of invalid music.

The fixed lesson inventory counted 27 Grade 2 triplet objects, covering semiquaver through minim values, including mixed groups. In Grade 3 all six triplet objects used quavers. Compare G3-U1-L05 lines 18–105 and the quaver-specific templates in `packages/engine/src/generate/grade3.ts:303–374`. A triplet of demisemiquavers occupies one ordinary semiquaver. No such written group was found in the fixed Grade 3 lessons. Grade 4 had 13 quaver and one crotchet duplet objects, with no semiquaver duplet object. Counted objects include any duplicate representation and are not unique exercises. For each missing size check a new written example against beat totals, beaming, timing and a plausible wrong value. These observations concern authored content only.

<a id="c03"></a>

### C03 · P2 · Whole-syllabus claim exceeds the examination blueprint · All grades

This consolidates outstanding decisions 1–3 in [the owner's record](../../signoff/OWNER_DECISION_RECORD.md), not a regression. Open Practice and inspect the examination introduction (`packages/web/src/pages/PrepPages.tsx:29,111,154–156`). It describes a whole syllabus, alongside a useful independence disclaimer. Trace `packages/api/src/prep-blueprint.ts:46–87` and run `node --import tsx scripts/audit-prep.ts` in `packages/api`. Each current-grade outcome gets two items plus four context items per paper. Prior knowledge can occur incidentally. There are no guaranteed earlier-outcome sections, unlike the in-course grade assessments with 4, 6, 5 and 7 earlier items in Grades 2–5.

| Grade | Items | Distinct outcome tags per paper | Mean pairwise reuse | Example distribution in app domains |
|---|---:|---:|---:|---|
| 1 | 46 | 21 | 4% | 8 rhythm, 6 metre, 2 intervals, 2 chords |
| 2 | 30 | 13 | 6% | 8 scales, 2 terms, 4 context |
| 3 | 28 | 12 | 1% | 8 scales, 2 rhythm, 4 context |
| 4 | 40 | 18 | 2% | 6 scales, 4 chords, 2 intervals, 4 context |
| 5 | 36 | 16 | 2% | 2 scales, 2 intervals, 4 cadences, 6 context |

Six fresh-learner seeds per grade (11, 23, 37, 53, 71, 89), 30 papers, all targeted tags present, no within-paper duplicates reported. See [domain counts](../../curriculum/PRACTICE_EXAM_COVERAGE.md). Official section maxima in order are 15/15/15/10/10/5/5 then 10/10/15/10/10/10/10 for Grades 4–5, out of 75. These are marks. App domain labels, item counts and multi-part demands cannot be compared one-for-one.

Generate `t.g2.melody` and `t.g3.melody` seed 0. Both are two simple bars of crotchets asking count, marked note and major key. Independent answers are 4, G, G major and 4, B♭, B♭ major respectively. Both pass. The shared generator in `packages/engine/src/generate/families.ts:961–986` does not show the progression implied by Grade 2 triplets, minor and ledger work or Grade 3 compound pulse, altered minor degrees and octave reading. Four repetitions of this format measure a narrow skill.

Describe papers as selected practice until a teacher approves the distribution. Agree a minimum cumulative sample and weight broad skills by work required. Use original richer passages. Test domain, difficulty, earlier-grade retrieval and explanation quality on the six seeds and a held-out set. Check one wrong subpart, one unanswered and a perfect answer. Keep the approved private all-or-nothing rubric explicit, disclose the lost mark and show exactly which part needs work after practice. Do not silently change historical marks or present the default 90 seconds per question as exam timing.

<a id="c04"></a>

### C04 · P2 · A shared hint misdirects or discloses the answer · Grade 2

Open `content/lessons/G2-U4-L01.json:507–543`, fixed `ind-2`, null seed, or generate `t.g2.minor-facts` seed 5. A major's C♯ becomes C natural in A minor because a minor third spans three semitones. The app accepts C but starts with raising degree seven. At seed 4, the task asks which degree is raised in A harmonic minor. The independent answer is seven, which the first hint states outright. [Reproduction](marking/targeted.mjs).

`content/exercises/templates/grade-2.json:1538` is prepended by `packages/engine/src/generate/index.ts:107` before the variant guidance in `grade2.ts:757–784`. Start with the relevant operation. Ask the learner to compare the middle notes of the triads or locate the note leading to the tonic. Reserve the answer for the explanation. Test fixed and generated variants separately, including raised note, degree, third and largest step. Verify hints do not count as unassisted evidence.

## Teaching decision

The best sequence is concrete. For example, G2-U1-L04 moves from two ordinary quavers to three in the same time and a written example before checking. A younger pupil can clap the pulse, say the subdivision, then select it. For later grades introduce one alteration or change of clef at a time, ask the learner to predict it, then compare the sound or score before displaying the rule. A dense multilingual paragraph such as G5-U5-L06 needs short retrieval sets and return visits. Avoid pairing a generic correctness message with an unexplained pitch change.

Placement can suggest a starting grade without crediting unseen work. A short probe and completion XP are weak evidence of retention. Keep readiness hidden, revisit errors after a delay, require a fresh transfer question and let the teacher see which skills have little evidence. A learner who has only seen a revealed answer should try an unfamiliar equivalent before being told they are secure. For an initial pilot, assign specific reviewed lessons and compare pupil explanations with independent work on paper or at the piano.
