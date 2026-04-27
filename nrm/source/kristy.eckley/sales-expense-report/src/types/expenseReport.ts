export const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

/** Daily amounts keyed by day of week */
export type DailyAmounts = Record<DayOfWeek, number>;

/** A blank daily amounts record */
export const emptyDailyAmounts = (): DailyAmounts => ({
  Sun: 0, Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0,
});

/** Describes a miscellaneous line item with a description */
export interface DescribedLineItem {
  description: string;
  amounts: DailyAmounts;
}

export const emptyDescribedLineItem = (): DescribedLineItem => ({
  description: '',
  amounts: emptyDailyAmounts(),
});

/** Meals & Entertainment detail line */
export interface MealEntertainmentLine {
  day: string;
  establishment: string;
  itemAndPurpose: string;
  personsEntertainedRelationship: string;
  amount: number;
}

export const emptyMealEntertainmentLine = (): MealEntertainmentLine => ({
  day: '',
  establishment: '',
  itemAndPurpose: '',
  personsEntertainedRelationship: '',
  amount: 0,
});

/** A stored receipt */
export interface Receipt {
  id: string;
  fileName: string;
  mimeType: string;
  /** base64-encoded file content */
  data: string;
  /** Amount parsed from the receipt image (0 if OCR could not determine) */
  ocrAmount: number;
  /** Vendor / merchant name parsed from receipt */
  ocrVendor: string;
  /** Date parsed from receipt (ISO string or empty) */
  ocrDate: string;
  /** Time of receipt in HH:mm format — used to infer meal type */
  ocrTime: string;
  /** Which expense category the user linked this receipt to */
  linkedCategory: string;
  /** Upload timestamp (ISO) */
  uploadedAt: string;
  /** When to archive — 30 days after upload (ISO) */
  archiveAfter: string;
  /** Whether this receipt has been archived */
  archived: boolean;
  /** Whether this receipt has been populated to the expense grid */
  populated: boolean;
}

/** Top-level expense report form state */
export interface ExpenseReport {
  /* Header ----------------------------------------------------------- */
  fullName: string;
  employeeId: string;
  costCenter: string;
  deptLocation: string;
  weekEndedDate: string;            // ISO date string (Saturday)
  mailingAddress: string;           // interview candidates only
  dates: DailyAmounts;             // placeholder -- dates for each day column
  businessPurposes: [string, string, string];
  travelDestination: string;

  /* Food & Beverage --------------------------------------------------- */
  breakfast: DailyAmounts;
  lunch: DailyAmounts;
  dinner: DailyAmounts;
  groupFoodBeverage: DailyAmounts;

  /* Entertainment ----------------------------------------------------- */
  entertainment: DailyAmounts;

  /* Travel ------------------------------------------------------------ */
  lodging: DailyAmounts;
  airfareLocalTransport: DailyAmounts;
  carRentalGasParking: DailyAmounts;
  travelMisc: [DescribedLineItem, DescribedLineItem];

  /* Mileage ----------------------------------------------------------- */
  personalVehicleMiles: DailyAmounts;
  businessAllowanceVehicleMiles: DailyAmounts;

  /* Other / Nontravel ------------------------------------------------- */
  nonTravel: [DescribedLineItem, DescribedLineItem];

  /* Company Paid ------------------------------------------------------ */
  companyPaidDescriptions: [string, string];
  companyPaid: [DailyAmounts, DailyAmounts];

  /* Summary ----------------------------------------------------------- */
  travelAdvance: number;

  /* Meals & Entertainment Detail (page 2) ----------------------------- */
  mealEntertainmentDetails: MealEntertainmentLine[];

  /* Receipts ---------------------------------------------------------- */
  receipts: Receipt[];
}

export const emptyExpenseReport = (): ExpenseReport => ({
  fullName: '',
  employeeId: '',
  costCenter: '',
  deptLocation: '',
  weekEndedDate: '',
  mailingAddress: '',
  dates: emptyDailyAmounts(),
  businessPurposes: ['', '', ''],
  travelDestination: '',

  breakfast: emptyDailyAmounts(),
  lunch: emptyDailyAmounts(),
  dinner: emptyDailyAmounts(),
  groupFoodBeverage: emptyDailyAmounts(),

  entertainment: emptyDailyAmounts(),

  lodging: emptyDailyAmounts(),
  airfareLocalTransport: emptyDailyAmounts(),
  carRentalGasParking: emptyDailyAmounts(),
  travelMisc: [emptyDescribedLineItem(), emptyDescribedLineItem()],

  personalVehicleMiles: emptyDailyAmounts(),
  businessAllowanceVehicleMiles: emptyDailyAmounts(),

  nonTravel: [emptyDescribedLineItem(), emptyDescribedLineItem()],

  companyPaidDescriptions: ['', ''],
  companyPaid: [emptyDailyAmounts(), emptyDailyAmounts()],

  travelAdvance: 0,

  mealEntertainmentDetails: [
    emptyMealEntertainmentLine(),
    emptyMealEntertainmentLine(),
    emptyMealEntertainmentLine(),
  ],
  receipts: [],
});
