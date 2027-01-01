import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildIndex, loadCurriculum } from "@mtp/curriculum";
import { canonicalResponse, generateItem, gradeItem, inputFor, type ItemInput, type LearnerResponse } from "@mtp/engine";
import { AnswerInput } from "../components/exercise/AnswerInput";
import { resolveWritten, StaveEditor, toWritten, type Written } from "../components/exercise/StaveEditor";
import { layoutFragment } from "../components/notation/layout";
import { music } from "../lib/music";

afterEach(cleanup);

function Harness({ input, onValue }: { input: ItemInput; onValue: (r: LearnerResponse | null) => void }) {
  const [v, setV] = useState<LearnerResponse | null>(null);
  return <AnswerInput input={input} value={v} onChange={(r) => { setV(r); onValue(r); }} disabled={false} />;
}

describe("answer inputs keep partial choices (regression)", () => {
  it("interval: quality first, then number", async () => {
    const user = userEvent.setup();
    let last: LearnerResponse | null = null;
    render(<Harness input={{ kind: "interval-name", maxNumber: 8, qualities: ["m", "M", "P"], compound: false }} onValue={(r) => (last = r)} />);
    await user.click(screen.getByLabelText("major"));
    expect(last).toBeNull();
    await user.click(screen.getByLabelText("7th"));
    expect(last).toEqual({ kind: "interval-name", number: 7, quality: "M" });
  });
  it("chord: numeral first, then position", async () => {
    const user = userEvent.setup();
    let last: LearnerResponse | null = null;
    render(<Harness input={{ kind: "chord-name", romans: ["I", "IV", "V"], inversions: ["a", "b", "c"] }} onValue={(r) => (last = r)} />);
    await user.click(screen.getByLabelText("IV"));
    await user.click(screen.getByLabelText(/^b —/));
    expect(last).toEqual({ kind: "chord-name", roman: "IV", inversion: "b" });
  });
  it("note name: letter, accidental and octave make one spelt pitch", async () => {
    const user = userEvent.setup();
    let last: LearnerResponse | null = null;
    render(<Harness input={{ kind: "note-name", accidentals: true, doubleAccidentals: false, octave: { min: 2, max: 6 } }} onValue={(r) => (last = r)} />);
    await user.click(screen.getByLabelText("F"));
    await user.click(screen.getByLabelText("sharp"));
    await user.click(screen.getByRole("button", { name: "Octave up" }));
    expect(last).toEqual({ kind: "pitch", pitch: "F#5" });
  });
});

