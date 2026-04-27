import { SOWRecord } from "../types";

export const sampleData: SOWRecord[] = [
  {
    id: "sow-001",
    projectId: "P-1456",
    projectName: "Orderful B2B EDI Managed Service",
    vendorName: "Orderful",
    sowStatus: "Requested",
    sowRequestedDate: "2026-04-08",
    targetSowDueDate: "2026-04-15",
    arStatus: "N/A",
    invoices: [],
    notes: "Awaiting draft SOW from vendor.",
    lastUpdated: new Date().toISOString()
  },
  {
    id: "sow-002",
    projectId: "P-1359",
    projectName: "JDE Maintenance Enhancements",
    vendorName: "Grant Thornton",
    sowStatus: "Approved",
    sowAmount: 26250,
    sowVersion: "v1",
    arStatus: "Submitted",
    arSubmittedDate: "2026-03-05",
    invoices: [
      {
        id: "inv-100",
        invoiceNumber: "GT-INV-100",
        invoiceDate: "2026-03-31",
        invoicePeriod: "2026-03",
        amount: 8750,
        isFinal: false,
        status: "Received"
      }
    ],
    lastUpdated: new Date().toISOString()
  },
  {
    id: "sow-003",
    projectId: "P-1463",
    projectName: "SBE Medius Alignment",
    vendorName: "Medius",
    sowStatus: "Approved",
    sowAmount: 4800,
    arStatus: "N/A",
    invoices: [
      {
        id: "inv-200",
        invoiceNumber: "MED-APR-01",
        invoiceDate: "2026-04-01",
        invoicePeriod: "2026-04",
        amount: 2400,
        isFinal: false,
        status: "Approved for AP"
      },
      {
        id: "inv-201",
        invoiceNumber: "MED-MAY-01",
        invoiceDate: "2026-05-01",
        invoicePeriod: "2026-05",
        amount: 2400,
        isFinal: true,
        status: "Approved for AP"
      }
    ],
    lastUpdated: new Date().toISOString()
  }
];

export const SEED_RECORDS: SOWRecord[] = sampleData;
