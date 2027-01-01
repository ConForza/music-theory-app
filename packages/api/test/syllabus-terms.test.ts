import { describe, expect, it } from "vitest";
import { effectiveScope, music } from "@mtp/curriculum";
import { generateItem, gradeItem, generatorTemplateIds } from "@mtp/engine";
import { outcomeTemplates } from "../src/prep-blueprint.ts";
import { createApp } from "../src/app.ts";
import { openDb } from "../src/db.ts";
import { Client, realCourse, register } from "./helpers.ts";

const course = realCourse();
const gradePlacement = [
  [2, "col"], [2, "ed"], [2, "D.S."], [2, "fp"], [2, "espress."], [2, "con moto"], [2, "volta brackets"],
  [3, "con forza"], [3, "marc."], [3, "sfz"], [3, "sost."],
  [4, "modéré"], [4, "pizz."], [4, "avec sourdines"], [4, "down bow"], [4, "lower mordent"],
  [5, "con spirito"], [5, "ad lib."], [5, "rfz"], [5, "m.d."], [5, "arpeggiation"], [5, "written-out appoggiatura"],
] as const;

describe("ABRSM terminology (C01)", () => {
  it.each(gradePlacement)("teaches %s's form %s by its prescribed grade", (grade, form) => {
    const lesson = music.SYLLABUS_TERM_LESSONS.find((l) => l.entries.some(([forms]) => forms.split("|").includes(form)));
    expect(lesson?.grade).toBe(grade);
  });

  it("gives every printed form teaching, an unassisted item and a review source", () => {
    const app = createApp({ db: openDb(":memory:"), course });
    const generatable = new Set(generatorTemplateIds(course.ix));
    for (const group of music.SYLLABUS_TERM_LESSONS) {
      const id = music.syllabusNodeId(group);
      const node = course.ix.nodeById.get(id)!;
      const lesson = course.lesson(id)!;
      const conceptId = music.syllabusConceptId(group);
      const templateId = music.syllabusTemplateId(group);
      const recallId = music.syllabusRecallTemplateId(group);
      const scope = effectiveScope(course.ix, node, node.exercises[0]!);
      expect(node.optional, id).toBe(false);
      expect(node.grade, id).toBe(group.grade);
      expect(node.conceptIds, id).toContain(conceptId);
      expect(lesson.demonstration.audio.playback).toBe("none");
      const text = JSON.stringify(lesson.explanation);
      const items = course.authoredItems(id).filter((item) => item.evidence === "independent");
      let itemIndex = 0;
      for (const [forms, meaning, mark] of group.entries) {
        if (mark) expect(lesson.explanation.some((block) => block.kind === "notation" && block.caption.includes(forms.split("|")[0]!))).toBe(true);
        for (const form of forms.split("|")) {
          const item = items[itemIndex++]!;
          expect(text, form).toContain(form);
          expect(item, form).toBeDefined();
          expect(item.templateId, form).toBe(templateId);
          expect(item.prompt.includes(form) || item.music?.textAlternative, form).toBeTruthy();
          if (mark) expect(item.music?.textAlternative, form).toBeTruthy();
          if (item.answer.kind !== "choice") throw new Error(`${form} is missing its choice answers`);
          for (const option of item.answer.options) {
            expect(gradeItem(course.ix, item, { kind: "choice", optionId: option.id }, scope).correct, form).toBe(option.label === meaning);
          }
        }
      }
      expect(items.length, id).toBe(itemIndex);
      expect(app.engagement.review.candidates(conceptId, new Set()), id).toEqual([]);
      expect(app.engagement.review.candidates(conceptId, new Set([id])), id).toEqual([
        expect.objectContaining({ templateId, nodeId: id }),
        expect.objectContaining({ templateId: recallId, nodeId: id }),
      ]);
      for (let seed = 1; seed <= 3; seed++) {
        const generated = generateItem(course.ix, templateId, seed, { scope }).item;
        expect(generated.evidence).toBe("independent");
        expect(generated.templateId).toBe(templateId);
        const recall = generateItem(course.ix, recallId, seed, { scope }).item;
        expect(recall.templateId).toBe(recallId);
        expect(recall.prompt).not.toBe(generated.prompt);
        if (recall.answer.kind !== "choice") throw new Error("Expected recall choices");
        for (const option of recall.answer.options) {
          expect(gradeItem(course.ix, recall, { kind: "choice", optionId: option.id }, scope).correct).toBe(option.id === "correct");
        }
      }
      for (const outcome of node.outcomeIds) {
        expect(outcomeTemplates(course, node.grade, outcome, generatable)).not.toContain(templateId);
        expect(outcomeTemplates(course, node.grade, outcome, generatable)).not.toContain(recallId);
      }
    }
  });

  it("keeps earlier saved completions and makes the new core lessons available on the path", async () => {
    const db = openDb(":memory:");
    const app = createApp({ db, course });
    const client = new Client(app);
    const { body: { user: { id: userId } } } = await register(client);
    for (const node of course.nodes.filter((n) => n.grade < 3 && !n.conceptIds.some((id) => id.startsWith("c.terms.syllabus-")))) {
      db.prepare("INSERT INTO lesson_progress (user_id,node_id,run,run_open,phase,content_version,curriculum_version,started_at,updated_at,completed_at,completed_content_version) VALUES (?,?,1,0,'questions',?,?,?,?,?,?)")
        .run(userId, node.id, node.contentVersion, course.version, "2026-01-01", "2026-01-01", "2026-01-01", node.contentVersion);
    }
    const { body } = await client.get("/api/progress");
    expect(body.nodes["G2-A"].state).toBe("completed");
    expect(body.nodes["G2-U5-L20"].state).toBe("available");
    expect(body.nodes["G2-U5-L21"].state).toBe("locked");
  });
});
