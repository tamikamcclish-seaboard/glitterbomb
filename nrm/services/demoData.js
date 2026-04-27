// Demo seed data for Natural Resource Management app
// This data is fictional and for demo purposes only

window.DEMO_SUBMISSIONS = [
  {
    submissionId: "NRM-1001",
    submissionName: "Guymon – March Water Usage",
    facilityLocation: "Guymon",
    reportingPeriodStart: "2026-03-01",
    reportingPeriodEnd: "2026-03-31",
    resourceType: "Water",
    quantity: 1245000,
    unitOfMeasure: "Gallons",
    dataSource: "Meter Reading",
    status: "Submitted",
    submittedBy: "Operations Analyst",
    submissionDate: "2026-03-31",
    commentsNotes:
      "Includes sanitation and production water usage for the March reporting cycle.",
    lastUpdated: "2026-03-31T15:45:00Z",
    distributionHistory: [
      {
        destination: "Reporting Feed",
        result: "Success",
        timestamp: "2026-03-31T15:45:00Z"
      }
    ]
  },
  {
    submissionId: "NRM-1002",
    submissionName: "STF – Q1 Energy Consumption",
    facilityLocation: "Seaboard Triumph Foods",
    reportingPeriodStart: "2026-01-01",
    reportingPeriodEnd: "2026-03-31",
    resourceType: "Energy",
    quantity: 982300,
    unitOfMeasure: "kWh",
    dataSource: "System Extract",
    status: "Submitted",
    submittedBy: "Facilities Manager",
    submissionDate: "2026-04-05",
    commentsNotes:
      "Quarterly roll-up across all production lines for Q1.",
    lastUpdated: "2026-04-05T10:27:00Z",
    distributionHistory: [
      {
        destination: "Email",
        result: "Success",
        timestamp: "2026-04-05T10:25:00Z"
      },
      {
        destination: "SharePoint",
        result: "Success",
        timestamp: "2026-04-05T10:27:00Z"
      }
    ]
  },
  {
    submissionId: "NRM-1003",
    submissionName: "Daily's – April Fuel (Draft)",
    facilityLocation: "Daily's",
    reportingPeriodStart: "2026-04-01",
    reportingPeriodEnd: "2026-04-12",
    resourceType: "Fuel",
    quantity: 18400,
    unitOfMeasure: "MMBtu",
    dataSource: "Invoice",
    status: "Draft",
    submittedBy: "Energy Coordinator",
    submissionDate: "2026-04-12",
    commentsNotes:
      "Draft pending final supplier invoice reconciliation.",
    lastUpdated: "2026-04-12T14:30:00Z",
    distributionHistory: []
  },
  {
    submissionId: "NRM-1004",
    submissionName: "Guymon – April Waste Disposal",
    facilityLocation: "Guymon",
    reportingPeriodStart: "2026-04-01",
    reportingPeriodEnd: "2026-04-10",
    resourceType: "Waste",
    quantity: 312,
    unitOfMeasure: "Tons",
    dataSource: "Estimate",
    status: "Submitted",
    submittedBy: "Environmental Coordinator",
    submissionDate: "2026-04-10",
    commentsNotes:
      "Estimated value pending final hauler tickets.",
    lastUpdated: "2026-04-10T16:15:00Z",
    distributionHistory: [
      {
        destination: "Reporting Feed",
        result: "Success",
        timestamp: "2026-04-10T16:15:00Z"
      }
    ]
  }
];
