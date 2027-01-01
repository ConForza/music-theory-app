# Outcome by outcome

Baseline `4c1f8a03b02b3f91435dd9c712786800bfcb6ec7`. [Syllabus analysis and limitations](curriculum.md) · [Seeded checks](marking/README.md).

The IDs are the author's decomposition of the outline, shortened by removing `abrsm2020.`. The last column records the musical criterion applied, caveat or defect, **not a pass certificate**. Every row has a mapped teaching and question route. The independent specification check found omissions outside these rows.

Recreate the first five columns with `python3 docs/audit/2026-12-31/inventory.py` at repository root. The script joins the current JSON, not the stale sign-off matrix. Lessons include optional E nodes. Prefix a template with `t.gN.` for its full ID. Slots are section item counts in the in-course grade assessment where the outcome is tagged. They do not guarantee that each named skill will be sampled. A non-empty route is weaker than independent verification of every variation. See the marking tables for the exact level of verification.


## Grade 1

| ID | Repository outcome | Lesson IDs | Template suffixes | Slots | Independent check or limit |
|---|---|---|---|---:|---|
| g1.01 | Recognise and use the note values semibreve, minim, crotchet, quaver and semiquaver. | G1-U1-L01, G1-U1-L02, G1-U1-L03 | note-value, note-total, note-equivalent, beam-choice | 1 | 1:2:4 for crotchet, minim and semibreve holds with crotchet pulse. Revisit beat unit in G2. |
| g1.02 | Recognise and use the rests equivalent to semibreve, minim, crotchet, quaver and semiquaver. | G1-U1-L04, G1-U2-L06 | note-value, rest, grouping, note-total | 1 | Equivalent lengths and whole-bar silence distinguished. |
| g1.03 | Understand and use tied notes. | G1-U1-L05 | tie-dot, note-total | 1 | Combine durations only at identical sounding pitch. Audio suite includes tie continuations. |
| g1.04 | Understand and use single-dotted notes. | G1-U1-L06 | tie-dot, note-total, note-equivalent | 1 | One dot adds half the base value. Keep smaller dotted values within grade. |
| g1.05 | Understand the simple time signatures 2/4, 3/4 and 4/4. | G1-U2-L02, G1-U2-L03 | time-signature, bar-complete, melody, bar-judge, bar-fix, melody-detail | 1 | Check common time as well as numeric signatures. Note counts alone cannot resolve all metres. |
| g1.06 | Add bar-lines correctly to music in 2/4, 3/4 and 4/4. | G1-U2-L01, G1-U2-L03 | barlines, bar-complete, bar-judge, bar-fix | 1 | Look for closure at capacity, not arbitrary equal numbers of symbols. |
| g1.07 | Group the Grade 1 note values correctly within 2/4, 3/4 and 4/4. | G1-U2-L04, G1-U2-L05, G1-U2-L06 | bar-complete, grouping, bar-judge, bar-fix | 1 | Notes can span the centre on whole beats. See #19 F1 and #20 regression status. |
| g1.08 | Understand the stave and the treble (G) and bass (F) clefs. | G1-U3-L02, G1-U3-L03, G1-U3-L05 | note-read, stave-facts | 1 | Bottom lines E4 and G2, middle C one ledger outside each. |
| g1.09 | Name and write notes on the stave in treble and bass clefs, including middle C in both clefs. | G1-U3-L01, G1-U3-L03, G1-U3-L04, G1-U3-L05, G1-U3-L06, G1-U3-L07 | note-read, note-write, keyboard, melody, letter-names, note-place, middle-c-find, melody-detail, middle-c-facts | 1 | Letters ascend by step, clef controls octave. Separate place from read. |
| g1.10 | Understand sharp, flat and natural signs and their cancellation. | G1-U4-L01, G1-U4-L02, G1-U4-L03, G1-U4-L04 | keyboard, accidental-state, accidental-facts, accidental-read, accidental-write, accidental-count | 1 | Same line or space in bar, explicit cancellation, octave and bar reset matter. |
| g1.11 | Construct a major scale, showing the position of tones and semitones. | G1-U5-L01, G1-U5-L02, G1-U5-L03, G1-U5-L04 | tone-semitone, scale-build, step-size, scale-gap | 1 | Major semitones at 3–4 and 7–8. Distinguish adjacent piano keys from adjacent letters. |
| g1.12 | Write and recognise the scales of C, G, D and F major in treble and bass clefs. | G1-U5-L02, G1-U5-L03, G1-U5-L04, G1-U5-L06 | scale-build, scale-gap | 1 | No minor required here. Both ascending and descending should stay available. |
| g1.13 | Write and recognise the key signatures of C, G, D and F major in both clefs. | G1-U5-L05, G1-U5-L06 | key-signature, melody, key-facts, key-write, melody-detail | 1 | C empty, G one sharp, D two, F one flat. M01/M02 affect the writer. |
| g1.14 | Write and recognise the tonic triads (root position) of C, G, D and F major. | G1-U6-L01 | tonic-triad, triad-notes | 1 | Use degrees 1,3,5 over tonic. No inversion identification needed here. |
| g1.15 | Identify scale degrees by number in C, G, D and F major. | G1-U5-L07 | degree, degree-note | 1 | Octave as 8 taught, but single-note generator offers 1–7. See C02. |
| g1.16 | Identify and write intervals above the tonic, by number only, in C, G, D and F major. | G1-U6-L02, G1-U6-L03 | interval-number, melody, interval-note, melody-detail | 1 | Count both endpoints. Quality unnecessary. |
| g1.17 | Understand frequently used terms and signs for tempo. | G1-U7-L01 | terms, melody, term-sign, melody-detail | 1 | Detailed term table governs earliest required familiarity. C01. |
| g1.18 | Understand frequently used terms and signs for dynamics. | G1-U7-L02 | terms, melody, term-sign, melody-detail | 1 | Distinguish volume from a change of volume, retain symbols alongside language. |
| g1.19 | Understand frequently used performance directions. | G1-U7-L03 | terms, term-sign | 1 | Metronome and repeat conventions need symbol-level recall. C01. |
| g1.20 | Understand frequently used articulation marks. | G1-U7-L04 | terms, melody, term-sign, melody-detail | 1 | Articulation must be distinguishable from tie or phrase. Verify on a real phone. |
| g1.21 | Answer simple questions about a melody written in treble or bass clef. | G1-U7-L05 | melody, melody-detail | 1 | Short multiple-part observation is appropriate here. C03 covers reuse at higher grades. |

