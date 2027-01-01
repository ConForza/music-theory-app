import { music, type ExerciseItem } from "@mtp/curriculum";
import type { Draft, Gen } from "./families.ts";

type Lesson = music.SyllabusTermLesson;
const lessonsByTemplate = new Map(music.SYLLABUS_TERM_LESSONS.map((lesson) => [music.syllabusTemplateId(lesson), lesson]));
export const syllabusLessonForTemplate = (id: string) => lessonsByTemplate.get(id);

const neutralDistractors = [
  "use a different fingering for the same notes",
  "change to a different clef",
  "transpose the whole part a tone lower",
] as const;

const phraseOf: Record<string, string> = {
  con: "con moto", col: "col basso", e: "allegro e vivace", ed: "allegro ed espressivo",
  ma: "allegro ma non troppo", senza: "senza accompagnamento", meno: "meno mosso", più: "più mosso",
  prima: "come prima", primo: "tempo primo",
};

export function syllabusQuestion(lesson: Lesson, entryIndex: number, formIndex: number, variant = 0): Draft {
  const [forms, meaning, mark, note] = lesson.entries[entryIndex]!;
  const form = forms.split("|")[formIndex]!;
  const writtenOrnament = mark?.startsWith("written-");
  const phrase = phraseOf[form];
  const musicExample = music.syllabusExample(phrase ?? form, mark, variant);
  const instructions = lesson.topic === "strings" ? "in this string part"
    : lesson.topic === "piano" ? "in this piano part" : "in this part";
  const prompt = writtenOrnament ? "Which ornament is written out at the start of this bar?"
    : mark ? `What does the marking ${instructions} tell the player?`
      : phrase ? `In “${phrase}”, what does “${form}” mean?`
        : variant ? `The player sees “${form}” in this part. What should they do?`
          : `Read “${form}” ${instructions}. What does it mean?`;
  const otherOrnaments = ["a trill", "an upper turn", "an upper mordent", "a lower mordent", "an acciaccatura", "an appoggiatura"];
  const linking = ["with", "and", "but", "without", "less", "more"];
  const wrong = linking.includes(meaning) ? linking.filter((word) => word !== meaning).slice(0, 3) : writtenOrnament
    ? otherOrnaments.filter((option) => option !== meaning).slice(0, 3)
    : neutralDistractors;
  const options = [{ id: "correct", label: meaning }, ...wrong.map((label, index) => ({ id: `other-${index + 1}`, label }))];
  const shift = (entryIndex + formIndex + variant) % options.length;
  const feedback = `${form}: ${meaning}.${note ? ` ${note}` : ""}`;
  return {
    prompt,
    music: musicExample,
    answer: { kind: "choice", options: [...options.slice(shift), ...options.slice(0, shift)], correctOptionIds: ["correct"], diagnoses: Object.fromEntries(wrong.map((_, index) => [`other-${index + 1}`, { category: "wrong-category", reason: "Look at the sign and where it appears, then decide which action it changes." }])) },
    hints: [mark ? "Check where the mark appears and which notes or bars it applies to." : "Think about what the player would change when following the direction."],
    correct: feedback,
  };
}

export function fixedSyllabusQuestion(lesson: Lesson, nodeId: string, entry: number, form: number, guided = false): ExerciseItem {
  const item = syllabusQuestion(lesson, entry, form, guided ? 1 : 0);
  return {
    id: `i.${nodeId.toLowerCase()}.${guided ? "guided" : "recall"}-${entry + 1}-${form + 1}`,
    templateId: music.syllabusTemplateId(lesson), templateVersion: 1, seed: null, evidence: guided ? "learning" : "independent",
    prompt: item.prompt, ...(item.music ? { music: item.music } : {}), answer: item.answer,
    hints: item.hints!,
    feedback: { correct: item.correct!, mistakes: { "wrong-category": "Look again at the type of marking and what it changes." }, fallback: item.correct! },
  };
}

export const SYLLABUS_TERM_GENERATORS: Record<string, Gen> = Object.fromEntries(
  music.SYLLABUS_TERM_LESSONS.map((lesson) => [
    music.syllabusTemplateId(lesson),
    (({ rng }) => {
      const entry = rng.int(0, lesson.entries.length - 1);
      const forms = lesson.entries[entry]![0].split("|");
      return syllabusQuestion(lesson, entry, rng.int(0, forms.length - 1), rng.int(1, 4));
    }) satisfies Gen,
  ]),
);
