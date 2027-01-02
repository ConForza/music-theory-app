import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import type { CourseData } from "../state/app";
import { describeNode, lockReason, missingSteps } from "../lib/pathView";
import { Icon } from "./Icon";

/** Bottom sheet / dialog explaining a node: why it is locked, that it is coming soon, or how to replay it. */
export function NodeSheet({ data, nodeId, onClose }: { data: CourseData; nodeId: string; onClose: () => void }) {
  const node = data.nodes.get(nodeId)!;
  const p = data.progress.nodes[nodeId];
  const v = describeNode(node, p);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    // The sheet is portalled beside the app so the background can be inert without hiding the dialog.
    const app = document.getElementById("root");
    const wasInert = app?.inert;
    if (app) app.inert = true;
    const controls = () => [...dialog.querySelectorAll<HTMLElement>("a[href],button:not([disabled])")];
    (controls()[0] ?? dialog).focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      if (e.key !== "Tab") return;
      const focusable = controls();
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (!first || !last || active === dialog || !dialog.contains(active) || active === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last ?? dialog : first ?? dialog).focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (app) app.inert = wasInert ?? false;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [onClose]);

  const message =
    v.status === "locked" ? lockReason(p, data.titleOf, data.progress.nodes)
    : v.status === "coming_soon" ? "This one is still being written, so there is nothing to open yet. Everything marked ready is fully playable."
    : v.status === "completed" && v.explored ? (() => {
        const need = missingSteps(p?.waitingFor ?? [], data.progress.nodes).need;
        return `You completed this through Explore. It will count on your guided path once you finish ${need.length ? `“${need.map(data.titleOf).join("” and “")}”` : "the lessons before it"}.`;
      })()
    : v.status === "completed" ? "You've completed this. Practising again won't change your progress."
    : v.status === "review_available" ? "This lesson has been improved since you finished it. A quick refresher keeps it fresh."
    : "";

  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <span className={`pill status-${v.status}`}>{v.statusLabel}</span>
          {v.explored && <span className="pill pill-explored">Explored</span>}
          <span className="muted">{v.kindLabel} · about {node.estimatedMinutes} min</span>
        </div>
        <h2 id="sheet-title">{node.title}</h2>
        <p>{node.objective}</p>
        {message && <p className="sheet-note"><Icon name={v.status === "locked" ? "lock" : "info"} size={18} /> <span>{message}</span></p>}
        {node.practiceOnly && <p className="muted small">Practice only. This is not an official examination.</p>}
        <div className="sheet-actions">
          {v.openable && v.action && (
            <Link className="btn btn-primary" to={`/lesson/${node.id}`}>{v.action}</Link>
          )}
          {/* Flexible learning: an authored lesson ahead of the path can be explored; practice, checkpoints and assessments cannot. */}
          {v.status === "locked" && node.playKind === "lesson" && (
            <Link className="btn btn-ghost" to={`/lesson/${node.id}?explore=1`}>Explore this lesson anyway</Link>
          )}
          <button type="button" className="btn btn-quiet" onClick={onClose}>{v.openable ? "Not now" : "Got it"}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