## Grade 2

| ID | Repository outcome | Lesson IDs | Template suffixes | Slots | Independent check or limit |
|---|---|---|---|---:|---|
| g2.01 | Understand the simple time signatures 2/2, 3/2, 4/2 and 3/8. | G2-U1-L01, G2-U1-L02, G2-U1-L03 | time-signature, bar-complete, melody, beat-facts, bar-judge, melody-detail, time-sig-read | 2 | 3/8 confirmed by detailed specification, also cut time. Count minim beats in x/2. |
| g2.02 | Group notes and rests correctly within 2/2, 3/2, 4/2 and 3/8. | G2-U2-L01, G2-U2-L02, G2-U2-L03, G2-U2-L04 | bar-complete, note-grouping, rest-grouping, bar-judge, rest-judge, rest-fix | 2 | Judge grouping separately from total, especially rest placement. |
| g2.03 | Understand and write triplets. | G2-U1-L04 | triplet, melody, triplet-facts, triplet-read, melody-detail | 2 | Three in two of the same nominal unit. Mixed values still fill the group. |
| g2.04 | Understand triplet note groups that include rests. | G2-U1-L05 | triplet, triplet-mixed, triplet-fill | 2 | A rest occupies its share. Do not treat every triplet as three attacks. |
| g2.05 | Name and write notes using up to two ledger lines below and above the treble and bass staves. | G2-U2-L05, G2-U2-L06 | ledger-read, ledger-write, melody, clef-pair, melody-detail, ledger-place | 2 | Both directions and same pitch across clefs. Middle C is the common reference. |
| g2.06 | Understand relative major and minor keys. | G2-U4-L02 | relative-key, relative-facts | 2 | Same signature, different tonic. Grade-specific minor keys matter. |
| g2.07 | Construct the minor scale in its harmonic form. | G2-U4-L01, G2-U4-L03, G2-U4-E1 | scale-build-minor, scale-gap, minor-pattern, minor-facts, melodic-preview | 2 | Harmonic raises 7 both ways. C04 and M03. Melodic preview can stay optional. |
| g2.08 | Write and recognise the scales and key signatures of A, B flat and E flat major. | G2-U3-L01, G2-U3-L02, G2-U3-L03 | scale-build-major, key-signature, scale-gap, key-facts | 2 | A, B-flat and E-flat. Correct order and staff positions matter. M01. |
| g2.09 | Write and recognise the scales (harmonic) and key signatures of A, E and D minor. | G2-U4-L03, G2-U4-L04, G2-U4-L05 | scale-build-minor, key-signature, melody, scale-gap, key-facts, minor-facts | 2 | A, E and D minor. Raised 7 is local, never a new signature. M02/M03. |
| g2.10 | Write and recognise the tonic triads (root position) of the Grade 2 keys. | G2-U3-L04, G2-U4-L05 | tonic-triad, triad-notes | 2 | Minor third plus perfect fifth above tonic. C04. |
| g2.11 | Identify scale degrees by number in the Grade 2 keys. | G2-U3-L04, G2-U4-L05 | degree, degree-note | 2 | Register beyond a single octave not explicitly anchored. C02. |
| g2.12 | Identify and write intervals above the tonic, by number only, in the Grade 2 major and minor keys. | G2-U5-L01 | interval-number, melody, interval-note, melody-detail | 2 | Number remains sufficient even with raised 7. |
| g2.13 | Understand more terms and signs in common use (Grade 2). | G2-U5-L02, G2-U5-L03, G2-U5-L05, G2-U5-L06, G2-U5-L07, G2-U5-L08 | terms, melody, term-use, melody-detail, book-terms, book-use | 2 | Gaps in terms, signs and their grade assignment. C01. |

