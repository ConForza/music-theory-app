import { buildIndex, loadCurriculum, music } from "@mtp/curriculum";
import { describe, expect, it } from "vitest";
import { canonicalResponse, generateItem, gradeItem } from "../src/index.ts";

const ix = buildIndex(loadCurriculum().curriculum!);
const generate = (id: string, seed: number) => generateItem(ix, id, seed).item;

describe("audited curriculum changes", () => {
  it("M07: F may occur twice before the final F an octave higher", () => {
    const item = generate("t.g4.chromatic-scale", 0);
    const pitches = ["F4", "F#4", "G4", "G#4", "A4", "A#4", "B4", "C5", "C#5", "D5", "D#5", "E5", "F5"];
    expect(item.prompt).toContain("first twelve notes");
    expect(gradeItem(ix, item, { kind: "pitch-sequence", pitches }).correct).toBe(true);
    expect(gradeItem(ix, item, { kind: "pitch-sequence", pitches: pitches.map((p) => p === "F#4" ? "F4" : p) }).correct).toBe(false);
  });

  it("M08: nine semiquavers in the time of a minim replace eight ordinary semiquavers", () => {
    const item = generate("t.g5.division-write", 0);
    expect(item.hints[0]).toContain("time of one minim");
    if (item.answer.kind !== "rhythm") throw new Error("expected a rhythm answer");
    const bars = item.answer.accepted[0]!;
    const tuplet = bars[0]!.events?.find((e) => e.kind === "tuplet");
    expect(tuplet).toMatchObject({ actual: 9, normal: 8 });
    const answer = canonicalResponse(ix, item);
    expect(gradeItem(ix, item, answer).correct).toBe(true);
    if (answer.kind !== "rhythm") throw new Error("expected a rhythm response");
    const short = answer.measures.map((m) => ({ ...m, events: m.events.map((e) => e.kind === "tuplet" ? { ...e, normal: 4 } : e) }));
    expect(gradeItem(ix, item, { ...answer, measures: short }).correct).toBe(false);
  });

  it("C02: a shown short bar has an upbeat and a full bar does not", () => {
    const outcomes = new Set<string>();
    for (let seed = 0; seed < 256; seed++) {
      const item = generate("t.g3.upbeat-facts", seed);
      const signature = music.parseTimeSignature(item.music!.timeSignature!);
      const full = signature.top * 8 / signature.bottom;
      const opening = item.music!.measures[0]!.events!.length;
      const expected = item.prompt.startsWith("Does") ? opening < full ? "yes" : "no" : String(full - opening);
      if (item.answer.kind !== "choice") throw new Error("expected a choice");
      for (const option of item.answer.options) {
        expect(gradeItem(ix, item, { kind: "choice", optionId: option.id }).correct).toBe(option.id === expected);
      }
      outcomes.add(`${item.music!.timeSignature}:${expected}`);
    }
    expect(outcomes).toContain("6/8:5");
    expect(outcomes).toContain("4/4:no");
  });

  it("C04: the first hint guides the specific minor task", () => {
    const third = generate("t.g2.minor-facts", 5);
    expect(third.hints[0]).toMatch(/middle note.*triad/);
    const raised = generate("t.g2.minor-facts", 4);
    expect(raised.hints[0]).toMatch(/note leads into it/);
    expect(raised.hints[0]).not.toMatch(/7th|seventh/i);
  });
});
