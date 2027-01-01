import { buildIndex, loadCurriculum } from "@mtp/curriculum";
import { describe, expect, it } from "vitest";
import { generateItem, gradeItem } from "../src/index.ts";

const ix = buildIndex(loadCurriculum().curriculum!);
const item = (id: string, seed: number) => generateItem(ix, id, seed).item;

describe("independent answers for the release audit seeds", () => {
  it("M01: G major uses a single sharp on F", () => {
    const q = item("t.g1.key-write", 0);
    const check = (pitches: string[]) => gradeItem(ix, q, { kind: "key-signature", accidentals: pitches.map((pitch) => ({ pitch })) });
    expect(check(["F#5"]).correct).toBe(true);
    for (const bad of [[], ["F5"], ["Fx5"], ["Fb5"], ["F#4"]]) expect(check(bad).correct).toBe(false);
  });

  it("M02: C major and A minor have no sharps or flats", () => {
    const q = item("t.g2.key-signature", 1);
    expect(q.answer.kind).toBe("key-signature");
    if (q.answer.kind !== "key-signature") throw new Error("expected signature task");
    for (const key of ["C major", "A minor"]) {
      const exercise = { ...q, answer: { ...q.answer, accepted: [key] } };
      expect(gradeItem(ix, exercise, { kind: "key-signature", accidentals: [] }).correct).toBe(true);
      for (const bad of [["F#5"], ["Bb4"], ["Bb4", "F#5"]]) {
        const verdict = gradeItem(ix, exercise, { kind: "key-signature", accidentals: bad.map((pitch) => ({ pitch })) });
        expect(verdict.correct).toBe(false);
        expect(verdict.reason).toContain("has no sharps or flats");
      }
    }
  });

  it("M03: descending D harmonic minor keeps C sharp and B flat", () => {
    const q = item("t.g2.scale-build-minor", 1);
    const check = (seventh: string, sixth: string) => gradeItem(ix, q, { kind: "pitch-sequence", pitches: ["D5", seventh, sixth, "A4", "G4", "F4", "E4", "D4"] });
    expect(check("C#5", "Bb4").correct).toBe(true);
    expect(check("C5", "Bb4")).toMatchObject({ correct: false, reason: expect.stringContaining("raise the 7th") });
    expect(check("C#5", "B4")).toMatchObject({ correct: false, reason: expect.stringContaining("6th stays") });
    expect(check("C5", "B4")).toMatchObject({ correct: false, reason: expect.stringMatching(/raise the 7th.*6th stays/) });
  });

  it("M04: D sharp and F natural are each one semitone from E", () => {
    const q = item("t.g4.enharmonic", 0);
    for (const pitch of ["Dx4", "Fb4"]) expect(gradeItem(ix, q, { kind: "pitch", pitch }).correct).toBe(true);
    for (const pitch of ["D#4", "F4"]) {
      expect(gradeItem(ix, q, { kind: "pitch", pitch })).toMatchObject({ correct: false, reason: expect.stringMatching(/\b1 semitone apart/) });
    }
  });

  it("M05: degree-name facts test all seven names and ordinal numbers in both directions", () => {
    const names = ["tonic", "supertonic", "mediant", "subdominant", "dominant", "submediant", "leading note"];
    const ordinals = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th"];
    const covered = new Set<string>();
    for (let seed = 0; seed < 512; seed++) {
      const q = item("t.g4.degree-name", seed);
      if (q.prompt.startsWith("In ")) continue;
      if (q.answer.kind !== "choice") throw new Error("expected a choice");
      const nameQuestion = /^Which technical name belongs to the (\w+) degree\?$/.exec(q.prompt);
      const degreeQuestion = /^Which degree of the scale is the (.+)\?$/.exec(q.prompt);
      if (!nameQuestion && !degreeQuestion) throw new Error(q.prompt);
      const degree = nameQuestion ? ordinals.indexOf(nameQuestion[1]!) : names.indexOf(degreeQuestion![1]!);
      const domain = nameQuestion ? names : ordinals;
      const correct = domain[degree];
      covered.add(`${nameQuestion ? "name" : "number"}-${degree}`);
      expect(q.answer.options.map((o) => o.label.toLowerCase())).toContain(correct);
      for (const o of q.answer.options) {
        expect(domain).toContain(o.label.toLowerCase());
        expect(gradeItem(ix, q, { kind: "choice", optionId: o.id }).correct).toBe(o.label.toLowerCase() === correct);
      }
    }
    expect(covered.size).toBe(14);
  });

  it("M06: Chord A is the dominant of D flat and the score labels each bar once", () => {
    const q = item("t.g4.chord-passage-pick", 0);
    expect(gradeItem(ix, q, { kind: "choice", optionId: "A" }).correct).toBe(true);
    expect(gradeItem(ix, q, { kind: "choice", optionId: "D" }).correct).toBe(false);
    for (const [seed, template, labels] of [
      [0, "t.g4.chord-passage-pick", "ABCD"],
      [0, "t.g4.chord-in-passage", "ABC"],
    ] as const) {
      const { score } = item(template, seed);
      for (const [bar, label] of [...labels].entries()) {
        const events = score!.staves.flatMap((s) => s.music.measures[bar]!.events!);
        expect(events.flatMap((e) => "label" in e && e.label ? [e.label] : [])).toEqual([label]);
        expect(score!.textAlternative.match(new RegExp(`chord marked ${label}\\b`, "gi"))).toHaveLength(1);
      }
    }
  });
});