describe("stave writing is read like real notation", () => {
  it.each([
    ["t.g4.chord-build", 158393],
    ["t.g5.chord-build", 110879],
  ] as const)("writes the double-sharp in a %s chord using the stave controls", async (template, seed) => {
    const user = userEvent.setup();
    const index = buildIndex(loadCurriculum().curriculum!);
    const { item } = generateItem(index, template, seed);
    const input = inputFor(index, item);
    const expected = canonicalResponse(index, item);
    if (input.kind !== "chord-builder" || expected.kind !== "chord-notes") throw new Error("Expected a chord");
    expect(expected.pitches).toContain("Fx4");

    let result: LearnerResponse | null = null;
    render(<Harness input={input} onValue={(r) => (result = r)} />);
    const slider = screen.getByRole("slider");
    const up = screen.getByRole("button", { name: "Move the shadow note up" });
    const down = screen.getByRole("button", { name: "Move the shadow note down" });
    const add = screen.getByRole("button", { name: "Add / remove note" });
    for (const pitch of expected.pitches) {
      const note = music.parsePitch(pitch);
      const position = music.staffPosition(input.clef, note);
      const distance = position - Number(slider.getAttribute("aria-valuenow"));
      for (let i = 0; i < Math.abs(distance); i++) await user.click(distance > 0 ? up : down);
      await user.click(add);
      await user.click(screen.getByRole("radio", { name: note.alter === 2 ? "double sharp" : "sharp" }));
    }
    expect(result).toEqual(expected);
    expect(gradeItem(index, item, result).correct).toBe(true);
  });

  it("an unsigned note after an accidental in the bar keeps it; a natural cancels it", () => {
    const w: Written[] = [{ pos: 1, sign: "#" }, { pos: 1, sign: "none" }, { pos: 1, sign: "" }];
    expect(resolveWritten("treble", undefined, w).map(music.formatPitch)).toEqual(["F#4", "F#4", "F4"]);
    expect(resolveWritten("treble", "G major", [{ pos: 1, sign: "none" }]).map(music.formatPitch)).toEqual(["F#4"]);
    expect(toWritten("treble", "G major", [music.parsePitch("F#4"), music.parsePitch("F4")])).toEqual([{ pos: 1, sign: "none" }, { pos: 1, sign: "" }]);
  });
  it("typed key signature becomes the written accidentals in order", async () => {
    const user = userEvent.setup();
    let last: LearnerResponse | null = null;
    render(<Harness input={{ kind: "key-signature-writer", clef: "bass", maxAccidentals: 7 }} onValue={(r) => (last = r)} />);
    await user.click(screen.getByText("Type the notes instead"));
    await user.type(screen.getByRole("textbox"), "F#3 C#3");
    await user.click(screen.getByRole("button", { name: "Write these notes" }));
    expect(last).toEqual({ kind: "key-signature", accidentals: [{ pitch: "F#3" }, { pitch: "C#3" }] });
  });
  it.each([["treble", "F5"], ["bass", "F3"]] as const)("M01: a %s signature requires a deliberate single sign", async (clef, note) => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    render(<Harness input={{ kind: "key-signature-writer", clef, maxAccidentals: 7 }} onValue={onValue} />);
    expect(screen.queryByRole("radio", { name: /natural|double|no accidental/i })).toBeNull();
    await user.click(screen.getByText("Type the notes instead"));
    const textbox = screen.getByRole("textbox");
    const write = screen.getByRole("button", { name: "Write these notes" });
    for (const bad of [note, note.replace("F", "F♮"), note.replace("F", "Fx"), note.replace("F", "Fbb"), "F#9"]) {
      await user.clear(textbox);
      await user.type(textbox, bad);
      await user.click(write);
      expect(screen.getByRole("alert")).toHaveTextContent("single sharps or flats");
      expect(onValue).toHaveBeenLastCalledWith(null);
    }
    await user.clear(textbox);
    expect(write).toBeDisabled();
    await user.type(textbox, note.replace("F", "F♯"));
    await user.click(write);
    expect(onValue).toHaveBeenLastCalledWith({ kind: "key-signature", accidentals: [{ pitch: note.replace("F", "F#") }] });
    await user.click(screen.getByRole("button", { name: "No sharps or flats" }));
    expect(onValue).toHaveBeenLastCalledWith({ kind: "key-signature", accidentals: [] });
  });

  it("per-note marks land on the note they refer to (given notes included)", () => {
    const { container } = render(
      <StaveEditor clef="bass" mode="sequence" given={["D3"]} value={[{ pos: 3, sign: "none" }, { pos: 5, sign: "#" }]} onChange={() => undefined} maxLedgerLines={1} accidentals doubleAccidentals={false} label="test" marks={[{ index: 0, ok: true }, { index: 1, ok: true }, { index: 2, ok: false }]} disabled />,
    );
    const marks = [...container.querySelectorAll(".n-mark")].map((m) => m.textContent);
    expect(marks).toEqual(["✓", "✓", "✗"]);
    expect(container.querySelectorAll("g.is-wrong").length).toBe(1);
  });
});

describe("notation layout", () => {
  it("prints accidentals from bar state and key signature, beams by the beat, and counts noteheads", () => {
    const l = layoutFragment({
      presentation: "stave", clef: "treble", key: "G major", showKeySignature: true, timeSignature: "2/4", textAlternative: "x",
      measures: [{ events: [
        { kind: "note", pitch: "F4", writtenAccidental: "natural", duration: { value: "quaver", dots: 0 }, beam: "begin" },
        { kind: "note", pitch: "F4", duration: { value: "quaver", dots: 0 }, beam: "end" },
        { kind: "note", pitch: "F#4", duration: { value: "crotchet", dots: 0 } },
      ] }],
    } as never);
    const signs = l.events.map((e) => e.glyphs.filter((g) => ["", "", ""].includes(g.ch)).length);
    expect(signs).toEqual([1, 0, 1]); // natural, carried, sharp restored
    expect(l.events[0]!.paths.some((p) => p.cls === "n-beam")).toBe(true);
    expect(l.events.flatMap((e) => e.noteIndex)).toEqual([0, 1, 2]);
    expect(l.fixed.glyphs.filter((g) => g.ch === "")).toHaveLength(1); // one sharp in the key signature
  });
});

