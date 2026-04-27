import { useEffect, useRef, useState } from "react";
import type { ReviewStatus, SOWRecord, SOWStatus } from "../../types";
import { formatFlag, formatPaymentRequestStatus, formatReviewStatus, formatSowStatus } from "../../lib/lcarsCopy";
import type { EvidenceType, TrackerRow } from "./types";
import { EvidenceDrawer } from "./EvidenceDrawer";
import { ReadinessBanner } from "./ReadinessBanner";

type TrackerDetailPanelProps = {
  row: TrackerRow;
  onSaveRecord: (record: SOWRecord) => void;
  onShowToast: (toast: { message: string; tone: "error" }) => void;
  onPendingSowEmail: (sow: SOWRecord) => void;
  onQuickApprove: (sow: SOWRecord) => void;
  onQuickReject: (sow: SOWRecord) => void;
  onApprovalEmail: (sow: SOWRecord) => void;
  onRejectionEmail: (sow: SOWRecord, reason: string) => void;
  pendingValidation?: { errors: FieldErrors; intendedStatus: "Approved" | "Rejected"; intendedDecisionNotes?: string };
  onValidationApplied?: () => void;
};

type EditableRecord = {
  projectName: string;
  vendorName: string;
  sowStatus: SOWStatus;
  reviewStatus: ReviewStatus;
  sowAmount: string;
  amountSubmitted: string;
  financeRecordId: string;
  decisionNotes: string;
  notes: string;
};

export type FieldErrors = {
  sowAmount?: string;
  amountSubmitted?: string;
  financeRecordId?: string;
};

function toEditableRecord(sow: SOWRecord): EditableRecord {
  return {
    projectName: sow.projectName,
    vendorName: sow.vendorName,
    sowStatus: sow.sowStatus,
    reviewStatus: sow.reviewStatus,
    sowAmount: typeof sow.sowAmount === "number" ? String(sow.sowAmount) : "",
    amountSubmitted: typeof sow.amountSubmitted === "number" ? String(sow.amountSubmitted) : "",
    financeRecordId: sow.financeRecordId ?? "",
    decisionNotes: sow.decisionNotes ?? "",
    notes: sow.notes ?? "",
  };
}

function currency(value: number | null | undefined): string {
  if (typeof value !== "number") return "—";
  return `$${value.toFixed(2)}`;
}

