import { useEffect } from "react";
import { Link, useLocation } from "react-router";
import { Icon } from "../components/Icon";
import { SignOutButton } from "../components/SignOutButton";
import { useApp, useCourseData } from "../state/app";
import { friendlyEndDate, guestDaysLeft } from "../components/GuestNotice";
import { RegisterForm } from "./AccountForm";

export function Profile() {
  const { me, refreshProgress } = useApp();
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === "#save-h") document.getElementById("save-h")?.focus();
  }, [hash]);
  const data = useCourseData();
  const { user, profile } = me!;
  const world = data.status === "ready" ? data.course.worlds[profile.selectedGrade - 1] : undefined;
  const t = data.status === "ready" ? data.progress.totals : undefined;
  const daysLeft = guestDaysLeft(me);
  const endDate = friendlyEndDate(me?.session?.expiresAt);
  return (
    <div className="page" data-grade={profile.selectedGrade}>
      <header className="profile-head">
        <span className="avatar" aria-hidden="true">{user.displayName.slice(0, 1).toUpperCase()}</span>
        <div>
          <h1>{user.displayName}</h1>
          <p className="muted">{user.isGuest ? "Guest profile" : user.email}</p>
        </div>
      </header>

      {user.isGuest && (
        <section className="card callout" aria-labelledby="save-h">
          <h2 id="save-h" tabIndex={-1}><Icon name="info" size={22} /> Keep your progress safe</h2>
          <p>You're using a guest profile. Your progress is stored on the server. This browser keeps your guest sign-in. Your guest access ends {daysLeft === null ? "after a while" : daysLeft <= 0 ? "today" : daysLeft === 1 ? "tomorrow" : `in ${daysLeft} days`}{endDate ? ` (${endDate})` : ""}. Signing out or clearing this browser’s data also ends access. Saving to an account keeps your work accessible.</p>
          <p>You don't have to register to keep learning. If you'd like to keep your progress, create a free account and everything you've done so far comes with you, on any device.</p>
          <RegisterForm submitLabel="Create my account" onDone={refreshProgress} />
        </section>
      )}

      <section className="card" aria-labelledby="learning-h">
        <h2 id="learning-h">Your learning</h2>
        <dl className="stats">
          <div><dt>Current grade</dt><dd>{world ? `Grade ${world.grade}: ${world.learnerTitle}` : `Grade ${profile.selectedGrade}`}</dd></div>
          <div><dt>Lessons completed</dt><dd>{t?.lessonsCompleted ?? "–"}</dd></div>
          <div><dt>Questions answered</dt><dd>{t?.questionsAnswered ?? "–"}</dd></div>
          <div><dt>Right first time</dt><dd>{t?.firstTryCorrect ?? "–"}</dd></div>
        </dl>
        <div className="row">
          <Link className="btn btn-ghost" to="/grades">Change grade</Link>
          <Link className="btn btn-ghost" to="/progress">See progress</Link>
        </div>
      </section>

      <section className="card" aria-labelledby="privacy-h">
        <h2 id="privacy-h">Your data</h2>
        <p>We store your nickname, sign-in details, settings and learning records. You can download your records or delete your profile in Settings. The privacy notice explains what happens to backups. <a href="/privacy">Read the privacy notice</a>.</p>
      </section>

      <SignOutButton />
    </div>
  );
}
