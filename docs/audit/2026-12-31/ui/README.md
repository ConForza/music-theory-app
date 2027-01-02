# Browser, notation and listening report

Confirmed observations at `4c1f8a03b02b3f91435dd9c712786800bfcb6ec7`. Paths in this section start at `packages/web/src/` unless given in full. All navigation findings affect all grades. Fresh local databases, synthetic class codes, production web build on loopback for journeys, real React components in isolation for the cited notation and oscillator checks. Playwright Chromium 158.0.8127.0 and WebKit 26.6 on Linux with touch enabled for the navigation probe. These are viewport and engine tests. Neither browser is physical iOS.

Run after the root build. Set CAPTURE to a scratch directory for fresh journey screenshots. CHROMIUM_PATH overrides the journey executable. Use CAPTURE with the audio probe to save clarinet.png in browser mode.

```sh
node --import tsx docs/audit/2026-12-31/ui/screens.mjs chromium
node --import tsx docs/audit/2026-12-31/ui/screens.mjs webkit
node --import tsx docs/audit/2026-12-31/ui/notation.mjs
node --import tsx docs/audit/2026-12-31/audio.mjs browser
```

<a id="u01"></a>

### U01 · P1 · A perfect second practice set scores zero

[Reproduction](screens.mjs). Onboard as a new guest, open `/practice/s.keyboard`. Fixed showcase items, seed null. Select middle C (key 48), B♭4 (58), then A tone for C to D. The second key is ten semitones above middle C and the third interval spans two semitones. Check once per item and continue. Reopen the same set and do exactly the same thing. Both engines said Correct on all six responses, yet the second summary reported **0 of 3**. The expected result for each perfect run is 3 of 3. A pupil returning to practise is told their performance collapsed. No XP loss established.

| Engine | First run | Second run |
|---|---|---|
| Chromium | [3/3](chromium-round1.png) | [0/3](chromium-round2.png) |
| WebKit | [3/3](webkit-round1.png) | [0/3](webkit-round2.png) |

`content/exercises/showcase/02-keyboard.json:24–34,53–68,91–134`, `pages/Practice.tsx:73–98`, `packages/api/src/practice.ts:118`. The page resets its counter but tests whether the lifetime attempt number for that item is one. Track first answers for the current set run and restore that state on resume. Assert 3/3 twice, 2/3 after one corrected mistake, no extra credit on response replay, and accurate denominators after refresh or a direct question link.

<a id="u02"></a>

### U02 · P2 · Settings disappears on short wide displays

Open Learn at 932 × 355 CSS pixels, scroll the path by 2,200 pixels and try to reach Settings by touch. The 860 px layout switch selects a sticky left rail without its own scrolling. The Settings link occupies y=370–424 both before and after the scroll. The rail ends at 355. [Chromium](chromium-landscape.png) · [WebKit](webkit-landscape.png). The general bottom-bar slip previously investigated is a different case.

`styles.css:170–188`, `components/Shell.tsx:8–15`. Make the rail scroll or choose the bottom layout when height is insufficient. Test every destination by tap and keyboard at 859/860/932/1024 widths with 320–430 heights, enlarged text and safe areas. Do not cover the last answer or action when the keyboard closes.

<a id="u03"></a>

### U03 · P2 · Reverse tab leaves the locked-lesson dialogue

At 390 × 844, activate the second locked-path example (second row on a fresh path), then immediately press Shift+Tab. Both engines initially focused the dialogue, then moved focus to the underlying locked grade assessment while the overlay remained open. Escape dismissed it. `components/NodeSheet.tsx:14–34,49` focuses the container but wraps only at the first and last child. Make the background inert and contain focus starting at the container, or initially focus the first control. Verify repeated forward and reverse cycles, Escape, back navigation and return to the opener with keyboard and VoiceOver.

## Layout and offline results

Vertical limits measured before and after scroll were the same in both engines. No document-level horizontal overflow on these Learn screens.

| CSS pixels | Navigation y range | Settings |
|---|---|---|
| 320 × 568 | 498–568 | reachable |
| 390 × 844 | 774–844 | reachable |
| 768 × 1024 | 954–1024 | reachable |
| 844 × 390 | 320–390 | reachable |
| 932 × 355 | 0–355 | outside rail |
| 1024 × 768 | 0–768 | reachable |
| 1280 × 800 | 0–800 | reachable |

Chromium controlled the live page with the local worker. Cache Storage contained only `mtp-offline-v1` with /offline.html and /offline.css. Offline reload showed the generic offline page. Reconnecting and choosing Try again reopened the keyboard set under the same guest ID. This exercises continuity of the account, not unsent answers. See [D02, D03, D08 and D09](../data/README.md) for interrupted work and timer evidence.

`packages/web/public/sw.js:11–48` uses the network for navigation and falls back on connection failure. It claims clients and removes older caches with its own prefix. No app shell or learner data is intentionally cached there. An already open tab can still be running old JavaScript. `lib/install.ts:24–55` distinguishes install prompts, standalone display and Apple instructions. The existing `packages/web/e2e/pwa.mjs:207–232` exercises offline behaviour. Check a real two-version transition before rollout, including a suspended tab with an outstanding answer, expired class access and sign-out elsewhere.

