import { useRef } from "react";
import type { KeyboardEvent } from "react";
import type { SOWRecord } from "../../types";
import { formatFlag, formatReviewStatus, formatSowStatus } from "../../lib/lcarsCopy";
import type { TrackerRow } from "./types";

type TrackerTableProps = {
  rows: TrackerRow[];
  selectedId: string | null;
  onSelectRow: (recordId: string) => void;
  onPendingSowEmail: (sow: SOWRecord) => void;
  onApprovalEmail: (sow: SOWRecord) => void;
  onRejectionEmail: (sow: SOWRecord, reason: string) => void;
};

function getFlagTone(flag: string): string {
  const normalized = flag.toLowerCase();

  if (normalized.includes("blocked") || normalized.includes("over") || normalized.includes("rejected")) {
    return "tracker-flag tracker-flag--danger";
  }

  return "tracker-flag tracker-flag--default";
}

export function TrackerTable({ rows, selectedId, onSelectRow, onPendingSowEmail, onApprovalEmail, onRejectionEmail }: TrackerTableProps) {
  const rowRefs = useRef<Array<HTMLTableRowElement | null>>([]);

  const handleRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, rowIndex: number, recordId: string) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectRow(recordId);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const nextIndex = Math.min(rowIndex + 1, rows.length - 1);
      const nextRow = rows[nextIndex];
      if (!nextRow) return;
      onSelectRow(nextRow.sow.id);
      rowRefs.current[nextIndex]?.focus();
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      const previousIndex = Math.max(rowIndex - 1, 0);
      const previousRow = rows[previousIndex];
      if (!previousRow) return;
      onSelectRow(previousRow.sow.id);
      rowRefs.current[previousIndex]?.focus();
    }
  };

  return (
    <section className="tracker-table-shell">
      <table className="tracker-table" role="grid" aria-label="Command records">
        <thead>
          <tr>
            {[
              "Project",
              "Vendor",
              "SOW State",
              "SOW $",
              "Log $",
              "Review Cmd",
              "Command State",
              "Total Logged",
              "Remaining",
              "Final Log",
              "Alerts",
              "Transmit Actions",
            ].map((heading) => (
              <th key={heading} scope="col">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ sow, rollup }, rowIndex) => {
            const canRespond = rollup.reviewRequired || typeof sow.amountSubmitted === "number" || sow.paymentRequests.length > 0;
            const rejectionReason =
              sow.decisionNotes ??
              rollup.flags.find((flag) => flag.includes("decision") || flag.includes("rejected") || flag.includes("exceeds")) ??
              "The submitted amount does not align with the approved SOW.";

            return (
              <tr
                key={sow.id}
                ref={(element) => {
                  rowRefs.current[rowIndex] = element;
                }}
                className={sow.id === selectedId ? "tracker-table__row tracker-table__row--selected" : "tracker-table__row"}
                aria-selected={sow.id === selectedId}
                tabIndex={sow.id === selectedId ? 0 : -1}
                onClick={() => onSelectRow(sow.id)}
                onKeyDown={(event) => handleRowKeyDown(event, rowIndex, sow.id)}
              >
                <td>
                  <div className="tracker-project-name">{sow.projectName}</div>
                  <div className="tracker-project-id">{sow.projectId}</div>
                </td>
                <td>{sow.vendorName}</td>
                <td>{formatSowStatus(sow.sowStatus)}</td>
                <td>{typeof sow.sowAmount === "number" ? `$${sow.sowAmount.toFixed(2)}` : "—"}</td>
                <td>{typeof sow.amountSubmitted === "number" ? `$${sow.amountSubmitted.toFixed(2)}` : "—"}</td>
                <td>{rollup.reviewRequired ? "Required" : "Clear"}</td>
                <td>{formatReviewStatus(sow.reviewStatus)}</td>
                <td>${rollup.totalRequestedAmount.toFixed(2)}</td>
                <td>{rollup.remainingAuthorized === null ? "—" : `$${rollup.remainingAuthorized.toFixed(2)}`}</td>
                <td>{rollup.finalRequestReceived ? "Logged" : "Open"}</td>
                <td>
                  {rollup.flags.length === 0 ? (
                    <span className="tracker-empty">—</span>
                  ) : (
                    <ul className="tracker-flags-list">
                      {rollup.flags.slice(0, 3).map((flag, idx) => (
                        <li key={idx} className={getFlagTone(flag)}>
                          {formatFlag(flag)}
                        </li>
                      ))}
                      {rollup.flags.length > 3 && <li className="tracker-flag tracker-flag--default">+{rollup.flags.length - 3} additional alerts</li>}
                    </ul>
                  )}
                </td>
                <td>
                  <div className="tracker-action-stack">
                    <button
                      className="tracker-button tracker-button--secondary tracker-action-button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelectRow(sow.id);
                        onPendingSowEmail(sow);
                      }}
                      disabled={sow.sowStatus !== "Requested"}
                    >
                      Transmit SOW Follow-Up
                    </button>
                    <button
                      className="tracker-button tracker-button--secondary tracker-action-button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelectRow(sow.id);
                        onApprovalEmail(sow);
                      }}
                      disabled={!canRespond || sow.reviewStatus === "Approved"}
                    >
                      Transmit Authorization
                    </button>
                    <button
                      className="tracker-button tracker-button--secondary tracker-action-button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelectRow(sow.id);
                        onRejectionEmail(sow, rejectionReason);
                      }}
                      disabled={!canRespond || sow.reviewStatus === "Rejected"}
                    >
                      Transmit Declination
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={12} className="tracker-empty-row">
                No records match the current command parameters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}