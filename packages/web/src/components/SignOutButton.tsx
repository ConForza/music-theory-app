import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ApiFailure, previewStatus, type SignOutIntent } from "../api/client";
import { useApp } from "../state/app";

/**
 * Signs out for real: stays signed in, with a visible error and retry, if the server could not be reached.
 *
 * Private preview (review of the PWA PR): if the preview gate blocks the request, the learner is NOT signed out. The app goes to the
 * preview sign-in page and comes back here with `?pending=signout`, where the unfinished sign-out is shown again. With `offerLeavePreview`,
 * a tester on a shared device can also end the device's preview access in the same step.
 */
export function SignOutButton({ offerLeavePreview = false }: { offerLeavePreview?: boolean }) {
  const { me, signOut } = useApp();
  const nav = useNavigate();
  const { search } = useLocation();
  // What was interrupted by the preview gate: a learner sign-out, or the combined "sign out and leave the preview" (review of the PWA PR).
  const pendingParam = new URLSearchParams(search).get("pending");
  const pending: SignOutIntent | null = pendingParam === "signout" || pendingParam === "leave-preview" ? pendingParam : null;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [guestExit, setGuestExit] = useState<SignOutIntent | null>(null);
  const [preview, setPreview] = useState(false);
  // The student release words the device's access as a class code, not a tester invitation.
  const [students, setStudents] = useState(false);

  useEffect(() => {
    if (!offerLeavePreview) return;
    let live = true;
    void previewStatus().then((s) => {
      if (!live) return;
      setPreview(s.preview && s.signedIn);
      setStudents(s.students);
    });
    return () => {
      live = false;
    };
  }, [offerLeavePreview]);

  function requestExit(intent: SignOutIntent) {
    if (me?.user.isGuest) {
      setError(null);
      setGuestExit(intent);
    } else {
      void go(intent);
    }
  }

  async function go(intent: SignOutIntent, discardGuestAccess = false) {
    setBusy(true);
    setError(null);
    try {
      await signOut(intent, discardGuestAccess);
      if (intent === "leave-preview") {
        // The gate ends this device's preview session and shows its sign-in page. The form lives outside React: signing out may already
        // be taking this page away.
        const form = Object.assign(document.createElement("form"), { method: "post", action: "/preview/signout" });
        form.hidden = true;
        document.body.appendChild(form);
        form.submit();
        return;
      }
      nav("/welcome", { replace: true });
    } catch (e) {
      setError(
        e instanceof ApiFailure && e.code === "preview_required"
          ? "This device's preview access has ended, so you are still signed in. Sign in to the preview again, then finish signing out."
          : e instanceof ApiFailure && e.isNetwork
            ? "You're offline, so we couldn't sign you out. You are still signed in on this device."
            : "We couldn't sign you out. You are still signed in on this device.",
      );
      setBusy(false);
    }
  }
  return (
    <div className="signout">
      {pending && !error && (
        <p className="callout card" role="alert">
          <strong>You haven't been signed out yet.</strong> Your preview access was renewed; tap below to finish
          {pending === "leave-preview" ? " signing out and leaving the preview on this device." : " signing out."}
        </p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {guestExit ? (
        <section className="card callout" aria-label="Before signing out as a guest">
          <h2>Keep your guest progress?</h2>
          <p>Signing out ends your access to this guest profile and its progress. Create an account first to keep learning where you left off.</p>
          <div className="row">
            <Link className="btn btn-primary" to="/profile#save-h" onClick={() => setGuestExit(null)}>Save progress to an account</Link>
            <button type="button" className="btn btn-ghost" onClick={() => setGuestExit(null)} disabled={busy}>Cancel</button>
            <button type="button" className="btn btn-quiet" onClick={() => void go(guestExit, true)} disabled={busy}>
              {guestExit === "leave-preview" ? "Discard guest access and leave" : "Discard guest access and sign out"}
            </button>
          </div>
        </section>
      ) : <button type="button" className={pending ? "btn btn-primary" : "btn btn-quiet"} onClick={() => requestExit(pending ?? "signout")} disabled={busy}>
        {pending === "leave-preview" ? "Finish signing out and leave the preview" : pending ? "Finish signing out" : error ? "Try signing out again" : "Sign out"}
      </button>}
      {preview && !guestExit && pending !== "leave-preview" && (
        <>
          <button type="button" className="btn btn-quiet" onClick={() => requestExit("leave-preview")} disabled={busy}>
            {students ? "Sign out and remove the class code from this device" : "Sign out and leave the preview on this device"}
          </button>
          <p className="muted small">
            {students ? "Use this on a shared device: the next person will need to type the class code again." : "Use this on a shared device: the next person will need their own tester name and password."}
          </p>
        </>
      )}
    </div>
  );
}
