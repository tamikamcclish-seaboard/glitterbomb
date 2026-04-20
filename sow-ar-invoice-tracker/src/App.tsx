import { useEffect, useMemo, useState } from "react";
import { sampleData } from "./data/sample";
import { EmailDraftPanel, TrackerDetailPanel, TrackerTable, TrackerToolbar } from "./components/tracker";
import type { FieldErrors } from "./components/tracker/TrackerDetailPanel";
import type { DraftEmail, Filter } from "./components/tracker/types";
import { formatReviewStatus } from "./lib/lcarsCopy";
import { approvalDecisionEmail, pendingSOWFollowUp, rejectionDecisionEmail } from "./lib/emailTemplates";
import { computeRollup } from "./lib/rules";
import { loadSOWs, resetSOWs, saveSOWs } from "./lib/storage";
import type { DecisionHistoryEntry, SOWRecord } from "./types";
import "./App.css";

type ToastTone = "success" | "info" | "warning" | "error";

type ToastState = {
  message: string;
  tone: ToastTone;
};

function shouldAppendDecisionHistory(previousRecord: SOWRecord, nextRecord: SOWRecord): boolean {
  if (nextRecord.reviewStatus !== "Approved" && nextRecord.reviewStatus !== "Rejected") {
    return false;
  }

  return (
    previousRecord.reviewStatus !== nextRecord.reviewStatus ||
    previousRecord.decisionNotes !== nextRecord.decisionNotes ||
    previousRecord.amountSubmitted !== nextRecord.amountSubmitted ||
    previousRecord.financeRecordId !== nextRecord.financeRecordId
  );
}

function buildDecisionHistoryEntry(record: SOWRecord, decisionDate: string): DecisionHistoryEntry {
  const status = record.reviewStatus === "Rejected" ? "Rejected" : "Approved";

  return {
    id: crypto.randomUUID(),
    status,
    decisionDate,
    amountSubmitted: record.amountSubmitted,
    financeRecordId: record.financeRecordId,
    notes: record.decisionNotes,
  };
}

function computeDecisionFieldErrors(record: SOWRecord): FieldErrors | null {
  if (record.reviewStatus !== "Approved" && record.reviewStatus !== "Rejected") return null;
  const errors: FieldErrors = {};

  if (typeof record.amountSubmitted !== "number" || Number.isNaN(record.amountSubmitted)) {
    errors.amountSubmitted = "Enter a submitted amount before recording a decision.";
  }

  if (!record.financeRecordId?.trim()) {
    errors.financeRecordId = "Add the finance reference before recording a decision.";
  }

  return Object.keys(errors).length > 0 ? errors : null;
}