describe("review fixes (R3, R5, R6, R7, R8)", () => {
  it("R3: a chord is read with no hidden key signature: unsigned D–F–A is submitted as written", async () => {
    const user = userEvent.setup();
    let last: LearnerResponse | null = null;
    render(<Harness input={{ kind: "chord-builder", clef: "treble", key: "D major", maxLedgerLines: 2, minNotes: 3, maxNotes: 4, doubleAccidentals: false }} onValue={(r) => (last = r)} />);
    await user.click(screen.getByText("Type the notes instead"));
    await user.type(screen.getByRole("textbox"), "D4 F4 A4");
    await user.click(screen.getByRole("button", { name: "Write these notes" }));
    expect(last).toEqual({ kind: "chord-notes", pitches: ["D4", "F4", "A4"] });
    await user.clear(screen.getByRole("textbox"));
    await user.type(screen.getByRole("textbox"), "D4 F#4 A4");
    await user.click(screen.getByRole("button", { name: "Write these notes" }));
    expect(last).toEqual({ kind: "chord-notes", pitches: ["D4", "F#4", "A4"] });
  });
  it("R5: the empty equivalent-value builder does not reveal the length to match", () => {
    render(<Harness input={{ kind: "rhythm-builder", mode: "equivalent-value", timeSignature: null, bars: 1, given: [], values: ["semibreve", "minim", "crotchet"], maxDots: 1, rests: true, ties: true, tuplets: [] }} onValue={() => undefined} />);
    expect(document.querySelector(".bar-meter")!.textContent).not.toMatch(/semibreve|minim|crotchet|needed/i);
  });
  it("R6: in questions, playable notes are labelled by stave position, never by pitch name", async () => {
    const { Notation } = await import("../components/notation/Notation");
    const f = { presentation: "stave", clef: "treble", showKeySignature: false, textAlternative: "x", measures: [{ events: [{ kind: "note", pitch: "D5", duration: { value: "semibreve", dots: 0 } }] }] } as never;
    render(<Notation fragment={f} labels="positions" onActivate={() => undefined} />);
    const btn = screen.getByRole("button", { name: /^Play / });
    expect(btn.getAttribute("aria-label")).toBe("Play semibreve on the 4th line");
    cleanup();
    render(<Notation fragment={f} onActivate={() => undefined} />);
    expect(screen.getByRole("button", { name: /^Play / }).getAttribute("aria-label")).toMatch(/D5/);
  });
  it("an octave sign sounds the notes one octave away without moving them on the stave (8va +12, 8vb -12 semitones)", async () => {
    const { playbackEvents } = await import("../components/notation/layout");
    const frag = (shift?: 1 | -1) => ({ clef: "treble", textAlternative: "x", ...(shift ? { octaveShift: shift } : {}), measures: [{ events: [{ kind: "note", pitch: "C5", duration: { value: "semibreve", dots: 0 } }] }] }) as never;
    const base = playbackEvents(frag())[0]!.semis[0]!;
    expect(playbackEvents(frag(1))[0]!.semis[0]).toBe(base + 12);
    expect(playbackEvents(frag(-1))[0]!.semis[0]).toBe(base - 12);
    expect(playbackEvents(frag(1))[0]!.pitches).toEqual(["C5"]);
  });
  it("R8: a note tied over the bar-line sounds once, for the combined length", async () => {
    const { playbackEvents } = await import("../components/notation/layout");
    const evs = playbackEvents({ clef: "treble", timeSignature: "2/4", textAlternative: "x", measures: [
      { events: [{ kind: "note", pitch: "D4", duration: { value: "crotchet", dots: 0 } }, { kind: "note", pitch: "C4", duration: { value: "crotchet", dots: 0 }, tieToNext: true }] },
      { voices: [
        { id: "a", events: [{ kind: "note", pitch: "C4", duration: { value: "crotchet", dots: 0 } }, { kind: "note", pitch: "E4", duration: { value: "crotchet", dots: 0 } }] },
        { id: "b", events: [{ kind: "rest", duration: { value: "minim", dots: 0 } }] },
      ] },
    ] } as never, 60);
    expect(evs.map((e) => e.pitches.join())).toEqual(["D4", "C4", "E4"]);
    expect(evs[1]!.dur).toBeCloseTo(2);
  });
});