## Notation and audio

[Narrow rendering probe](notation.mjs) mounted all 411 teaching fragments using the real notation component at 320 × 568. Both engines produced 411 named SVGs, 91 with local horizontal scrolling, and a document width of 320. Labels being present is weaker than correct verbalisation. Twelve representative demonstration captures are in the [Chromium gallery](chromium-gallery.png) and [WebKit gallery](webkit-gallery.png). These purpose-built inspection columns use the app renderer and styles, without the surrounding lesson flow.

Visually checked the paired ties in G1-U1-L05, rests against the beat, the triplet including a rest in G2-U1-L05, ledger notes above bass and below treble, and the beam and dotted rest groups in 9/8. G4-U1-L05 shows a duplet over half a 6/8 bar. Alto and tenor centre C on the third and fourth lines respectively. G4-U3-L03 extends to the right in its scroll area, so only part of the scale is visible initially. The Grade 5 nonuplet shows three beams for the nine demisemiquavers occupying a crotchet. That example differs from M08, where semiquavers fill a minim.

The [Grade 4 passage](../marking/webkit-passage.png) shows both clefs, brace, flat signatures, ledger lines and bar alignment at narrow width. The marked chords are not all identified, even where the notes are visible (M06). The [signature editor](../marking/chromium-F5.png) and [clarinet example](../clarinet.png) illustrate visible signs, stem direction, pitch highlighting and the difference between a drawn answer and the action producing it. These examples were legible at capture size. They cannot rule out collisions at every register or a screen reader announcing the wrong thing. See [M01 and M06](../marking/README.md).

[Audio comparison](../audio.mjs) walked 411 teaching and demonstration fragments. Independently accumulated whole-note fractions, dot multipliers, tuplet ratios, rests and ties, and mapped letters, alterations and octaves to semitones. At the reference tempo of 84, 1,857 event starts (a chord counts once), 40 rests, 12 tuplet groups and 6 tied continuations yielded no difference in start, length or written-pitch arrays. This comparison begins from authored events. It cannot catch an incorrect source pitch shared by notation and audio, a missing instrument offset or an inaudible speaker.

<a id="a01"></a>

### A01 · P2 · Grade 5 clarinet playback leaves pitch convention unclear

Fixed teaching example, no seed or marked response. Open G5-U3-L05, [written A major example](../clarinet.png), press Listen and compare the caption with a tuner. A B♭ clarinet sounds a tone lower. Written A4 B4 C♯5 A4 should produce concert G4 A4 B4 G4 if demonstrating the instrument. Both browser probes scheduled the written frequencies 440, 493.88, 554.37, 440 Hz with target offsets 0, 0.714, 1.429 and 2.143 seconds. On recheck WebKit matched those offsets and Chromium scheduled the last three at 0.735, 1.449 and 2.163 seconds under load. The timed player articulates notes at 95% with a 150 ms minimum. The event comparison above precedes that envelope. The first concert note would be about 392 Hz. Written-pitch demonstration is valid if labelled. The single button gives no indication which is playing.

`content/lessons/G5-U3-L05.json:28–77`, `pages/LessonSteps.tsx:46–56,87–92,116–121`, `components/notation/layout.ts:714–750`, `lib/audio.ts:30–38,111–132`. Playback follows the fragment without a sounding transposition. Label written playback or provide explicit written and concert options. Verify a tuner reference for B♭, A and F examples where applicable, including octave boundaries, with one highlight per onset.

The existing passing test at `packages/web/e2e/g5.mjs:418–438` uses an AudioContext substitute and the later **Play all** demonstration, which already has a concert G major fragment in this lesson. Its transposition-ratio assertion calculates both sides from a constant A4. It never measures the earlier **Listen** control or compares those two lesson views. A useful new test would record both controls on one device and check their labels and frequencies against an independent written-to-concert pair.

Second click scheduled four further attacks. Chromium was running at scheduling. WebKit initially reported suspended and was running by 400 ms after interaction. The code cancels pending work and releases voices on replay and when hidden. This measures Web Audio scheduling only. Test acoustic output, mute switch, Bluetooth route changes, calls, locking, backgrounding, denied autoplay and repeated taps on hardware.

## Accessibility and hardware gate

Grade 1 and examination browser suites exercised narrow layouts, 200% text, reduced motion, dark mode, answer palettes and accessibility names. A passing automated check cannot establish reading order, colour contrast in every state or usability by a child. On a small iPhone, a wide notched phone and an iPad, repeat Safari and Home Screen separately. Record OS, device, commit and video. Collapse browser bars, rotate mid-question, type with the keyboard open, close it, drag and tap alternatives, use VoiceOver to read the score, edit and check an answer, return from a dialogue and reach every tab. Verify safe-area clearance, contrast and focus in both themes, saved work after force quit, old-worker upgrade and a slow or disconnected start. Repeat key controls with Android and desktop keyboard. Physical-device accessibility, performance on low-power hardware, live installation and real upgrade remain open.
