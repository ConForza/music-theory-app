import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, ApiFailure, endIdentityScope, type SignOutIntent, type CourseView, type EngagementSnapshot, type Me, type Overview, type Settings } from "../api/client";
import { setSoundEnabled } from "../lib/audio";

type Load<T> = { status: "loading" } | { status: "error"; error: ApiFailure } | { status: "ready"; data: T };

interface AppState {
  /** undefined while the first /api/me request is in flight; null when signed out. */
  me: Me | null | undefined;
  meError: ApiFailure | null;
  course: Load<CourseView>;
  progress: Load<Overview> | { status: "signed-out" };
  /** XP, daily goal, streak, review-due and recent badges. Engagement only: nothing here gates the path. */
  engagement: Load<EngagementSnapshot> | { status: "signed-out" };
  setMe: (m: Me | null) => void;
  refreshProgress: () => Promise<void>;
  reloadAll: () => void;
  /** Resolves with the saved profile, rejects (and shows nothing as saved) if the server did not confirm it. */
  updateProfile: (patch: Parameters<typeof api.patchProfile>[0], opts?: { optimistic?: boolean }) => Promise<Me>;
  /** `leave-preview`: the caller will also end the device's preview session; if the gate blocks the sign-out, that is what stays pending. */
  signOut: (intent?: SignOutIntent, discardGuestAccess?: boolean) => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);
export const useApp = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside <AppProvider>");
  return v;
};

/** Apply theme/motion/sound immediately and remember them locally so the next load has no flash. */
export function applySettings(s: Settings) {
  const root = document.documentElement;
  if (s.theme === "system") delete root.dataset.theme;
  else root.dataset.theme = s.theme;
  if (s.motion === "system") delete root.dataset.motion;
  else root.dataset.motion = s.motion;
  setSoundEnabled(s.sound);
  syncThemeColor(s.theme);
  try {
    localStorage.setItem("mtp.theme", s.theme);
    localStorage.setItem("mtp.motion", s.motion);
  } catch {
    /* storage can be unavailable (private mode); the server copy is authoritative */
  }
}

/** Light and dark page backgrounds (styles.css --bg), used for the status bar and browser chrome. */
const THEME_COLORS = { light: "#f4f6fb", dark: "#11121b" } as const;
/**
 * Keep the status bar / browser chrome in step with the app's theme. "Match my device" restores the two media-specific colours; an
 * explicit choice uses its own colour whatever the device is set to (otherwise a dark app would sit under a light status bar).
 */
export function syncThemeColor(theme: Settings["theme"]) {
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  metas.forEach((m) => {
    const media = m.getAttribute("media") ?? "";
    const own = media.includes("dark") ? THEME_COLORS.dark : THEME_COLORS.light;
    m.setAttribute("content", theme === "system" ? own : THEME_COLORS[theme]);
  });
}

type ProfilePatch = Parameters<typeof api.patchProfile>[0];

/** What the screen would show if `patch` were saved. Used only for edits that are visibly pending. */
function applyPatch(m: Me, patch: ProfilePatch): Me {
  const { settings, displayName, ...rest } = patch;
  return {
    ...m,
    user: displayName ? { ...m.user, displayName } : m.user,
    profile: { ...m.profile, ...rest, settings: { ...m.profile.settings, ...(settings ?? {}) } },
  };
}

const failure = (e: unknown, fallback: string) => (e instanceof ApiFailure ? e : new ApiFailure(0, "network", fallback));

