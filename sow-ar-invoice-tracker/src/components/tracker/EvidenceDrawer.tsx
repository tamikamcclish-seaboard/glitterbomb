import { useState } from "react";
import type { SOWRecord } from "../../types";
import type { EvidenceType } from "./types";
import { ReadinessBanner } from "./ReadinessBanner";

type EvidenceDrawerProps = {
  evidenceType: EvidenceType;
  record: SOWRecord;
  onClose: () => void;
};

type InvoiceSubTab = "summary" | "lineItems";
type CoSubTab = "summary" | "coList";

const EVIDENCE_LABELS: Record<EvidenceType, string> = {
  sow: "SOW / PDF DOCUMENT",
  changeOrders: "CHANGE ORDERS",
  invoice: "INVOICE",
  approvals: "APPROVALS",
};

function currency(value: number | null | undefined): string {
  if (typeof value !== "number") return "—";
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function SowContent({ record }: { record: SOWRecord }) {
  return (
    <div className="evidence-drawer__body">
      <p className="evidence-drawer__section-label">DOCUMENT METADATA</p>
      <div className="evidence-drawer__field-grid">
        <div className="evidence-drawer__field">
          <span className="evidence-drawer__field-label">SOW Title</span>
          <span className="evidence-drawer__field-value">{record.sowTitle ?? "—"}</span>
        </div>
        <div className="evidence-drawer__field">
          <span className="evidence-drawer__field-label">SOW Version</span>
          <span className="evidence-drawer__field-value">{record.sowVersion ?? "—"}</span>
        </div>
        <div className="evidence-drawer__field">
          <span className="evidence-drawer__field-label">Effective Date</span>
          <span className="evidence-drawer__field-value">{record.sowEffectiveDate ?? "—"}</span>
        </div>
        <div className="evidence-drawer__field">
          <span className="evidence-drawer__field-label">End Date</span>
          <span className="evidence-drawer__field-value">{record.sowEndDate ?? "—"}</span>
        </div>
        <div className="evidence-drawer__field">
          <span className="evidence-drawer__field-label">Authorized Amount</span>
          <span className="evidence-drawer__field-value evidence-drawer__field-value--highlight">{currency(record.sowAmount)}</span>
        </div>
        <div className="evidence-drawer__field">
          <span className="evidence-drawer__field-label">Status</span>
          <span className="evidence-drawer__field-value">{record.sowStatus}</span>
        </div>
      </div>

      {record.sowLink ? (
        <div className="evidence-drawer__action-zone">
          <p className="evidence-drawer__section-label">DOCUMENT LINK</p>
          <a
            href={record.sowLink}
            target="_blank"
            rel="noopener noreferrer"
            className="tracker-button tracker-button--secondary evidence-drawer__link-btn"
          >
            ▶ OPEN SOW DOCUMENT
          </a>
        </div>
      ) : (
        <div className="evidence-drawer__placeholder">
          <span className="evidence-drawer__placeholder-icon">◈</span>
          <p>No SOW document link on file.</p>
          <p className="evidence-drawer__placeholder-sub">Attach a document URL to the record to enable direct access.</p>
        </div>
      )}
    </div>
  );
}

function ChangeOrdersContent({ record }: { record: SOWRecord }) {
  const [subTab, setSubTab] = useState<CoSubTab>("summary");

  return (
    <div className="evidence-drawer__body">
      <div className="evidence-drawer__subtab-bar">
        <button
          className={`evidence-drawer__subtab${subTab === "summary" ? " evidence-drawer__subtab--active" : ""}`}
          onClick={() => setSubTab("summary")}
        >
          SUMMARY
        </button>
        <button
          className={`evidence-drawer__subtab${subTab === "coList" ? " evidence-drawer__subtab--active" : ""}`}
          onClick={() => setSubTab("coList")}
        >
          CO LIST
        </button>
      </div>

      {subTab === "summary" && (
        <>
          <p className="evidence-drawer__section-label">CHANGE ORDER SUMMARY</p>
          <div className="evidence-drawer__field-grid">
            <div className="evidence-drawer__field">
              <span className="evidence-drawer__field-label">Original SOW Amount</span>
              <span className="evidence-drawer__field-value">{currency(record.sowAmount)}</span>
            </div>
            <div className="evidence-drawer__field">
              <span className="evidence-drawer__field-label">Vendor</span>
              <span className="evidence-drawer__field-value">{record.vendorName}</span>
            </div>
            <div className="evidence-drawer__field">
              <span className="evidence-drawer__field-label">SOW Version</span>
              <span className="evidence-drawer__field-value">{record.sowVersion ?? "—"}</span>
            </div>
          </div>
          <div className="evidence-drawer__placeholder evidence-drawer__placeholder--sm">
            <span className="evidence-drawer__placeholder-icon">◈</span>
            <p>Change order data not yet integrated.</p>
            <p className="evidence-drawer__placeholder-sub">CO tracking will display approved amendments here when wired.</p>
          </div>
        </>
      )}

      {subTab === "coList" && (
        <div className="evidence-drawer__placeholder">
          <span className="evidence-drawer__placeholder-icon">◈</span>
          <p>No change orders on file.</p>
          <p className="evidence-drawer__placeholder-sub">Approved change orders will appear here when imported.</p>
        </div>
      )}
    </div>
  );
}

function InvoiceContent({ record }: { record: SOWRecord }) {
  const [subTab, setSubTab] = useState<InvoiceSubTab>("summary");
  const latestRequest = record.paymentRequests[record.paymentRequests.length - 1];

  return (
    <div className="evidence-drawer__body">
      <div className="evidence-drawer__subtab-bar">
        <button
          className={`evidence-drawer__subtab${subTab === "summary" ? " evidence-drawer__subtab--active" : ""}`}
          onClick={() => setSubTab("summary")}
        >
          SUMMARY
        </button>
        <button
          className={`evidence-drawer__subtab${subTab === "lineItems" ? " evidence-drawer__subtab--active" : ""}`}
          onClick={() => setSubTab("lineItems")}
        >
          LINE ITEMS
        </button>
      </div>

      {subTab === "summary" && (
        <>
          <p className="evidence-drawer__section-label">INVOICE SUMMARY</p>
          <div className="evidence-drawer__field-grid">
            <div className="evidence-drawer__field">
              <span className="evidence-drawer__field-label">Finance Reference</span>
              <span className="evidence-drawer__field-value evidence-drawer__field-value--highlight">
                {record.financeRecordId ?? "—"}
              </span>
            </div>
            <div className="evidence-drawer__field">
              <span className="evidence-drawer__field-label">Amount Submitted</span>
              <span className="evidence-drawer__field-value evidence-drawer__field-value--highlight">
                {currency(record.amountSubmitted)}
              </span>
            </div>
            <div className="evidence-drawer__field">
              <span className="evidence-drawer__field-label">Date Submitted</span>
              <span className="evidence-drawer__field-value">{record.amountSubmittedDate ?? "—"}</span>
            </div>
            <div className="evidence-drawer__field">
              <span className="evidence-drawer__field-label">Latest Request #</span>
              <span className="evidence-drawer__field-value">{latestRequest?.requestNumber ?? "—"}</span>
            </div>
            <div className="evidence-drawer__field">
              <span className="evidence-drawer__field-label">Latest Request Status</span>
              <span className="evidence-drawer__field-value">{latestRequest?.status ?? "—"}</span>
            </div>
            <div className="evidence-drawer__field">
              <span className="evidence-drawer__field-label">Is Final Submission</span>
              <span className="evidence-drawer__field-value">{latestRequest ? (latestRequest.isFinal ? "Yes" : "No") : "—"}</span>
            </div>
          </div>
        </>
      )}

      {subTab === "lineItems" && (
        <>
          <p className="evidence-drawer__section-label">PAYMENT REQUESTS</p>
          {record.paymentRequests.length === 0 ? (
            <div className="evidence-drawer__placeholder">
              <span className="evidence-drawer__placeholder-icon">◈</span>
              <p>No payment requests logged.</p>
              <p className="evidence-drawer__placeholder-sub">Finance log entries will appear here when recorded.</p>
            </div>
          ) : (
            <ul className="evidence-drawer__list">
              {record.paymentRequests.map((req) => (
                <li key={req.id} className="evidence-drawer__list-item">
                  <div className="evidence-drawer__list-item-header">
                    <span className="evidence-drawer__list-item-id">{req.requestNumber}</span>
                    <span className="evidence-drawer__list-item-amount">{currency(req.amount)}</span>
                  </div>
                  <div className="evidence-drawer__list-item-meta">
                    <span>{req.requestDate}</span>
                    {req.requestPeriod && <span>· {req.requestPeriod}</span>}
                    <span>· {req.status}</span>
                    {req.isFinal && <span className="evidence-drawer__list-item-badge">FINAL</span>}
                  </div>
                  {req.notes && <p className="evidence-drawer__list-item-notes">{req.notes}</p>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function ApprovalsContent({ record }: { record: SOWRecord }) {
  return (
    <div className="evidence-drawer__body">
      <p className="evidence-drawer__section-label">COMMAND DECISION</p>
      <div className="evidence-drawer__field-grid">
        <div className="evidence-drawer__field">
          <span className="evidence-drawer__field-label">Review Status</span>
          <span
            className={`evidence-drawer__field-value evidence-drawer__field-value--status evidence-drawer__field-value--status-${record.reviewStatus.toLowerCase().replace(/\s+/g, "-")}`}
          >
            {record.reviewStatus}
          </span>
        </div>
        <div className="evidence-drawer__field">
          <span className="evidence-drawer__field-label">Decision Date</span>
          <span className="evidence-drawer__field-value">{record.decisionDate ?? "—"}</span>
        </div>
        <div className="evidence-drawer__field evidence-drawer__field--full">
          <span className="evidence-drawer__field-label">Decision Notes</span>
          <span className="evidence-drawer__field-value">{record.decisionNotes ?? "—"}</span>
        </div>
      </div>

      {record.decisionHistory.length > 0 && (
        <>
          <p className="evidence-drawer__section-label evidence-drawer__section-label--spaced">DECISION HISTORY</p>
          <ul className="evidence-drawer__list">
            {[...record.decisionHistory].reverse().map((entry) => (
              <li key={entry.id} className="evidence-drawer__list-item">
                <div className="evidence-drawer__list-item-header">
                  <span
                    className={`evidence-drawer__list-item-badge evidence-drawer__list-item-badge--${entry.status.toLowerCase()}`}
                  >
                    {entry.status}
                  </span>
                  <span className="evidence-drawer__list-item-amount">{currency(entry.amountSubmitted)}</span>
                </div>
                <div className="evidence-drawer__list-item-meta">
                  <span>{entry.decisionDate}</span>
                  {entry.financeRecordId && <span>· {entry.financeRecordId}</span>}
                </div>
                {entry.notes && <p className="evidence-drawer__list-item-notes">{entry.notes}</p>}
              </li>
            ))}
          </ul>
        </>
      )}

      {record.decisionHistory.length === 0 && (
        <div className="evidence-drawer__placeholder">
          <span className="evidence-drawer__placeholder-icon">◈</span>
          <p>No command decisions logged yet.</p>
          <p className="evidence-drawer__placeholder-sub">Decision history will appear here once a command decision is recorded.</p>
        </div>
      )}
    </div>
  );
}

export function EvidenceDrawer({ evidenceType, record, onClose }: EvidenceDrawerProps) {
  return (
    <aside
      className="evidence-drawer"
      aria-label={`Evidence: ${EVIDENCE_LABELS[evidenceType]}`}
      role="complementary"
    >
      {/* LCARS curved top-right cap */}
      <div className="evidence-drawer__header">
        <div className="evidence-drawer__header-label">
          <span className="evidence-drawer__header-eyebrow">EVIDENCE / ARTIFACTS</span>
          <span className="evidence-drawer__header-title">{EVIDENCE_LABELS[evidenceType]}</span>
        </div>
        <button
          className="evidence-drawer__close"
          onClick={onClose}
          aria-label="Close evidence drawer"
        >
          ✕
        </button>
      </div>

      <div className="evidence-drawer__record-ref">
        <span className="evidence-drawer__record-id">{record.projectId}</span>
        <span className="evidence-drawer__record-name">{record.projectName}</span>
      </div>

      <div className="evidence-drawer__content">
        {evidenceType === "sow" && <SowContent record={record} />}
        {evidenceType === "changeOrders" && <ChangeOrdersContent record={record} />}
        {evidenceType === "invoice" && <InvoiceContent record={record} />}
        {evidenceType === "approvals" && <ApprovalsContent record={record} />}
      </div>

      <div className="evidence-drawer__footer">
        <ReadinessBanner record={record} compact />
      </div>
    </aside>
  );
}