## Grade 3

| ID | Repository outcome | Lesson IDs | Template suffixes | Slots | Independent check or limit |
|---|---|---|---|---:|---|
| g3.01 | Understand the compound time signatures 6/8, 9/8 and 12/8. | G3-U1-L01, G3-U1-L02, G3-U1-L05 | time-signature, bar-complete, melody, compound-facts, triplet-compare, triplet-bar | 2 | 6,9,12 quavers give two, three and four dotted beats. C02 on upbeat. |
| g3.02 | Group notes and rests correctly within 6/8, 9/8 and 12/8. | G3-U1-L03, G3-U1-L04, G3-U2-L02, G3-U2-E1 | bar-complete, compound-grouping, melody, compound-judge, compound-rest-judge, demisemi-judge, demisemi-regroup, compound-rest-write, upbeat-facts | 2 | See C02 for staff-reading and rest scope. #19 convention still needs teacher adjudication. |
| g3.03 | Recognise and use the demisemiquaver and its rest. | G3-U2-L01, G3-U2-L02 | demisemiquaver, demisemi-facts, demisemi-judge, demisemi-regroup | 2 | Eight demisemiquavers per crotchet. Include triplet forms in review, C02. |
| g3.04 | Name and write notes beyond two ledger lines. | G3-U3-L01, G3-U3-L02 | ledger-read, melody, ledger-place, ledger-count, octave-sign, octave-sound | 3 | Octave displacement must affect sounding pitch too. Covered by timeline test. |
| g3.05 | Transpose a melody at the octave from treble to bass clef and vice versa. | G3-U3-L03 | octave-transpose, octave-pick | 2 | Writing in another clef alone does not transpose. Require 12 semitones. |
| g3.06 | Write and recognise major scales and key signatures up to four sharps or flats. | G3-U4-L02, G3-U4-L05 | scale-build-major, key-signature, scale-gap, key-facts | 2 | Include E and A-flat, with correct signatures. |
| g3.07 | Write and recognise minor scales and key signatures up to four sharps or flats. | G3-U4-L03, G3-U4-L04, G3-U4-L05 | scale-build-minor, key-signature, melody, scale-gap, key-facts | 2 | Include C-sharp and F minor. M01–M03 relevant to shared graders. |
| g3.08 | Construct both the harmonic and melodic forms of minor scales. | G3-U4-L01, G3-U4-L03, G3-U4-L04 | scale-build-minor, minor-forms, scale-gap | 3 | Melodic raises 6 and 7 ascending and restores both descending in this convention. |
| g3.09 | Write and recognise tonic triads (root position) in all Grade 3 keys. | G3-U4-L05 | tonic-triad, triad-notes | 2 | Use spelling of scale degrees even when piano keys coincide. |
| g3.10 | Identify scale degrees by number in all Grade 3 keys. | G3-U4-L05 | degree, degree-note | 2 | Below-tonic reference not explicit. See C02. |
| g3.11 | Identify and write intervals above the tonic by number and type (quality) in all Grade 3 keys. | G3-U5-L01, G3-U5-L02 | interval-quality, melody, interval-facts, interval-name | 2 | Quality from actual spelling and size. Do not assume a single minor form for 6 and 7. |
| g3.12 | Understand more terms and signs (Grade 3). | G3-U5-L03, G3-U5-L05, G3-U5-L06, G3-U5-L07, G3-U5-L08, G3-U5-L09, G3-U5-L10 | terms, melody, term-use, book-terms, book-use | 2 | Specified term omissions. C01. Grade-level reading C03. |

## Grade 4