describe("R7: every scheduled note stays cancellable", () => {
  it("stopAll stops all notes of a long phrase, including those past the voice limit", async () => {
    const stops: Array<{ start: number; stop: number }> = [];
    class Param { setValueAtTime() {} exponentialRampToValueAtTime() {} setTargetAtTime() {} cancelScheduledValues() {} value = 0; }
    class Node { connect(n: unknown) { return n; } }
    class Osc extends Node { type = ""; frequency = new Param(); rec = { start: 0, stop: Infinity }; start(t: number) { this.rec.start = t; stops.push(this.rec); } stop(t: number) { this.rec.stop = t; } }
    class Ctx { currentTime = 0; state = "running"; destination = {}; resume() {} createGain() { return Object.assign(new Node(), { gain: new Param() }); } createOscillator() { return new Osc(); } }
    (window as unknown as { AudioContext: unknown }).AudioContext = Ctx;
    const audio = await import("../lib/audio");
    audio.setSoundEnabled(true);
    audio.playTimed(Array.from({ length: 20 }, (_, i) => ({ at: i * 0.1, dur: 2, semis: [48 + i], id: String(i) })));
    audio.stopAll();
    expect(stops.length).toBe(60);
    // Every oscillator, including the 13th–20th notes scheduled in the future, now stops within 0.2s of "now" (0).
    expect(stops.every((s) => s.stop <= 0.2 + 1e-9)).toBe(true);
  });
});

describe("R11: practice generation recovers after a failed attempt", () => {
  it("503 generation_failed → Try again → 200 shows the question and removes the error", async () => {
    const { startApi, renderApp } = await import("./harness");
    startApi();
    await fetch("/api/auth/guest", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    await fetch("/api/me/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ onboarded: true, experience: "new" }) });
    const real = globalThis.fetch;
    let failed = false;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (!failed && String(input).includes("/api/practice/generate")) {
        failed = true;
        return new Response(JSON.stringify({ error: { code: "generation_failed", message: "We couldn't make that question just now. Try another one." } }), { status: 503 });
      }
      return real(input, init);
    }) as typeof fetch;
    const user = userEvent.setup();
    renderApp("/practice/more/t.g1.note-read");
    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't make that question/);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { level: 1, name: /Name this note/ })).toBeInTheDocument();
    expect(screen.queryByText(/couldn't make that question/)).toBeNull();
    globalThis.fetch = real;
  });
});

describe("the answer stave honours the key of an interval question (review of PR #16, P2)", () => {
  const input = (keyOnStave: boolean): ItemInput => ({ kind: "staff-position", clef: "treble", maxLedgerLines: 2, accidentals: true, doubleAccidentals: false, key: "A major", shown: ["D4"], ...(keyOnStave ? { keyOnStave: true } : {}) });
  async function place(keyOnStave: boolean) {
    const user = userEvent.setup();
    let last: LearnerResponse | null = null;
    render(<Harness input={input(keyOnStave)} onValue={(r) => (last = r)} />);
    const pitch = () => (last as { pitch: string } | null)?.pitch ?? "";
    await user.click(screen.getByRole("button", { name: "Move note up" }));
    // walk up to a letter that A major sharpens (F, C or G)
    for (let i = 0; i < 8 && !/^[FCG]/.test(pitch()); i++) await user.click(screen.getByRole("button", { name: "Move note up" }));
    expect(pitch()).toMatch(/^[FCG]/);
    return { user, pitch };
  }
  it("with the key on the stave an unsigned note takes the signature's sharp, and a natural sign cancels it", async () => {
    const { user, pitch } = await place(true);
    expect(pitch(), "no sign written: the signature supplies the sharp").toMatch(/^[FCG]#\d$/);
    await user.click(screen.getByLabelText("natural (no sharp or flat)"));
    expect(pitch(), "a written natural cancels it").toMatch(/^[FCG]\d$/);
    await user.click(screen.getByLabelText("sharp"));
    expect(pitch(), "an explicit sharp on a sharpened letter is still that sharp").toMatch(/^[FCG]#\d$/);
  });
  it("without the flag, a question with a given note keeps its unsigned answer stave (earlier grades are unchanged)", async () => {
    const { pitch } = await place(false);
    expect(pitch(), "unsigned notes are naturals there").toMatch(/^[FCG]\d$/);
  });
});

