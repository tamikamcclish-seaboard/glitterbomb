import { useEffect } from "react";
import type { DraftEmail } from "./types";

type EmailDraftPanelProps = {
  draftEmail: DraftEmail;
  onCopy: () => void;
  onClose: () => void;
};

export function EmailDraftPanel({ draftEmail, onCopy, onClose }: EmailDraftPanelProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const titleId = `tracker-email-title-${draftEmail.recordId}`;

  return (
    <div className="tracker-email-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button className="tracker-email-modal__backdrop" type="button" aria-label="Close transmission draft" onClick={onClose} />
      <section className="tracker-email-panel" aria-label="Generated transmission draft">
        <div className="tracker-email-panel__grabber" aria-hidden="true" />
        <div className="tracker-email-panel__header">
          <div>
            <div id={titleId} className="tracker-email-panel__title">
              {draftEmail.title}
            </div>
            <div className="tracker-email-panel__meta">Generated from command row {draftEmail.recordId}</div>
          </div>
          <div className="tracker-email-panel__actions">
            <button className="tracker-button tracker-button--primary" onClick={onCopy}>
              Copy Transmission
            </button>
            <button className="tracker-button tracker-button--secondary" onClick={onClose}>
              Close Panel
            </button>
          </div>
        </div>
        <textarea className="tracker-email-panel__body" readOnly value={draftEmail.body} />
      </section>
    </div>
  );
}