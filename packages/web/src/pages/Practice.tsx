import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { api, ApiFailure, type GeneratedItem, type PracticeCatalogue, type PracticeSet } from "../api/client";
import { Icon } from "../components/Icon";
import { ErrorState, Loading, NotFoundView } from "../components/Shell";
import { stopAll } from "../lib/audio";
import { Question, type QuestionApi } from "./LessonSteps";
import { ExamHub } from "./PrepPages";
import { TopicPicker } from "./Flexible";
import { useApp } from "../state/app";

const practiceApi: QuestionApi = { attempt: api.practiceAttempt, hint: api.practiceHint };

/** The practice lab: every exercise type, working, with "more like this" variations. Practice never changes lesson progress. */
export function Practice() {
  const [data, setData] = useState<PracticeCatalogue | null>(null);
  const [error, setError] = useState<ApiFailure | null>(null);
  const load = useCallback(() => {
    setError(null);
    api.practice().then(setData, (e: unknown) => setError(e instanceof ApiFailure ? e : new ApiFailure(0, "network", "Could not load practice.")));
  }, []);
  useEffect(load, [load]);
  if (error) return <ErrorState error={error} onRetry={load} />;
  if (!data) return <Loading label="Loading practice…" />;
  return (
    <div className="page practice-page">
      <TopicPicker />
      <ExamHub />
      <header className="page-head lab-head">
        <p className="eyebrow">Practice lab</p>
        <h2 className="h1">Try every kind of question</h2>
        <p className="lede-small">Short sets that use the real music tools: the stave, the keyboard, rhythms, scales, intervals and chords. Practice here is optional: it does not change your path, earn XP or count towards mastery, so you can try things freely, with hints. <Link to="/review">Review</Link> is where topics become mastered.</p>
      </header>
      <ul className="practice-grid">
        {data.sets.map((s) => (
          <li key={s.id} className="practice-card" data-grade={s.grade}>
            <h2 className="h3">{s.title}</h2>
            <p className="muted">{s.summary}</p>
            <p className="small muted">{s.questions} questions · from Grade {s.grade}</p>
            <div className="row">
              <Link className="btn btn-primary btn-small" to={`/practice/${encodeURIComponent(s.id)}`} aria-label={`Start ${s.title}`}>Start</Link>
              {s.practice[0] && <Link className="btn btn-ghost btn-small" to={`/practice/more/${encodeURIComponent(s.practice[0].templateId)}`} aria-label={`${s.practice[0].label}: new questions`}>{s.practice[0].label}</Link>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PlayerFrame({ title, index, total, children }: { title: string; index: number; total: number; children: React.ReactNode }) {
  const nav = useNavigate();
  useEffect(() => () => stopAll(), []);
  return (
    <div className="player practice-player">
      <header className="player-bar">
        <button type="button" className="icon-btn" aria-label={`Close ${title}`} onClick={() => nav("/practice")}><Icon name="close" /></button>
        <div className="progress" role="progressbar" aria-label={`${title} progress`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={index}>
          <span style={{ width: `${(index / Math.max(1, total)) * 100}%` }} />
        </div>
      </header>
      <div className="player-body" key={index}>{children}</div>
    </div>
  );
}

interface PracticeRun {
  cursor: number;
  first: Record<string, boolean>;
}

function loadPracticeRun(key: string, from: number): PracticeRun {
  try {
    const saved = sessionStorage.getItem(key);
    if (saved) return JSON.parse(saved) as PracticeRun;
  } catch {
    // Practice remains playable with storage disabled.
  }
  return { cursor: from, first: {} };
}

export function PracticeSetPlayer() {
  const { setId = "" } = useParams();
  const { key, search } = useLocation();
  const { me } = useApp();
  const storageKey = `practice-run:${me?.user.id}:${setId}:${key}:${search}`;
  return <PracticeSetRun key={storageKey} setId={setId} storageKey={storageKey} />;
}

function PracticeSetRun({ setId, storageKey }: { setId: string; storageKey: string }) {
  const [params] = useSearchParams();
  const [set, setSet] = useState<PracticeSet | null>(null);
  const [error, setError] = useState<ApiFailure | null>(null);
  const [run, setRun] = useState(() => loadPracticeRun(storageKey, Math.max(0, Math.floor(Number(params.get("q")) || 1) - 1)));
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(run));
    } catch {
      // The current run remains in memory.
    }
  }, [storageKey, run]);

  useEffect(() => {
    api.practiceSet(setId).then(setSet, (e: unknown) => setError(e instanceof ApiFailure ? e : new ApiFailure(0, "network", "Could not load the set.")));
  }, [setId]);
  if (error?.status === 404) return <NotFoundView what="practice set" />;
  if (error) return <ErrorState error={error} />;
  if (!set) return <Loading label="Opening practice…" />;
  const attempted = set.items.filter((q) => Object.hasOwn(run.first, q.id));
  const resumedEnd = run.cursor === set.items.length && attempted.length > 0;
  const idx = resumedEnd ? set.items.length : Math.min(run.cursor, set.items.length - 1);
  const item = set.items[idx];
  const firstTry = attempted.filter((q) => run.first[q.id]).length;
  return (
    <PlayerFrame title={set.title} index={idx} total={set.items.length}>
      {item ? (
        <Question
          key={item.id}
          item={item}
          index={idx + 1}
          total={set.items.length}
          eyebrow={set.title}
          source={{ ...practiceApi, attempt: async (a, i, r) => {
            const result = await practiceApi.attempt(a, i, r);
            setRun((current) => Object.hasOwn(current.first, i) ? current : { ...current, first: { ...current.first, [i]: result.correct } });
            return result;
          } }}
          onCorrect={() => setRun((current) => ({ ...current, cursor: idx + 1 }))}
        />
      ) : (
        <section className="lesson-step" aria-labelledby="done-title">
          <p className="eyebrow">Set complete</p>
          <h1 id="done-title" tabIndex={-1}>Nice work!</h1>
          <p className="lede-small">{firstTry} of {attempted.length} right first time.</p>
          <div className="row">
            <Link className="btn btn-primary" to="/practice" autoFocus>More practice sets</Link>
            {set.practice.map((p) => <Link key={p.templateId} className="btn btn-ghost" to={`/practice/more/${encodeURIComponent(p.templateId)}`}>{p.label}</Link>)}
          </div>
        </section>
      )}
    </PlayerFrame>
  );
}

/** Endless seeded variations of one exercise template. */
export function PracticeMore() {
  const { templateId = "" } = useParams();
  const [item, setItem] = useState<GeneratedItem | null>(null);
  const [error, setError] = useState<ApiFailure | null>(null);
  const [count, setCount] = useState(0);
  const next = useCallback(() => {
    // A retry starts clean: an earlier failure must not hide the new question (review R11).
    setError(null);
    setItem(null);
    api.generate(templateId).then(setItem, (e: unknown) => setError(e instanceof ApiFailure ? e : new ApiFailure(0, "network", "Could not create a question.")));
  }, [templateId]);
  useEffect(next, [next]);
  if (error?.status === 404) return <NotFoundView what="exercise" />;
  if (error) return <ErrorState error={error} onRetry={next} />;
  if (!item) return <Loading label="Making a new question…" />;
  return (
    <PlayerFrame title="Practice" index={count % 10} total={10}>
      <Question key={item.id} item={item} index={count + 1} total={count + 1} eyebrow="More practice" source={practiceApi} continueLabel="Next question" onCorrect={() => { setCount((n) => n + 1); next(); }} />
    </PlayerFrame>
  );
}
