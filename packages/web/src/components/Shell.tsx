import { useEffect, useLayoutEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { GuestExpiryNotice } from "./GuestNotice";
import { useApp } from "../state/app";
import { ApiFailure } from "../api/client";
import { Icon, Logo, type IconName } from "./Icon";

const TABS: Array<{ to: string; label: string; icon: IconName }> = [
  { to: "/learn", label: "Learn", icon: "path" },
  { to: "/practice", label: "Practice", icon: "sparkle" },
  { to: "/review", label: "Review", icon: "repeat" },
  { to: "/progress", label: "Progress", icon: "chart" },
  { to: "/profile", label: "Profile", icon: "user" },
  { to: "/settings", label: "Settings", icon: "gear" },
];

/** Main app frame: side rail on large screens, bottom tabs on phones. The lesson player lives outside it. */
export function Shell() {
  const { refreshProgress, engagement, me } = useApp();
  const due = engagement.status === "ready" ? engagement.data.review.dueCount : 0;
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  // This element is the mobile scrollport; don't carry one screen's scroll position into a different screen.
  useLayoutEffect(() => {
    if (main.current) main.current.scrollTop = 0;
  }, [pathname]);
  // Progress changes inside the lesson player, so re-read it whenever a main page is shown.
  useEffect(() => {
    void refreshProgress();
  }, [pathname, refreshProgress]);
  return (
    <div className="shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <nav className="tabs" aria-label="Main">
        <NavLink to="/learn" className="tabs-brand" aria-label="Music Theory Path home">
          <Logo size={36} />
          <span>Music Theory Path</span>
        </NavLink>
        <ul>
          {TABS.map((t) => (
            <li key={t.to}>
              <NavLink to={t.to} className={({ isActive }) => (isActive ? "tab is-active" : "tab")}>
                <span className="tab-icon">
                  <Icon name={t.icon} size={26} />
                  {t.to === "/review" && due > 0 && <span className="tab-dot" aria-hidden="true" />}
                </span>
                <span className="tab-label">{t.label}{t.to === "/review" && due > 0 && <span className="visually-hidden">, {due} ready</span>}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <main ref={main} id="main" tabIndex={-1} className="main">
        {pathname !== "/profile" && <GuestExpiryNotice me={me} />}
        <Outlet />
      </main>
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function ErrorState({ error, onRetry, title = "We couldn't load that" }: { error: ApiFailure | Error; onRetry?: () => void; title?: string }) {
  return (
    <div className="state state-error" role="alert">
      <Icon name="warn" size={36} />
      <h2>{title}</h2>
      <p>{error.message}</p>
      <div className="row">
        {onRetry && <button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button>}
        <Link className="btn btn-quiet" to="/learn">Back to the path</Link>
      </div>
    </div>
  );
}

/**
 * The server could not be reached when the app opened (offline, or the server is restarting). Shown instead of the welcome or sign-in
 * screens, so being offline never looks like being signed out and never leads anyone to start again as a new learner.
 */
export function ConnectionProblem({ error, onRetry }: { error: ApiFailure | Error; onRetry: () => void }) {
  const offline = error instanceof ApiFailure ? error.isNetwork : false;
  return (
    <main className="state state-error connection-problem" id="main" tabIndex={-1} role="alert">
      <Icon name="warn" size={36} />
      <h1>{offline ? "You're offline" : "We couldn't reach Music Theory Path"}</h1>
      <p>{offline ? "Music Theory Path needs an internet connection for lessons and practice." : "The server didn't answer. It may be restarting; this usually takes about a minute."}</p>
      <p>Your progress and sign-in are safe on this device. Nothing has been lost.</p>
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button>
      </div>
    </main>
  );
}

export function NotFoundView({ what = "page" }: { what?: string }) {
  return (
    <div className="state" role="alert">
      <Icon name="info" size={36} />
      <h1>We can't find that {what}</h1>
      <p>The link may be old or mistyped. Your progress is safe.</p>
      <Link className="btn btn-primary" to="/learn">Go to my learning path</Link>
    </div>
  );
}