export function TrackerDetailPanel({ row, onSaveRecord, onShowToast, onPendingSowEmail, onQuickApprove, onQuickReject, onApprovalEmail, onRejectionEmail, pendingValidation, onValidationApplied }: TrackerDetailPanelProps) {
  const { sow, rollup } = row;
  const rejectionReason = sow.decisionNotes ?? rollup.flags.find((flag) => flag.includes("decision") || flag.includes("rejected") || flag.includes("exceeds")) ?? "The submitted amount does not align with the approved SOW.";
  const canRespond = rollup.reviewRequired || typeof sow.amountSubmitted === "number" || sow.paymentRequests.length > 0;
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<EditableRecord>(() => toEditableRecord(sow));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [activeEvidence, setActiveEvidence] = useState<EvidenceType | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const isEvidenceDrawerOpen = activeEvidence !== null;

  const toggleEvidence = (type: EvidenceType) => {
    setActiveEvidence((prev) => (prev === type ? null : type));
  };

  // Close drawer when the selected record changes
  useEffect(() => {
    setActiveEvidence(null);
    setDraft(toEditableRecord(sow));
    setIsEditing(false);
    setFieldErrors({});
  }, [sow.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync draft when sow data changes (same record)
  useEffect(() => {
    setDraft(toEditableRecord(sow));
  }, [sow]); // eslint-disable-line react-hooks/exhaustive-deps

  // Escape key closes the evidence drawer
  useEffect(() => {
    if (!isEvidenceDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveEvidence(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isEvidenceDrawerOpen]);

  useEffect(() => {
    if (!pendingValidation || Object.keys(pendingValidation.errors).length === 0) return;
    setIsEditing(true);
    setFieldErrors(pendingValidation.errors);
    setDraft((prev) => ({
      ...prev,
      reviewStatus: pendingValidation.intendedStatus,
      decisionNotes: prev.decisionNotes || (pendingValidation.intendedDecisionNotes ?? ""),
    }));
    onValidationApplied?.();
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [pendingValidation]); // eslint-disable-line react-hooks/exhaustive-deps

  const hasChanges =
    draft.projectName !== sow.projectName ||
    draft.vendorName !== sow.vendorName ||
    draft.sowStatus !== sow.sowStatus ||
    draft.reviewStatus !== sow.reviewStatus ||
    draft.sowAmount !== (typeof sow.sowAmount === "number" ? String(sow.sowAmount) : "") ||
    draft.amountSubmitted !== (typeof sow.amountSubmitted === "number" ? String(sow.amountSubmitted) : "") ||
    draft.financeRecordId !== (sow.financeRecordId ?? "") ||
    draft.decisionNotes !== (sow.decisionNotes ?? "") ||
    draft.notes !== (sow.notes ?? "");

  const saveDraft = () => {
    const trimmedSowAmount = draft.sowAmount.trim();
    const parsedSowAmount = trimmedSowAmount === "" ? undefined : Number(trimmedSowAmount);
    const trimmedSubmittedAmount = draft.amountSubmitted.trim();
    const parsedSubmittedAmount = trimmedSubmittedAmount === "" ? undefined : Number(trimmedSubmittedAmount);
    const nextFieldErrors: FieldErrors = {};

    if (trimmedSowAmount !== "" && Number.isNaN(parsedSowAmount)) {
      nextFieldErrors.sowAmount = "Enter a valid SOW amount.";
    }

    if (trimmedSubmittedAmount !== "" && Number.isNaN(parsedSubmittedAmount)) {
      nextFieldErrors.amountSubmitted = "Enter a valid submitted amount.";
    }

    if ((draft.reviewStatus === "Approved" || draft.reviewStatus === "Rejected") && parsedSubmittedAmount === undefined) {
      nextFieldErrors.amountSubmitted = "Enter a submitted amount before recording a decision.";
    }

    if ((draft.reviewStatus === "Approved" || draft.reviewStatus === "Rejected") && draft.financeRecordId.trim() === "") {
      nextFieldErrors.financeRecordId = "Add the finance reference before recording a decision.";
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      onShowToast({ message: "Fix the highlighted fields before saving.", tone: "error" });
      return;
    }

    setFieldErrors({});

    onSaveRecord({
      ...sow,
      projectName: draft.projectName.trim() || sow.projectName,
      vendorName: draft.vendorName.trim() || sow.vendorName,
      sowStatus: draft.sowStatus,
      reviewStatus: draft.reviewStatus,
      sowAmount: parsedSowAmount,
      amountSubmitted: parsedSubmittedAmount,
      financeRecordId: draft.financeRecordId.trim() || undefined,
      decisionNotes: draft.decisionNotes.trim() || undefined,
      notes: draft.notes.trim() || undefined,
    });
    setIsEditing(false);
  };

  return (
    <section ref={sectionRef} className={`tracker-detail-panel${isEvidenceDrawerOpen ? " tracker-detail-panel--drawer-open" : ""}`} aria-label="Selected command record details">
      {isEvidenceDrawerOpen && (
        <EvidenceDrawer evidenceType={activeEvidence!} record={sow} onClose={() => setActiveEvidence(null)} />
      )}
      <div className="tracker-detail-panel__header">
        <div>
          <p className="tracker-detail-panel__eyebrow">Command Record</p>
          {isEditing ? (
            <div className="tracker-detail-panel__form-grid">
              <label className="tracker-detail-panel__field">
                <span className="tracker-detail-panel__field-label">Project name</span>
                <input className="tracker-input" value={draft.projectName} onChange={(event) => setDraft((prev) => ({ ...prev, projectName: event.target.value }))} />
              </label>
              <label className="tracker-detail-panel__field">
                <span className="tracker-detail-panel__field-label">Vendor name</span>
                <input className="tracker-input" value={draft.vendorName} onChange={(event) => setDraft((prev) => ({ ...prev, vendorName: event.target.value }))} />
              </label>
              <label className="tracker-detail-panel__field">
                <span className="tracker-detail-panel__field-label">Finance log reference</span>
                <input
                  className={fieldErrors.financeRecordId ? "tracker-input tracker-input--error" : "tracker-input"}
                  value={draft.financeRecordId}
                  aria-invalid={fieldErrors.financeRecordId ? "true" : undefined}
                  onChange={(event) => {
                    setDraft((prev) => ({ ...prev, financeRecordId: event.target.value }));
                    setFieldErrors((prev) => ({ ...prev, financeRecordId: undefined }));
                  }}
                />
                {fieldErrors.financeRecordId && <span className="tracker-field-error">{fieldErrors.financeRecordId}</span>}
              </label>
            </div>
          ) : (
            <>
              <h2 className="tracker-detail-panel__title">{sow.projectName}</h2>
              <p className="tracker-detail-panel__meta">
                {sow.projectId} · {sow.vendorName}
                {sow.financeRecordId ? ` · ${sow.financeRecordId}` : ""}
              </p>
            </>
          )}
        </div>
        <div className="tracker-detail-panel__actions">
          {isEditing ? (
            <>
              <button className="tracker-button tracker-button--primary" onClick={saveDraft} disabled={!hasChanges}>
                Execute Update
              </button>
              <button
                className="tracker-button tracker-button--secondary"
                onClick={() => {
                  setDraft(toEditableRecord(sow));
                  setIsEditing(false);
                }}
              >
                Clear Modifications
              </button>
            </>
          ) : (
            <button className="tracker-button tracker-button--primary" onClick={() => setIsEditing(true)}>
              Modify Record
            </button>
          )}
          <button className="tracker-button tracker-button--secondary" onClick={() => onPendingSowEmail(sow)} disabled={sow.sowStatus !== "Requested"}>
            Transmit SOW Follow-Up
          </button>
          <button className="tracker-button tracker-button--secondary" onClick={() => onApprovalEmail(sow)} disabled={!canRespond || sow.reviewStatus === "Approved"}>
            Transmit Authorization
          </button>
          <button className="tracker-button tracker-button--secondary" onClick={() => onRejectionEmail(sow, rejectionReason)} disabled={!canRespond || sow.reviewStatus === "Rejected"}>
            Transmit Declination
          </button>
        </div>
      </div>

      {/* Evidence / Artifacts chip bar */}
      <div className="evidence-chips" role="group" aria-label="Evidence artifacts">
        <span className="evidence-chips__label">EVIDENCE / ARTIFACTS</span>
        {(
          [
            { type: "sow" as EvidenceType, label: "SOW PDF" },
            { type: "changeOrders" as EvidenceType, label: "CHANGE ORDERS" },
            { type: "invoice" as EvidenceType, label: "INVOICE" },
            { type: "approvals" as EvidenceType, label: "APPROVALS" },
          ] as const
        ).map(({ type, label }) => (
          <button
            key={type}
            className={`evidence-chip${activeEvidence === type ? " evidence-chip--active" : ""}`}
            onClick={() => toggleEvidence(type)}
            aria-pressed={activeEvidence === type}
          >
            {activeEvidence === type && <span className="evidence-chip__dot" aria-hidden="true">●</span>}
            {label}
          </button>
        ))}
      </div>

      {!isEditing && (
        <div className="tracker-decision-bar" aria-label="Command decision shortcuts">
          <div>
            <p className="tracker-detail-section__title tracker-decision-bar__title">Command Decision</p>
            <p className="tracker-decision-bar__text">Set the command state and open the matching transmission draft in one step.</p>
          </div>
          <div className="tracker-decision-bar__actions">
            <button className="tracker-button tracker-button--primary" onClick={() => onQuickApprove(sow)} disabled={!canRespond || sow.reviewStatus === "Approved"}>
              Authorize and Draft Transmission
            </button>
            <button className="tracker-button tracker-button--secondary" onClick={() => onQuickReject(sow)} disabled={!canRespond || sow.reviewStatus === "Rejected"}>
              Decline and Draft Transmission
            </button>
          </div>
        </div>
      )}

      {/* Command Readiness Assessment */}
      {!isEditing && (
        <div style={{ marginBottom: "16px" }}>
          <ReadinessBanner record={sow} />
        </div>
      )}

      <div className="tracker-detail-grid">
        <article className="tracker-detail-card">
          <p className="tracker-detail-card__label">SOW state</p>
          {isEditing ? (
            <select className="tracker-input" value={draft.sowStatus} onChange={(event) => setDraft((prev) => ({ ...prev, sowStatus: event.target.value as SOWStatus }))}>
              <option value="Requested">Requested</option>
              <option value="Received">Received</option>
              <option value="Approved">Approved</option>
              <option value="Superseded">Superseded</option>
              <option value="Closed">Closed</option>
            </select>
          ) : (
            <p className="tracker-detail-card__value">{formatSowStatus(sow.sowStatus)}</p>
          )}
        </article>
        <article className="tracker-detail-card">
          <p className="tracker-detail-card__label">Command state</p>
          {isEditing ? (
            <select className="tracker-input" value={draft.reviewStatus} onChange={(event) => setDraft((prev) => ({ ...prev, reviewStatus: event.target.value as ReviewStatus }))}>
              <option value="N/A">N/A</option>
              <option value="Not Submitted">Not Submitted</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          ) : (
            <p className="tracker-detail-card__value">{formatReviewStatus(sow.reviewStatus)}</p>
          )}
        </article>
        <article className="tracker-detail-card">
          <p className="tracker-detail-card__label">SOW amount</p>
          {isEditing ? (
            <>
              <input
                className={fieldErrors.sowAmount ? "tracker-input tracker-input--error" : "tracker-input"}
                inputMode="decimal"
                value={draft.sowAmount}
                aria-invalid={fieldErrors.sowAmount ? "true" : undefined}
                onChange={(event) => {
                  setDraft((prev) => ({ ...prev, sowAmount: event.target.value }));
                  setFieldErrors((prev) => ({ ...prev, sowAmount: undefined }));
                }}
                placeholder="0.00"
              />
              {fieldErrors.sowAmount && <span className="tracker-field-error">{fieldErrors.sowAmount}</span>}
            </>
          ) : (
            <p className="tracker-detail-card__value">{currency(sow.sowAmount)}</p>
          )}
        </article>
        <article className="tracker-detail-card">
          <p className="tracker-detail-card__label">Logged amount</p>
          {isEditing ? (
            <>
              <input
                className={fieldErrors.amountSubmitted ? "tracker-input tracker-input--error" : "tracker-input"}
                inputMode="decimal"
                value={draft.amountSubmitted}
                aria-invalid={fieldErrors.amountSubmitted ? "true" : undefined}
                onChange={(event) => {
                  setDraft((prev) => ({ ...prev, amountSubmitted: event.target.value }));
                  setFieldErrors((prev) => ({ ...prev, amountSubmitted: undefined }));
                }}
                placeholder="0.00"
              />
              {fieldErrors.amountSubmitted && <span className="tracker-field-error">{fieldErrors.amountSubmitted}</span>}
            </>
          ) : (
            <p className="tracker-detail-card__value">{currency(sow.amountSubmitted)}</p>
          )}
        </article>
      </div>

      <div className="tracker-detail-grid tracker-detail-grid--secondary">
        <article className="tracker-detail-card">
          <p className="tracker-detail-card__label">Total logged</p>
          <p className="tracker-detail-card__value">{currency(rollup.totalRequestedAmount)}</p>
        </article>
        <article className="tracker-detail-card">
          <p className="tracker-detail-card__label">Remaining balance</p>
          <p className="tracker-detail-card__value">{currency(rollup.remainingAuthorized)}</p>
        </article>
      </div>

      <div className="tracker-detail-grid tracker-detail-grid--secondary">
        <article className="tracker-detail-card">
          <p className="tracker-detail-card__label">Final log</p>
          <p className="tracker-detail-card__value">{rollup.finalRequestReceived ? "Logged" : "Open"}</p>
        </article>
        <article className="tracker-detail-card">
          <p className="tracker-detail-card__label">Command date</p>
          <p className="tracker-detail-card__value">{sow.decisionDate ?? "—"}</p>
        </article>
      </div>

      <div className="tracker-detail-columns">
        <article className="tracker-detail-section">
          <h3 className="tracker-detail-section__title">Alert Log</h3>
          {rollup.flags.length === 0 ? (
            <p className="tracker-detail-section__empty">No active alerts.</p>
          ) : (
            <ul className="tracker-detail-section__list">
              {rollup.flags.map((flag, index) => (
                <li key={`${sow.id}-${index}`}>{formatFlag(flag)}</li>
              ))}
            </ul>
          )}
        </article>

        <article className="tracker-detail-section">
          <h3 className="tracker-detail-section__title">Finance Log</h3>
          {sow.paymentRequests.length === 0 ? (
            <p className="tracker-detail-section__empty">No finance log entries recorded.</p>
          ) : (
            <ul className="tracker-detail-section__list">
              {sow.paymentRequests.map((request) => (
                <li key={request.id}>
                  {request.requestNumber} · {currency(request.amount)} · {formatPaymentRequestStatus(request.status)}
                  {request.isFinal ? " · Final Logged" : ""}
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>

      <div className="tracker-detail-notes">
        <h3 className="tracker-detail-section__title">Command Log</h3>
        {sow.decisionHistory.length === 0 ? (
          <p className="tracker-detail-section__empty">No command decisions logged yet.</p>
        ) : (
          <ol className="tracker-history-list">
            {[...sow.decisionHistory].reverse().map((entry) => (
              <li key={entry.id} className="tracker-history-item">
                <div className="tracker-history-item__header">
                  <span className={entry.status === "Approved" ? "tracker-history-badge tracker-history-badge--approved" : "tracker-history-badge tracker-history-badge--rejected"}>
                    {formatReviewStatus(entry.status)}
                  </span>
                  <span className="tracker-history-item__date">{entry.decisionDate}</span>
                </div>
                <p className="tracker-history-item__meta">
                  {entry.amountSubmitted !== undefined ? currency(entry.amountSubmitted) : "—"}
                  {entry.financeRecordId ? ` · ${entry.financeRecordId}` : ""}
                </p>
                <p className="tracker-history-item__notes">{entry.notes || "No command notes recorded for this decision."}</p>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="tracker-detail-notes">
        <h3 className="tracker-detail-section__title">Command Notes</h3>
        {isEditing ? (
          <textarea
            className="tracker-input tracker-detail-panel__notes-input"
            value={draft.decisionNotes}
            onChange={(event) => setDraft((prev) => ({ ...prev, decisionNotes: event.target.value }))}
            placeholder="Log the command rationale for authorization or declination"
          />
        ) : (
          <p className="tracker-detail-section__empty">{sow.decisionNotes || "No command notes recorded."}</p>
        )}
      </div>

      <div className="tracker-detail-notes">
        <h3 className="tracker-detail-section__title">Internal Log</h3>
        {isEditing ? (
          <textarea
            className="tracker-input tracker-detail-panel__notes-input"
            value={draft.notes}
            onChange={(event) => setDraft((prev) => ({ ...prev, notes: event.target.value }))}
            placeholder="Log internal compliance or audit context for this record"
          />
        ) : (
          <p className="tracker-detail-section__empty">{sow.notes || "No internal log entries recorded."}</p>
        )}
      </div>
    </section>
  );
}