export default function App() {
  const [sows, setSows] = useState<SOWRecord[]>(() => loadSOWs() ?? sampleData);
  const [filter, setFilter] = useState<Filter>("All");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(() => (sampleData[0]?.id ?? null));
  const [draftEmail, setDraftEmail] = useState<DraftEmail | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [pendingValidation, setPendingValidation] = useState<{ errors: FieldErrors; intendedStatus: "Approved" | "Rejected"; intendedDecisionNotes?: string } | null>(null);

  useEffect(() => saveSOWs(sows), [sows]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setToast(null);
    }, 3500);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [toast]);

  const persistRecord = (updatedRecord: SOWRecord) => {
    setSows((prev) =>
      prev.map((record) => {
        if (record.id !== updatedRecord.id) {
          return record;
        }

        const decisionDate =
          updatedRecord.reviewStatus === "Approved" || updatedRecord.reviewStatus === "Rejected"
            ? updatedRecord.decisionDate ?? new Date().toISOString().slice(0, 10)
            : undefined;

        const nextRecord: SOWRecord = {
          ...updatedRecord,
          decisionDate,
          decisionHistory: updatedRecord.decisionHistory,
          lastUpdated: new Date().toISOString(),
        };

        if (!shouldAppendDecisionHistory(record, nextRecord) || !decisionDate) {
          return nextRecord;
        }

        const nextEntry = buildDecisionHistoryEntry(nextRecord, decisionDate);
        const latestEntry = record.decisionHistory[record.decisionHistory.length - 1];

        if (
          latestEntry &&
          latestEntry.status === nextEntry.status &&
          latestEntry.decisionDate === nextEntry.decisionDate &&
          latestEntry.amountSubmitted === nextEntry.amountSubmitted &&
          latestEntry.financeRecordId === nextEntry.financeRecordId &&
          latestEntry.notes === nextEntry.notes
        ) {
          return {
            ...nextRecord,
            decisionHistory: record.decisionHistory,
          };
        }

        return {
          ...nextRecord,
          decisionHistory: [...record.decisionHistory, nextEntry],
        };
      }),
    );
  };

  const rows = useMemo(() => {
    const normalizedQ = q.trim().toLowerCase();

    return sows
      .map((sow) => ({ sow, rollup: computeRollup(sow) }))
      .filter(({ sow, rollup }) => {
        if (normalizedQ) {
          const hay = `${sow.projectName} ${sow.projectId} ${sow.vendorName} ${sow.sowStatus} ${sow.reviewStatus} ${sow.financeRecordId ?? ""}`.toLowerCase();
          if (!hay.includes(normalizedQ)) return false;
        }

        switch (filter) {
          case "Pending SOW":
            return sow.sowStatus === "Requested";
          case "Decision Needed":
            return rollup.reviewRequired && (sow.reviewStatus === "Pending Review" || sow.reviewStatus === "Not Submitted" || sow.reviewStatus === "N/A");
          case "Rejected":
            return sow.reviewStatus === "Rejected";
          case "Amount Over SOW":
            return rollup.flags.includes("Submitted amount exceeds SOW value") || rollup.flags.includes("Cumulative requests exceed SOW value");
          case "Ready Closeout":
            return rollup.readyToClose;
          default:
            return true;
        }
      });
  }, [sows, filter, q]);

  const selectedRow = useMemo(() => {
    if (rows.length === 0) return null;
    return rows.find(({ sow }) => sow.id === selectedId) ?? rows[0];
  }, [rows, selectedId]);

  useEffect(() => {
    if (!selectedRow) {
      if (selectedId !== null) {
        setSelectedId(null);
      }
      return;
    }

    if (selectedRow.sow.id !== selectedId) {
      setSelectedId(selectedRow.sow.id);
    }
  }, [selectedId, selectedRow]);

  const createPendingSowEmail = (sow: SOWRecord) => {
    setDraftEmail({
      title: `Transmit SOW Follow-Up - ${sow.projectName}`,
      body: pendingSOWFollowUp({
        vendorName: sow.vendorName,
        projectName: sow.projectName,
        requestedDate: sow.sowRequestedDate,
        dueDate: sow.targetSowDueDate,
      }),
      recordId: sow.id,
    });
  };

  const createApprovalEmail = (sow: SOWRecord) => {
    const latestRequest = sow.paymentRequests[sow.paymentRequests.length - 1];
    const amount = sow.amountSubmitted ?? latestRequest?.amount ?? 0;
    const requestNumber = sow.financeRecordId ?? latestRequest?.requestNumber ?? sow.id;

    setDraftEmail({
      title: `Transmit Authorization - ${sow.projectName}`,
      body: approvalDecisionEmail({
        projectName: sow.projectName,
        vendorName: sow.vendorName,
        requestNumber,
        amount,
      }),
      recordId: sow.id,
    });
  };

  const createRejectionEmail = (sow: SOWRecord, reason: string) => {
    const latestRequest = sow.paymentRequests[sow.paymentRequests.length - 1];
    const amount = sow.amountSubmitted ?? latestRequest?.amount;
    const requestNumber = sow.financeRecordId ?? latestRequest?.requestNumber ?? sow.id;
    if (amount === undefined) return;

    setDraftEmail({
      title: `Transmit Declination - ${sow.projectName}`,
      body: rejectionDecisionEmail({
        projectName: sow.projectName,
        vendorName: sow.vendorName,
        requestNumber,
        amount,
        reason,
      }),
      recordId: sow.id,
    });
  };

  const quickApprove = (sow: SOWRecord) => {
    const nextRecord: SOWRecord = {
      ...sow,
      reviewStatus: "Approved",
      decisionNotes: sow.decisionNotes ?? "Authorized for finance execution.",
    };

    const fieldErrors = computeDecisionFieldErrors(nextRecord);
    if (fieldErrors) {
      setPendingValidation({ errors: fieldErrors, intendedStatus: "Approved", intendedDecisionNotes: nextRecord.decisionNotes });
      setToast({ message: "Populate the highlighted parameters to complete this command.", tone: "error" });
      return;
    }

    persistRecord(nextRecord);
    createApprovalEmail(nextRecord);
    setToast({ message: `Command state updated to ${formatReviewStatus("Approved")} and transmission draft opened.`, tone: "success" });
  };

  const quickReject = (sow: SOWRecord) => {
    const nextRecord: SOWRecord = {
      ...sow,
      reviewStatus: "Rejected",
      decisionNotes: sow.decisionNotes ?? "Declined pending correction or clarification.",
    };

    const fieldErrors = computeDecisionFieldErrors(nextRecord);
    if (fieldErrors) {
      setPendingValidation({ errors: fieldErrors, intendedStatus: "Rejected", intendedDecisionNotes: nextRecord.decisionNotes });
      setToast({ message: "Populate the highlighted parameters to complete this command.", tone: "error" });
      return;
    }

    persistRecord(nextRecord);
    createRejectionEmail(nextRecord, nextRecord.decisionNotes ?? "Declined pending correction or clarification.");
    setToast({ message: `Command state updated to ${formatReviewStatus("Rejected")} and transmission draft opened.`, tone: "success" });
  };

  const copyDraft = async () => {
    if (!draftEmail) return;

    try {
      await navigator.clipboard.writeText(draftEmail.body);
      setToast({ message: "Transmission copied to clipboard.", tone: "info" });
    } catch {
      setToast({ message: "Transmission copy failed. Copy the text manually.", tone: "warning" });
    }
  };

  return (
    <main className="tracker-app">
      {toast && (
        <div className={`tracker-toast tracker-toast--${toast.tone}`} role="status" aria-live="polite">
          {toast.message}
        </div>
      )}

      <header className="tracker-header">
        <div>
          <h1 className="tracker-title">LCARS</h1>
          <p className="tracker-subtitle">Library Computer Access/Retrieval System</p>
          <p className="tracker-subtitle-secondary">AI‑Assisted SOW‑to‑Invoice Compliance Dashboard</p>
        </div>
      </header>

      <TrackerToolbar
        filter={filter}
        query={q}
        onQueryChange={setQ}
        onFilterChange={setFilter}
        onAdd={() => {
          const id = `sow-${Math.random().toString(16).slice(2)}`;
          const now = new Date().toISOString();
          setSows((prev) => [
            {
              id,
              projectId: "NEW",
              projectName: "New Project",
              vendorName: "New Vendor",
              sowStatus: "Requested",
              sowRequestedDate: now.slice(0, 10),
              reviewStatus: "N/A",
              decisionHistory: [],
              paymentRequests: [],
              lastUpdated: now,
            },
            ...prev,
          ]);
        }}
        onReset={() => {
          resetSOWs();
          setSows(sampleData);
        }}
      />

      {draftEmail && (
        <EmailDraftPanel
          draftEmail={draftEmail}
          onCopy={copyDraft}
          onClose={() => {
            setDraftEmail(null);
          }}
        />
      )}

      {selectedRow && (
        <TrackerDetailPanel
          row={selectedRow}
          onSaveRecord={persistRecord}
          onShowToast={setToast}
          onPendingSowEmail={createPendingSowEmail}
          onQuickApprove={quickApprove}
          onQuickReject={quickReject}
          onApprovalEmail={createApprovalEmail}
          onRejectionEmail={createRejectionEmail}
          pendingValidation={pendingValidation ?? undefined}
          onValidationApplied={() => setPendingValidation(null)}
        />
      )}

      <TrackerTable
        rows={rows}
        selectedId={selectedRow?.sow.id ?? null}
        onSelectRow={setSelectedId}
        onPendingSowEmail={createPendingSowEmail}
        onApprovalEmail={createApprovalEmail}
        onRejectionEmail={createRejectionEmail}
      />

      <p className="tracker-footnote">
        Command Note: This prototype does not execute finance transactions. It tracks compliance context, command state, and the transmission response required to authorize or decline submitted amounts.
      </p>
    </main>
  );
}