| ID | Repository outcome | Lesson IDs | Template suffixes | Slots | Independent check or limit |
|---|---|---|---|---:|---|
| g4.01 | Understand all simple and compound duple, triple and quadruple time signatures and group notes and rests within them. | G4-U1-L03, G4-U1-L04 | time-signature, regular-grouping, metre-facts, grouping-judge | 2 | Check 4/8, 6/4, 9/4 and compound sixteenths separately from enrichment. |
| g4.02 | Recognise and use the breve and its rest. | G4-U1-L01 | breve-double-dot, breve-facts, breve-bar | 2 | Breve equals two semibreves. Distinguish rest sign. |
| g4.03 | Understand double-dotted notes and rests. | G4-U1-L02 | breve-double-dot, double-dot-facts, double-dot-bar | 2 | Second dot adds a quarter of base, making 7/4 of the undotted duration. |
| g4.04 | Understand duplets. | G4-U1-L05 | duplet, duplet-facts, duplet-read | 2 | Two in three. Each is longer than its ordinary note. |
| g4.05 | Name and write notes in the alto clef in any Grade 4 key. | G4-U2-L03, G4-U3-L03 | alto-read, alto-write, key-signature, alto-facts | 2 | Third line is C4. Check keyed alto, not only neutral examples. |
| g4.06 | Recognise notes of the same pitch written in treble, alto and bass clefs. | G4-U2-L04 | same-pitch, clef-position | 2 | Keep octave constant across clefs. |
| g4.07 | Transpose at the octave from treble or bass clef to alto clef, and vice versa. | G4-U2-L05 | octave-transpose-alto, octave-pick-alto | 2 | Require letter spelling and one-octave difference. |
| g4.08 | Understand double sharp and double flat signs and their cancellation. | G4-U2-L01 | double-accidental, double-facts, double-name, double-write, double-cancel | 2 | Double signs alter by two semitones. Check cancellation and accidental palette separately. |
| g4.09 | Understand enharmonic equivalents. | G4-U2-L02 | enharmonic, enharmonic-letter, enharmonic-pick | 2 | Different spelling at same pitch. M04. |
| g4.10 | Write and recognise major and minor scales (both minor forms) and key signatures up to five sharps or flats. | G4-U3-L01, G4-U3-L02, G4-U3-L03 | scale-build, key-signature, key-facts, scale-spot | 2 | B, D-flat, G-sharp minor and B-flat minor introduce difficult spellings. M01/M03. |
| g4.11 | Name the notes of the diatonic scale by their technical names (tonic, supertonic, …). | G4-U3-L04 | technical-names, degree-name | 2 | Dominant is degree five. See marking register. |
| g4.12 | Construct the chromatic scale. | G4-U3-L05 | chromatic-scale, chromatic-judge | 2 | Twelve semitone steps and 13 endpoints inclusive. See marking register on spelling. |
| g4.13 | Identify and write any interval up to an octave between two diatonic notes in any Grade 4 key. | G4-U4-L01, G4-U4-L02 | interval-diatonic, passage, interval-write, interval-facts | 2 | Check diminished and augmented quality, not just size. |
| g4.14 | Write and recognise root-position triads on the tonic, subdominant and dominant in any Grade 4 key. | G4-U4-L03 | primary-triad, triad-notes, triad-id, chord-build | 2 | Use harmonic minor dominant with raised leading note. #32 editor correction. |
| g4.15 | Identify root-position chords on the tonic, subdominant and dominant in any Grade 4 key (harmonic minor in minor keys). | G4-U4-L04, G4-U4-L05 | chord-in-passage, triad-id, chord-spread, chord-root, chord-build, chord-passage-pick | 2 | Root in bass, spacing above variable. See marking register for passage labelling. |
| g4.16 | Understand more terms and signs (Grade 4). | G4-U5-L03, G4-U5-L04, G4-U5-L06 | terms, passage, technique-facts, term-use, passage-directions, technique-use, book-terms, book-use | 2 | French required already. C01. |
| g4.17 | Recognise and name the trill, turn, upper and lower mordent, acciaccatura and appoggiatura. | G4-U5-L01 | ornament-name, passage, ornament-spot, ornament-facts, ornament-bar, passage-directions | 2 | Six named families plus grace-note recognition. Distinguish upper/lower sign and slash. |
| g4.18 | Answer simple questions about standard orchestral instruments related to a passage of music. | G4-U5-L02, G4-U5-L03, G4-U5-L05 | instruments, passage, technique-facts, passage-directions, instrument-range, technique-use | 2 | Link clef, range, family and playing method to the score. C01 on directions. |

## Grade 5

