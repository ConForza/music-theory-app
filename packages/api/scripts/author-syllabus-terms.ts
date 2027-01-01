/** Generate the original, versioned ABRSM terminology lessons and the review pool from the same grade index. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { music, type Concept, type ExerciseTemplate, type GradeWorld, type LessonContent, type PathNode } from "@mtp/curriculum";
import { fixedSyllabusQuestion } from "../../engine/src/generate/syllabus-terms.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../../content");
const read = <T>(file: string): T => JSON.parse(readFileSync(join(root, file), "utf8")) as T;
const stale: string[] = [];
const check = process.argv.includes("--check");
function put(file: string, text: string) {
  const path = join(root, file);
  if (existsSync(path) && readFileSync(path, "utf8") === text) return;
  if (check) stale.push(file);
  else writeFileSync(path, text);
}
const write = (file: string, value: unknown) => put(file, JSON.stringify(value, null, 2) + "\n");
const outcomes = { 2: "abrsm2020.g2.13", 3: "abrsm2020.g3.12", 4: "abrsm2020.g4.16", 5: "abrsm2020.g5.12" };
const prerequisites = { 2: "c.terms.g2-signs", 3: "c.terms.g3", 4: "c.terms.g4", 5: "c.terms.g5" };
const grades = [2, 3, 4, 5] as const;
const isNewNode = (node: PathNode) => node.exercises.some(({ templateId }) => templateId.startsWith(`t.g${node.id[1]}.syllabus-`));

function outcomesFor({ grade, topic }: music.SyllabusTermLesson) {
  if (topic === "ornaments") return ["abrsm2020.g4.17"];
  if (topic === "written-ornaments") return ["abrsm2020.g5.13"];
  if (topic === "strings") return [outcomes[grade], "abrsm2020.g4.18"];
  return [outcomes[grade]];
}

for (const grade of grades) {
  const pathFile = `path/grade-${grade}.json`;
  const world = read<GradeWorld>(pathFile);
  const conceptsFile = `concepts/grade-${grade}.json`;
  const concepts = read<{ concepts: Concept[] }>(conceptsFile);
  const templatesFile = `exercises/templates/grade-${grade}.json`;
  const templates = read<{ templates: ExerciseTemplate[] }>(templatesFile);
  const nodes: PathNode[] = [];
  for (const lesson of music.SYLLABUS_TERM_LESSONS.filter((lesson) => lesson.grade === grade)) {
    const nodeId = music.syllabusNodeId(lesson);
    const contentFile = `lessons/${nodeId}.json`;
    const conceptId = music.syllabusConceptId(lesson);
    const templateId = music.syllabusTemplateId(lesson);
    const recallId = music.syllabusRecallTemplateId(lesson);
    const outcomeIds = outcomesFor(lesson);
    const objective = `Explain the markings in “${lesson.title}” and apply them in a musical part.`;
    const bindings = [templateId, recallId].map((templateId) => ({ templateId, conceptIds: [conceptId], scope: {} }));
    const entries = lesson.entries.map(([forms, instruction, mark, note]) => ({
      forms: forms.split("|"), instruction, mark, note,
      text: `${forms.split("|").join(" / ")} means ${instruction}.${note ? ` ${note}` : ""}`,
    }));
    const independent = entries.flatMap(({ forms }, entry) => forms.map((_, form) => fixedSyllabusQuestion(lesson, nodeId, entry, form)));
    const figures = entries.filter(({ mark }) => mark);
    if (!figures.length) figures.push(entries[0]!);
    const demonstration = figures[0]!;
    const musicExample = music.syllabusExample(demonstration.forms[0]!, demonstration.mark);

    concepts.concepts = [...concepts.concepts.filter((concept) => concept.id !== conceptId), {
      id: conceptId, grade, domain: "terms", title: lesson.title, summary: objective,
      prerequisiteIds: [prerequisites[grade]], rulesetIds: ["rules.vocabulary.terms"], status: "core", outcomeIds,
    }];
    const template: ExerciseTemplate = {
      id: templateId, version: 1, familyId: "fam.choice", grade, mode: "apply-in-context", teachingAndReviewOnly: true,
      outcomeIds, conceptIds: [conceptId], promptPattern: "Read a printed marking or recognise the written-out ornament.",
      scope: {}, acceptance: { spellingSensitive: false, octaveSensitive: false, enharmonicPolicy: "not-applicable", multipleValidAnswers: false, alternativesNote: "Equivalent spellings and meanings are shown together." },
      ambiguityChecks: ["Each alternative gives a different instruction. Where usage varies, the question uses a printed context or a meaning that covers the accepted usages."],
      hints: ["Read the complete marking and notice which notes it refers to."], extraMistakeCategories: [], difficulty: 2,
      qa: { status: "draft", reviewRequirements: ["A music teacher reviews the signs, meanings and acceptable equivalent glosses."], reviewedBy: null },
    };
    templates.templates = [...templates.templates.filter((existing) => existing.id !== templateId && existing.id !== recallId),
      template, { ...template, id: recallId, promptPattern: "Recall a marking from its meaning or a written-out ornament from its name." }];
    nodes.push({
      id: nodeId, unitId: `G${grade}-U5`, type: "lesson", title: lesson.title, objective, conceptIds: [conceptId], outcomeIds,
      reviewOutcomeIds: [], exercises: bindings, optional: false, estimatedMinutes: Math.max(5, Math.ceil(independent.length / 2) + 2),
      contentVersion: 1, contentStatus: "draft", contentRef: contentFile, bookSectionIds: [],
    });

    const content: LessonContent = {
      schemaVersion: 1, id: `lc.${nodeId}`, lessonId: nodeId, contentVersion: 1, locale: "en-GB",
      objective: { statement: objective, successCriteria: ["I can recognise each marking as it is printed.", "I can explain its meaning in my own words.", "I can use the marking to decide what the player should do."] },
      explanation: [
        { kind: "text", text: entries.slice(0, Math.ceil(entries.length / 2)).map((entry) => entry.text).join(" ") },
        { kind: "text", text: entries.slice(Math.ceil(entries.length / 2)).map((entry) => entry.text).join(" ") },
        ...figures.flatMap((entry) => entry.forms.map((form) => ({
          kind: "notation" as const, music: music.syllabusExample(form, entry.mark), caption: entry.text,
        }))),
        { kind: "tip", text: "Read the whole marking, then say which action changes. Look at where the marking starts and stops in the part." },
      ],
      demonstration: { widget: "staff", music: musicExample, steps: ["Find the printed direction or sign.", demonstration.text, "Say what the player changes, and locate the notes affected."], audio: { playback: "none", optional: true }, textAlternative: musicExample.textAlternative },
      guided: [0, 1, 2].map((entry) => {
        const question = fixedSyllabusQuestion(lesson, nodeId, entry, 0, true);
        return { ...question, prompt: `Apply the rule you just learned. ${question.prompt}` };
      }),
      independent,
      recap: ["Locate the complete marking, including any abbreviation.", "Explain its effect before choosing an answer.", "Use the same reading steps when the marking reappears in Review."],
      spacedReview: [{ templateId, afterDays: 1 }, { templateId: recallId, afterDays: 4 }, { templateId, afterDays: 10 }],
      mastery: { conceptIds: [conceptId], countsAsEvidence: "independent-steps-only", completion: "Complete the independent questions to finish this lesson." },
      provenance: { authoredBy: "Music Theory Path editorial work", originality: "original", bookSectionIds: [], outcomeIds, notes: "Original definitions, examples and retrieval questions for ABRSM Music Theory Qualification Specification (April 2023), printed pages 17–18. Individual entries await teacher approval." },
    };
    write(contentFile, content);
  }
  world.nodes = world.nodes.filter((node) => !isNewNode(node));
  const before = world.nodes.findIndex((node) => node.id === `G${grade}-U5-P1`);
  if (before === -1) throw new Error(`Grade ${grade} unit practice is missing`);
  world.nodes.splice(before, 0, ...nodes);
  write(pathFile, world);
  write(conceptsFile, concepts);
  write(templatesFile, templates);
}

// Give the teacher exact links to the same fixed and generated questions the app serves.
const indexHeading = [
  "# ABRSM terminology and signs review index",
  "",
  "These original lessons and questions follow the Grades 2–5 columns in the April 2023 qualification specification, printed pp. 17–18. Each form has a fixed independent question. Review offers both reading a marking and recalling its written form or pattern after the lesson is complete. Signed teacher approval is outstanding. [ABRSM specification](https://www.abrsm.org/sites/default/files/2023-09/Music%20Theory%20Qual%20Spec%20April%202023%20%5B2023%20rebrand%5D.pdf)",
  "",
  "British usage in the course includes *stave* (*staff*), *crotchet* (*quarter note*), *minim* (*half note*), *quaver* (*eighth note*) and *semibreve* (*whole note*). Equivalent English meanings share an option when a direction permits more than one gloss. This material uses selection questions.",
  "",
  "The Grade 4 terminology requirement for *alla breve* is already covered by the Grade 2 printed-sign lesson. The Grade 5 written-out ornament entries give separate examples for the six ornaments taught in Grade 4.",
];
for (const grade of grades) {
  indexHeading.push("", `## Grade ${grade}`, "", "| Forms | Meaning or action | Lesson | Independent items | Spaced recall |", "|---|---|---|---|---|");
  for (const lesson of music.SYLLABUS_TERM_LESSONS.filter((lesson) => lesson.grade === grade)) {
    const nodeId = music.syllabusNodeId(lesson);
    for (const [entry, [forms, meaning, , note]] of lesson.entries.entries()) {
      const printed = forms.split("|");
      const items = printed.map((_, form) => `\`${fixedSyllabusQuestion(lesson, nodeId, entry, form).id}\``).join(", ");
      indexHeading.push(`| ${printed.join(" / ")} | ${meaning}.${note ? ` ${note}` : ""} | [${nodeId}](../../content/lessons/${nodeId}.json) | ${items} | \`${music.syllabusTemplateId(lesson)}\`, \`${music.syllabusRecallTemplateId(lesson)}\` |`);
    }
  }
}
put("../docs/release/ABRSM_TERMINOLOGY_REVIEW.md", indexHeading.join("\n") + "\n");
if (stale.length) {
  console.error(`Regenerate syllabus terminology with npm run author:syllabus-terms -w @mtp/api. Out of date: ${stale.join(", ")}`);
  process.exitCode = 1;
}
