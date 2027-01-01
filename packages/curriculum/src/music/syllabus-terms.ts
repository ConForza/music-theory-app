/** Original teaching copy for the April 2023 ABRSM Grades 2–5 directions, signs and ornaments (printed pp. 17–18). */
export type SyllabusMark =
  | "strong-accent" | "staccatissimo" | "semi-staccato" | "tenuto" | "octave-up" | "cut-time" | "multiple-rest" | "volta"
  | "up-bow" | "down-bow" | "slur" | "trill" | "turn" | "upper-mordent" | "lower-mordent" | "acciaccatura" | "grace-notes" | "appoggiatura"
  | "pedal" | "arpeggio" | "written-trill" | "written-turn" | "written-upper-mordent" | "written-lower-mordent" | "written-acciaccatura" | "written-appoggiatura";

type Entry = readonly [forms: string, instruction: string, mark?: SyllabusMark, note?: string];
export interface SyllabusTermLesson {
  readonly grade: 2 | 3 | 4 | 5;
  readonly topic: string;
  readonly title: string;
  readonly entries: readonly Entry[];
}

export const SYLLABUS_TERM_LESSONS: readonly SyllabusTermLesson[] = [
  { grade: 2, topic: "linking", title: "Read Italian directions", entries: [
    ["alla marcia", "play in the style of a march"],
    ["con|col", "with", undefined, "Col combines con with il and can be read as with the."],
    ["e|ed", "and", undefined, "Ed is another form of e. Both join the ideas on either side."],
    ["ma", "but"],
    ["senza", "without"],
    ["con moto", "play with movement"],
    ["espressivo|espress.", "play expressively"],
  ] },
  { grade: 2, topic: "tempo", title: "Speed and movement", entries: [
    ["allargando", "broaden the music, usually easing the speed"],
    ["grave", "play very slowly and solemnly"],
    ["grazioso", "play gracefully"],
    ["largo", "play slowly and broadly"],
    ["lento", "play slowly"],
    ["presto", "play very quickly"],
    ["vivace|vivo", "play in a lively manner"],
  ] },
  { grade: 2, topic: "amount", title: "Read changes of pace", entries: [
    ["meno", "less"],
    ["meno mosso", "with less movement, usually a little slower"],
    ["molto", "very or much"],
    ["non troppo", "not too much"],
    ["più", "more"],
    ["più mosso", "with more movement, usually a little faster"],
    ["poco", "a little"],
    ["poco a poco", "little by little"],
    ["ritenuto|riten.|rit.", "hold back the speed", undefined, "Rit. can abbreviate ritenuto or ritardando. Both involve holding the speed back, but context tells you whether a held-back tempo or a gradual slowing is intended."],
  ] },
  { grade: 2, topic: "touch", title: "Read signs for touch and volume", entries: [
    ["strong accent", "give the note a strong stress", "strong-accent"],
    ["semi-staccato", "play these notes slightly separated", "semi-staccato"],
    ["staccatissimo", "play the note very short and detached", "staccatissimo"],
    ["tenuto", "hold the note for its full value", "tenuto"],
    ["fp|fortepiano", "play loudly, then immediately softly"],
  ] },
  { grade: 2, topic: "score-signs", title: "Follow repeats, rests and octave signs", entries: [
    ["dal segno|D.S.", "return to the segno sign"],
    ["8va", "sound the marked notes an octave higher when printed above the stave", "octave-up"],
    ["alla breve", "count two minim beats in each bar", "cut-time"],
    ["multiple-bar rest", "rest for the number of complete bars printed above the rest", "multiple-rest"],
    ["volta brackets", "use the numbered endings on the corresponding passes through the repeat", "volta"],
  ] },
  { grade: 3, topic: "character", title: "Read different musical characters", entries: [
    ["agitato", "play in an agitated, restless way"],
    ["animato", "play with animation"],
    ["andantino", "play at a pace related to andante, with the exact speed guided by the music", undefined, "It usually means a little faster than andante in modern usage. Some composers used it for a slightly slower pace."],
    ["giocoso", "play playfully"],
    ["leggiero", "play lightly"],
    ["maestoso", "play majestically"],
    ["tranquillo", "play calmly"],
    ["triste|tristamente", "play sadly"],
  ] },
  { grade: 3, topic: "energy", title: "Read strong and light directions", entries: [
    ["con forza", "play with force"],
    ["energico", "play energetically"],
    ["marcato|marc.", "mark out the notes clearly"],
    ["pesante", "play heavily"],
    ["prestissimo", "play extremely quickly"],
    ["risoluto", "play resolutely and firmly"],
    ["scherzando", "play in a joking manner"],
    ["sforzando|sforzato|sfz|sf", "give a sudden strong emphasis"],
  ] },
  { grade: 3, topic: "modifiers", title: "Read modifiers and instructions", entries: [
    ["ben", "well"],
    ["prima|primo", "first or before, according to context"],
    ["semplice", "play simply"],
    ["sempre", "always or throughout"],
    ["simile|sim.", "carry on in the same way"],
    ["sostenuto|sost.", "play in a sustained manner"],
    ["subito|sub.", "make the change suddenly"],
  ] },
  { grade: 4, topic: "style", title: "Read Italian style directions", entries: [
    ["affettuoso", "play affectionately"],
    ["amabile", "play in a pleasing, amiable way"],
    ["appassionato", "play passionately"],
    ["assai", "very or quite, according to context"],
    ["come prima", "play as before"],
    ["comodo|tempo comodo", "play at a comfortable pace"],
    ["con brio", "play with vigour and spirit"],
    ["deciso", "play decisively"],
  ] },
  { grade: 4, topic: "pace", title: "Read pace, freedom and character", entries: [
    ["larghetto", "play rather slowly, usually less slowly than largo"],
    ["mesto", "play sadly"],
    ["misterioso", "play mysteriously"],
    ["ritmico", "play rhythmically"],
    ["rubato|tempo rubato", "allow expressive flexibility in the timing"],
    ["stringendo", "press on, gradually getting faster"],
  ] },
  { grade: 4, topic: "french", title: "Read French directions", entries: [
    ["animé", "play in an animated, lively way"],
    ["douce", "play sweetly or gently"],
    ["lent", "play slowly"],
    ["modéré", "play at a moderate speed"],
    ["retenu", "hold back the speed"],
    ["vite", "play quickly"],
  ] },
  { grade: 4, topic: "strings", title: "Read bowing and mute directions", entries: [
    ["pizzicato|pizz.", "pluck the string instead of bowing it"],
    ["arco", "use the bow"],
    ["up bow", "move the bow from its tip towards the frog", "up-bow"],
    ["down bow", "move the bow from its frog towards the tip", "down-bow"],
    ["slur", "play the notes under the curve in a single bow stroke in this string part", "slur", "On a bowed string instrument a slur groups notes in one bow stroke. In other parts a slur may indicate phrasing or legato articulation."],
    ["con sordini|con sord.|avec sourdines", "play with the mute"],
    ["senza sordini|senza sord.|sans sourdines", "play without the mute"],
    ["sul G", "play on the G string"],
  ] },
  { grade: 4, topic: "ornaments", title: "Recognise ornament signs", entries: [
    ["trill", "alternate the written note with the note above", "trill"],
    ["upper turn", "use the upper note, written note, lower note and written note", "turn"],
    ["upper mordent", "play the written note, the upper neighbour and the written note rapidly", "upper-mordent"],
    ["lower mordent", "play the written note, the lower neighbour and the written note rapidly", "lower-mordent"],
    ["acciaccatura", "play the slashed small note very briefly around the start of the main note", "acciaccatura"],
    ["grace note|grace notes", "treat the small notes as ornamentation of the main notes", "grace-notes"],
    ["appoggiatura", "give the small unslashed note part of the written main note's time in this example", "appoggiatura"],
  ] },
  { grade: 5, topic: "expression", title: "Read Italian expression directions", entries: [
    ["a niente", "let the sound fade to nothing"],
    ["ad libitum|ad lib.", "use your discretion for the marked passage"],
    ["attacca", "continue to the next section without a break"],
    ["cantando", "play in a singing manner"],
    ["con dolore", "play with sorrow"],
    ["con spirito", "play with spirit"],
    ["doloroso", "play sorrowfully"],
  ] },
  { grade: 5, topic: "sound", title: "Read directions for time and sound", entries: [
    ["largamente", "play broadly"],
    ["morendo", "let the music die away, usually with less sound and motion"],
    ["perdendosi", "let the sound fade away as if disappearing"],
    ["quasi", "as if or almost"],
    ["rinforzando|rf|rfz|rinf.", "reinforce the sound with extra emphasis"],
    ["smorzando|smorz.", "let the sound die away, often easing the speed"],
    ["sonoro", "play with a full, resonant tone"],
    ["sotto voce", "play in a subdued, low voice"],
  ] },
  { grade: 5, topic: "german", title: "Read German directions", entries: [
    ["langsam", "play slowly"],
    ["lebhaft", "play in a lively manner"],
    ["mässig|mäßig", "play at a moderate pace"],
    ["ruhig", "play calmly"],
    ["schnell", "play quickly"],
    ["traurig", "play sadly"],
  ] },
  { grade: 5, topic: "piano", title: "Read piano signs and directions", entries: [
    ["una corda", "use the soft pedal"],
    ["tre corde", "release the soft pedal and return to the ordinary sound"],
    ["pedalling signs", "depress the sustaining pedal at Ped. and release it at the star", "pedal", "A horizontal bracket with an upturn at the end can also show pedal release."],
    ["con pedale", "play with the pedal"],
    ["senza pedale", "play without the pedal"],
    ["mano sinistra|m.s.", "play with the left hand"],
    ["mano destra|m.d.", "play with the right hand"],
    ["arpeggiation", "spread the notes of the chord in quick succession", "arpeggio"],
  ] },
  { grade: 5, topic: "written-ornaments", title: "Recognise written-out ornaments", entries: [
    ["written-out trill", "a trill", "written-trill", "Look for repeated alternation of the main note and its upper neighbour. The starting note can vary with style and context."],
    ["written-out upper turn", "an upper turn", "written-turn", "In this example the quick notes are above, main, below, main."],
    ["written-out upper mordent", "an upper mordent", "written-upper-mordent", "The three quick notes are main, above, main."],
    ["written-out lower mordent", "a lower mordent", "written-lower-mordent", "The three quick notes are main, below, main."],
    ["written-out acciaccatura", "an acciaccatura", "written-acciaccatura", "The very short note leads into the longer main note."],
    ["written-out appoggiatura", "an appoggiatura", "written-appoggiatura", "The accented upper note takes a substantial part of the written note's time. This example starts on the beat."],
  ] },
];

export function syllabusNodeId(lesson: SyllabusTermLesson): string {
  const index = SYLLABUS_TERM_LESSONS.filter(({ grade }) => grade === lesson.grade).findIndex(({ topic }) => topic === lesson.topic);
  return `G${lesson.grade}-U5-L${20 + index}`;
}

export const syllabusConceptId = (lesson: SyllabusTermLesson) => `c.terms.syllabus-g${lesson.grade}-${lesson.topic}`;
export const syllabusTemplateId = (lesson: SyllabusTermLesson) => `t.g${lesson.grade}.syllabus-${lesson.topic}`;

export const syllabusRecallTemplateId = (lesson: SyllabusTermLesson) => `${syllabusTemplateId(lesson)}-recall`;
