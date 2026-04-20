import type { ComputedRollup, SOWRecord } from "../../types";

export type Filter = "All" | "Pending SOW" | "Decision Needed" | "Rejected" | "Amount Over SOW" | "Ready Closeout";

export type DraftEmail = {
  title: string;
  body: string;
  recordId: string;
};

export type TrackerRow = {
  sow: SOWRecord;
  rollup: ComputedRollup;
};