export function AppProvider({ children }: { children: ReactNode }) {
  // `confirmed` is what the server last told us. `pending` are edits shown optimistically while they are in flight; they
  // are layered over `confirmed` and removed the moment their request settles, so a failed save simply disappears.
  const [confirmed, setConfirmed] = useState<Me | null | undefined>(undefined);
  const confirmedNow = useRef<Me | null | undefined>(undefined); // `confirmed`, readable from event handlers
  useEffect(() => {
    confirmedNow.current = confirmed;
  }, [confirmed]);
  const [pending, setPending] = useState<Array<{ id: number; patch: ProfilePatch }>>([]);
  const [meError, setMeError] = useState<ApiFailure | null>(null);
  const [course, setCourse] = useState<Load<CourseView>>({ status: "loading" });
  const [progress, setProgress] = useState<AppState["progress"]>({ status: "signed-out" });
  const [engagement, setEngagement] = useState<AppState["engagement"]>({ status: "signed-out" });
  const [tick, setTick] = useState(0);

  // Who the screen belongs to. `epoch` changes whenever the signed-in learner changes (including to signed out); any
  // asynchronous result started under an older epoch is discarded instead of being committed.
  const identity = useRef<{ userId: string | null; binding?: string | null; epoch: number }>({ userId: null, epoch: 0 });
  const bootstrapped = useRef(false);
  const sessionGen = useRef(0); // bumped by every explicit sign-in/out so a slow initial /api/me cannot undo it
  // Every read of "who is signed in" (the first load and the foreground re-checks) takes a number; only the latest read may commit, so an
  // older answer arriving late can never bring back a learner a newer answer signed out, or the reverse (review P2).
  const meRead = useRef(0);
  const progressCtl = useRef<AbortController | null>(null);
  const progressSeq = useRef(0);
  const writeQueue = useRef<Promise<unknown>>(Promise.resolve());
  const patchId = useRef(0);

  /** Make `m` the current learner. Anything that belonged to a different learner is cleared in the same render. */
  const commit = useCallback((m: Me | null) => {
    const userId = m?.user.id ?? null;
    const binding = m?.session?.binding;
    bootstrapped.current = true;
    if (userId !== identity.current.userId || binding !== identity.current.binding) {
      identity.current = { userId, binding, epoch: identity.current.epoch + 1 };
      endIdentityScope(binding); // cancel everything in flight for the old learner and stop their retries
      progressCtl.current?.abort();
      progressCtl.current = null;
      setPending([]);
      setProgress(userId ? { status: "loading" } : { status: "signed-out" });
      setEngagement(userId ? { status: "loading" } : { status: "signed-out" });
    }
    setConfirmed(m);
  }, []);

  const setMe = useCallback(
    (m: Me | null) => {
      sessionGen.current++;
      commit(m);
    },
    [commit],
  );

  const me = useMemo(() => (confirmed && pending.length ? pending.reduce((m, p) => applyPatch(m, p.patch), confirmed) : confirmed), [confirmed, pending]);

  const settingsKey = me ? JSON.stringify(me.profile.settings) : null;
  useEffect(() => {
    if (me) applySettings(me.profile.settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the settings values, not the Me object
  }, [settingsKey]);

  useEffect(() => {
    let live = true;
    const gen = sessionGen.current;
    const seq = ++meRead.current;
    const current = () => live && sessionGen.current === gen && meRead.current === seq;
    setMeError(null);
    api.me(!bootstrapped.current).then(
      (m) => current() && commit(m),
      (e: unknown) => {
        if (!current()) return;
        // The preview gate, not the learner's session: the page is on its way to the preview sign-in, so claim nothing about the learner.
        if (e instanceof ApiFailure && e.code === "preview_required") return;
        if (e instanceof ApiFailure && e.status === 401) commit(null);
        else {
          setMeError(failure(e, "Could not reach the server."));
          setConfirmed(null);
        }
      },
    );
    return () => {
      live = false;
    };
  }, [commit, tick]);

  /**
   * When the app comes back to the foreground (an installed app is often resumed rather than relaunched) or the connection returns,
   * check quietly that the sign-in is still valid. A 401 means the session ended (expired, signed out elsewhere, account deleted): the
   * learner is shown as signed out. A network failure changes nothing: being offline never signs anyone out. If the first load had
   * failed, everything is simply loaded again.
   */
  const reloadAll = useCallback(() => {
    // After a failed first load nobody is known to be signed in or out: show "loading" while retrying, never a moment of "signed out"
    // (which would send the learner to the welcome page).
    if (meError) setConfirmed(undefined);
    setTick((t) => t + 1);
  }, [meError]);
  const lastCheck = useRef(0);
  useEffect(() => {
    if (lastCheck.current === 0) lastCheck.current = Date.now(); // the initial load has just checked; `pageshow` also fires then
    const revalidate = (force: boolean) => {
      // While the first load is still deciding who is signed in, it alone settles that (with its own error handling and retry); a re-check
      // here would supersede it and, if it failed, leave the app on "Opening" with nothing to show (review of the PWA PR).
      if (confirmedNow.current === undefined && !meError) return;
      if (meError) {
        reloadAll();
        return;
      }
      if (!force && Date.now() - lastCheck.current < 60_000) return;
      lastCheck.current = Date.now();
      const gen = sessionGen.current;
      const seq = ++meRead.current;
      const current = () => sessionGen.current === gen && meRead.current === seq;
      api.me().then(
        (m) => current() && commit(m),
        (e: unknown) => {
          if (current() && e instanceof ApiFailure && e.status === 401 && e.code !== "preview_required") commit(null);
        },
      );
    };
    const onVisible = () => document.visibilityState === "visible" && revalidate(false);
    const onOnline = () => revalidate(true);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    window.addEventListener("pageshow", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pageshow", onVisible);
    };
  }, [commit, meError, reloadAll]);

  useEffect(() => {
    let live = true;
    setCourse({ status: "loading" });
    api.course().then(
      (data) => live && setCourse({ status: "ready", data }),
      (error: unknown) => live && setCourse({ status: "error", error: failure(error, "Could not load the course.") }),
    );
    return () => {
      live = false;
    };
  }, [tick]);

  useEffect(() => {
    const changed = () => setMe(null);
    window.addEventListener("learner-session-changed", changed);
    return () => window.removeEventListener("learner-session-changed", changed);
  }, [setMe]);

  /** Reload the signed-in learner's progress. Only the newest request for the current learner may write state. */
  const refreshProgress = useCallback(async () => {
    const { userId, epoch } = identity.current;
    if (!userId) return;
    progressCtl.current?.abort();
    const ctl = new AbortController();
    progressCtl.current = ctl;
    const seq = ++progressSeq.current;
    const stale = () => identity.current.epoch !== epoch || progressSeq.current !== seq;
    // The dashboard summary rides along with progress; if it fails the path still works, so it never blocks anything.
    const eng = api.engagement(ctl.signal).then(
      (data) => !stale() && setEngagement({ status: "ready", data }),
      (e: unknown) => !stale() && setEngagement({ status: "error", error: failure(e, "Could not load your rewards.") }),
    );
    try {
      const data = await api.progress(ctl.signal);
      if (!stale()) setProgress({ status: "ready", data });
    } catch (e) {
      if (!stale()) setProgress({ status: "error", error: failure(e, "Could not load your progress.") });
    }
    await eng;
  }, []);

  const userId = me?.user.id;
  const binding = me?.session?.binding;
  useEffect(() => {
    if (!userId) return;
    setProgress({ status: "loading" });
    void refreshProgress();
  }, [userId, binding, refreshProgress, tick]);

  /**
   * Save a profile change. Saves run one at a time, in the order requested, so a slow earlier response can never
   * overwrite a newer choice. With `optimistic` the change is shown at once and withdrawn if the save fails; either way
   * the screen only ever treats the server's reply as saved. A save queued for one learner is dropped, not sent, if the
   * learner has changed by the time its turn comes.
   */
  const updateProfile = useCallback(async (patch: ProfilePatch, opts: { optimistic?: boolean } = {}) => {
    const epoch = identity.current.epoch;
    const id = ++patchId.current;
    if (opts.optimistic) setPending((p) => [...p, { id, patch }]);
    const cancelled = () => new ApiFailure(0, "cancelled", "You were signed out before that could be saved.");
    const run = async () => {
      try {
        if (identity.current.epoch !== epoch) throw cancelled();
        const next = await api.patchProfile(patch);
        if (identity.current.epoch !== epoch) throw cancelled();
        setConfirmed(next);
        return next;
      } finally {
        if (opts.optimistic) setPending((p) => p.filter((x) => x.id !== id));
      }
    };
    const result = writeQueue.current.then(run, run);
    writeQueue.current = result.catch(() => undefined);
    return result;
  }, []);

  // Keep the learner's day boundaries in step with the device they are using (one quiet save per change; the server validates it).
  const syncedZone = useRef<string | null>(null);
  const zoneNow = me?.profile.timezone;
  useEffect(() => {
    if (!zoneNow) return;
    let device: string | undefined;
    try {
      device = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return;
    }
    if (!device || device === zoneNow || syncedZone.current === `${me?.user.id}:${device}`) return;
    syncedZone.current = `${me?.user.id}:${device}`;
    void updateProfile({ timezone: device }).then(() => refreshProgress(), () => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the saved zone or the learner changes
  }, [zoneNow, me?.user.id]);

  // Only report signed-out once the server has invalidated the session (or says there is none). A failure is thrown
  // to the caller, who keeps the learner signed in and shows a retry: the cookie still works until logout succeeds.
  // A `preview_required` 401 comes from the private-preview gate BEFORE the server could sign the learner out: that is a blocked sign-out,
  // not a success (review P2). It is thrown like any failure; the preview sign-in page brings the tester back with the sign-out pending.
  const signOut = useCallback(async (intent: SignOutIntent = "signout", discardGuestAccess = false) => {
    try {
      await api.logout(intent, discardGuestAccess);
    } catch (e) {
      if (!(e instanceof ApiFailure && e.status === 401 && e.code !== "preview_required")) throw e;
    }
    setMe(null);
  }, [setMe]);

  const value = useMemo<AppState>(
    () => ({ me, meError, course, progress, engagement, setMe, refreshProgress, reloadAll, updateProfile, signOut }),
    [me, meError, course, progress, engagement, setMe, refreshProgress, reloadAll, updateProfile, signOut],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export interface CourseData {
  status: "ready";
  course: CourseView;
  progress: Overview;
  nodes: Map<string, CourseView["worlds"][number]["nodes"][number]>;
  units: Map<string, CourseView["worlds"][number]["units"][number] & { grade: number }>;
  titleOf: (id: string) => string;
}
export type CourseDataState = { status: "loading" } | { status: "error"; error: ApiFailure } | CourseData;

/** Convenience: course + progress once both are ready, with indexes for lookups. */
export function useCourseData(): CourseDataState {
  const { course, progress } = useApp();
  return useMemo<CourseDataState>(() => {
    if (course.status === "error") return { status: "error", error: course.error };
    if (course.status !== "ready") return { status: "loading" };
    if (progress.status === "error") return { status: "error", error: progress.error };
    if (progress.status !== "ready") return { status: "loading" };
    const nodes = new Map(course.data.worlds.flatMap((w) => w.nodes.map((n) => [n.id, n] as const)));
    const units = new Map(course.data.worlds.flatMap((w) => w.units.map((u) => [u.id, { ...u, grade: w.grade }] as const)));
    return { status: "ready", course: course.data, progress: progress.data, nodes, units, titleOf: (id: string) => nodes.get(id)?.title ?? id };
  }, [course, progress]);
}
