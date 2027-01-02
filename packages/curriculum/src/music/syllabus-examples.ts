import type { NotationEvent, NotationFragment } from "../schema.ts";
import type { SyllabusMark } from "./syllabus-terms.ts";

type Note = Extract<NotationEvent, { kind: "note" }>;
const note = (pitch: string, value: Note["duration"]["value"] = "crotchet", extra: Partial<Note> = {}): Note =>
  ({ kind: "note", pitch, duration: { value, dots: 0 }, ...extra });
const pitches = [["G4", "A4", "B4", "C5"], ["A4", "B4", "C5", "D5"]] as const;

/** A fresh original notation example. The description names the visible features rather than giving the answer. */
export function syllabusExample(form: string, mark?: SyllabusMark, variant = 0): NotationFragment {
  const [below, main, above, next] = pitches[variant % pitches.length]!;
  const fragment: NotationFragment = {
    presentation: "stave", playback: "none", clef: "treble", timeSignature: "4/4", showKeySignature: false,
    measures: [{ events: [note(main), note(above), note(next), note(main)], barline: "final" }],
    textAlternative: `A short part with the printed direction “${form}” above the stave.`,
  };
  if (!mark) {
    // Words are shown as printed. Dynamics use the music font.
    if (form === "fp" || form === "sf" || form === "sfz") {
      fragment.measures[0]!.events![0] = note(main, "crotchet", { dynamic: form });
      fragment.textAlternative = `The first note has the letters ${form.split("").join(" ")} printed below it.`;
    } else fragment.tempoText = form;
    if (form === "D.S." || form === "dal segno") {
      fragment.referenceMark = "segno";
      fragment.textAlternative = `The direction “${form}” is printed above the stave, and a slanted S with a diagonal line and two dots marks the return point.`;
    }
    return fragment;
  }

  const replace = (events: NotationEvent[], description: string) => {
    fragment.measures[0] = { events, barline: "final" };
    fragment.textAlternative = description;
  };
  const full = (extra: Partial<Note>) => [note(main, "semibreve", extra)];
  switch (mark) {
    case "strong-accent":
    case "staccatissimo":
    case "tenuto": {
      const shape = { "strong-accent": "an upright pointed angle", staccatissimo: "a solid wedge", tenuto: "a short horizontal dash" }[mark];
      replace(full({ articulations: [mark] }), `A note marked with ${shape} beside its head.`);
      break;
    }
    case "semi-staccato":
    case "slur":
      replace([
        note(main, "minim", { slur: "start", ...(mark === "semi-staccato" ? { articulations: ["staccato"] } : {}) }),
        note(above, "minim", { slur: "stop", ...(mark === "semi-staccato" ? { articulations: ["staccato"] } : {}) }),
      ], `One curved line joins two different notes${mark === "semi-staccato" ? ", with a dot beside each notehead" : " in a bowed-string part"}.`);
      break;
    case "octave-up":
      fragment.referenceMark = mark;
      fragment.octaveShift = 1;
      fragment.textAlternative = "The marking 8va and a dashed line span the notes above the stave.";
      break;
    case "cut-time":
      fragment.timeSignature = "2/2";
      fragment.referenceMark = mark;
      replace([note(main, "minim"), note(above, "minim")], "A C crossed by a vertical stroke appears where the time signature goes.");
      break;
    case "multiple-rest":
      fragment.referenceMark = mark;
      replace([{ kind: "rest", duration: { value: "semibreve", dots: 0 }, wholeBar: true }], "A thick horizontal line has a short vertical stroke at each end and the number 4 above it.");
      break;
    case "volta":
      fragment.referenceMark = mark;
      fragment.measures = [
        { events: [note(main, "semibreve")], barline: "repeat-end" },
        { events: [note(above, "semibreve")], barline: "final" },
      ];
      fragment.textAlternative = "A bracket labelled 1. spans a bar ending with repeat dots. The next bar has a bracket labelled 2.";
      break;
    case "up-bow":
    case "down-bow":
      fragment.referenceMark = mark;
      fragment.textAlternative = mark === "up-bow" ? "A narrow upright V appears above the first note in a violin part." : "A square-topped sign open at the bottom appears above the first note in a violin part.";
      break;
    case "trill":
    case "turn":
    case "upper-mordent":
    case "lower-mordent": {
      const shape = {
        trill: "the letters tr",
        turn: "a sideways S-shaped curve",
        "upper-mordent": "a short zigzag",
        "lower-mordent": "a short zigzag crossed by a vertical stroke",
      }[mark];
      replace(full({ ornament: mark }), `The note has ${shape} above it.`);
      break;
    }
    case "acciaccatura":
    case "appoggiatura":
    case "grace-notes": {
      if (mark === "grace-notes" && form === "grace notes") {
        replace([
          note(main, "minim", { grace: { kind: "appoggiatura", pitches: [below] } }),
          note(above, "minim", { grace: { kind: "appoggiatura", pitches: [next] } }),
        ], "A small note appears before each of the two full-sized notes.");
      } else {
        replace(full({ grace: { kind: mark === "acciaccatura" ? mark : "appoggiatura", pitches: [above] } }),
          `A small note with ${mark === "acciaccatura" ? "a stroke through" : "no stroke through"} its stem appears before the full-sized note.`);
      }
      break;
    }
    case "pedal":
      fragment.referenceMark = mark;
      fragment.textAlternative = "The letters Ped. and a star are printed at different points below the piano stave.";
      break;
    case "arpeggio":
      fragment.referenceMark = mark;
      replace([{ kind: "chord", notes: (variant % 2 ? ["D4", "F4", "A4"] : ["C4", "E4", "G4"]).map((pitch) => ({ pitch })), duration: { value: "semibreve", dots: 0 } }],
        "A vertical wavy line stands just to the left of the three notes of the chord.");
      break;
    case "written-trill":
    case "written-turn":
    case "written-upper-mordent":
    case "written-lower-mordent": {
      const pattern = mark === "written-trill" ? [main, above, main, above, main, above, main, above]
        : mark === "written-turn" ? [above, main, below, main]
        : [main, mark === "written-upper-mordent" ? above : below, main, main];
      const short = mark.includes("mordent") ? pattern.slice(0, 3) : pattern;
      const duration = short.length / 16;
      const events: NotationEvent[] = short.map((pitch, i) => note(pitch, "semiquaver", {
        beam: i === 0 ? "begin" : i === short.length - 1 ? "end" : "continue",
      }));
      if (duration === 0.5) events.push(note(main, "minim"));
      else {
        if (duration === 0.1875) events.push(note(main, "semiquaver"));
        events.push(note(main, "crotchet"), note(main, "minim"));
      }
      const patternWords = short.map((p) => p === main ? "main" : p === above ? "upper" : "lower").join(", ");
      replace(events, `The quick notes at the start of the bar are ${patternWords}, followed by longer notes on the main pitch.`);
      break;
    }
    case "written-acciaccatura":
      replace([note(above, "semiquaver"), note(main, "quaver", { duration: { value: "quaver", dots: 1 } }), note(main, "crotchet"), note(main, "minim")],
        "A very short upper note leads into a longer main note. The remaining notes stay at the main pitch.");
      break;
    case "written-appoggiatura":
      replace([note(above, "crotchet", { articulations: ["accent"] }), note(main, "crotchet"), note(main, "minim")],
        "An accented upper crotchet on the beat gives way to a main-note crotchet of equal length.");
      break;
  }
  return fragment;
}