| ID | Repository outcome | Lesson IDs | Template suffixes | Slots | Independent check or limit |
|---|---|---|---|---:|---|
| g5.01 | Understand the irregular time signatures 5/4, 7/4, 5/8 and 7/8 and group notes and rests within them. | G5-U1-L01, G5-U1-L02 | time-signature, irregular-grouping, metre-facts, grouping-judge, bar-complete, metre-mixed, rest-judge, duration-facts | 2 | Group 5 and 7 into stated twos and threes. Do not force a unique unstated grouping. |
| g5.02 | Understand irregular divisions of simple time values. | G5-U1-L03 | irregular-division, division-facts, division-write | 2 | Quintuplet and sextuplet duration depends on the replaced unit. See marking register. |
| g5.03 | Name and write notes in the tenor clef. | G5-U2-L01 | tenor-read, tenor-write, tenor-facts | 2 | C4 on line four. |
| g5.04 | Identify notes in all four clefs in any Grade 5 key. | G5-U2-L02, G5-U3-L01, G5-U3-L02 | four-clef-read, key-signature, same-pitch, clef-minor | 2 | Compare keyed examples including two C clefs and altered minor pitches. |
| g5.05 | Transpose a simple melody at the octave from any clef to another. | G5-U2-L03 | octave-transpose, clef-position | 2 | Count one octave independently of the destination staff. |
| g5.06 | Transpose a short melody for an instrument in B flat, A or F to concert pitch, and vice versa (interval given). | G5-U3-L05, G5-U3-L06 | instrument-transpose, concert-facts, transpose-key, score-melody, transpose-judge | 2 | Clarinet example sounds at written pitch. A01. Also check directions in both forms of key display. |
| g5.07 | Write and recognise all major and minor scales and key signatures up to six sharps or flats. | G5-U3-L01, G5-U3-L02 | scale-build, key-signature, key-facts, scale-spot | 2 | Include F-sharp and G-flat major, D-sharp and E-flat minor. Keep spelling. |
| g5.08 | Identify and write all simple and compound intervals from any note. | G5-U3-L03, G5-U3-L04, G5-U3-L07 | interval-any, interval-compound, score, interval-write, interval-facts, compound-facts, score-melody, interval-key-identify, interval-key-build | 2 | Add seven to simple number per octave. Do not alter quality. Include 15th. |
| g5.09 | Identify and write root position, first and second inversion of the tonic, supertonic, subdominant and dominant chords in any Grade 5 key. | G5-U4-L01, G5-U4-L02, G5-U4-L03, G5-U4-E1 | chord-identify, chord-build, score, inversion-facts, supertonic-facts, chord-in-passage, cadential-six-four | 2 | Bass determines a,b,c, not the top note. Check ii in minor, doubles and voicing. #32. |
| g5.10 | Choose suitable chords at the cadence points of a simple melody in C, G, D or F major. | G5-U4-L06, G5-U4-E2 | cadence-chords, approach-chord, chord-choice | 2 | Several suitable harmonisations can exist. Retain bounded choices in four major keys. |
| g5.11 | Recognise and use perfect, plagal and imperfect cadences in C, G, D or F major. | G5-U4-L04, G5-U4-L05, G5-U4-L06 | cadence-identify, cadence-chords, score, cadence-find, cadence-facts, chord-choice | 2 | V–I, IV–I and approaches to V distinguished from isolated chord naming. |
| g5.12 | Understand more terms and signs (Grade 5). | G5-U5-L06 | terms, score, term-use, score-melody | 2 | One core node carries many languages. C01. |
| g5.13 | Recognise ornaments, including replacing written-out ornamentation with the correct sign (but not the reverse). | G5-U5-L01, G5-U5-L02 | ornament-replace, score, ornament-facts, ornament-read, ornament-figure, score-melody | 2 | Recognise from written-out figures. Do not require reverse realisation for grade credit. |
| g5.14 | Answer questions on types of voice. | G5-U5-L03, G5-U5-E1 | voices, satb-voices, satb-facts, voice-groups | 2 | Include intermediate voices. Do not grade borderline ranges by one fixed cutoff. |
| g5.15 | Answer questions on instrument names, the clefs they use, their family groups and the basic way they produce sound. | G5-U5-L04, G5-U5-L05 | instruments, score, instrument-sound, instrument-which, instruments-more, score-melody | 2 | Percussion pitch, reed type, family and transposition need distinct evidence. |
| g5.16 | Apply theoretical knowledge to actual music through points of general musical observation. | G5-U5-L07 | score, score-melody | 2 | Multi-staff and melody questions present. C03 covers representativeness and partial credit. |
