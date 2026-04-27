import { DailyAmounts, DAYS_OF_WEEK, DayOfWeek } from '../types/expenseReport';

/** Sum a DailyAmounts record → total */
export const sumDaily = (d: DailyAmounts): number =>
  DAYS_OF_WEEK.reduce((t, day) => t + (d[day] || 0), 0);

/** Sum multiple DailyAmounts records into one combined record */
export const combineDailyAmounts = (...rows: DailyAmounts[]): DailyAmounts => {
  const result: DailyAmounts = { Sun: 0, Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0 };
  for (const row of rows) {
    for (const day of DAYS_OF_WEEK) {
      result[day] += row[day] || 0;
    }
  }
  return result;
};

/** Format a number as USD */
export const usd = (n: number): string =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

/** Parse a numeric string, returning 0 on NaN */
export const num = (v: string): number => {
  const n = parseFloat(v);
  return Number.isNaN(n) ? 0 : n;
};

/** Mileage rates (effective 01-01-2026) */
export const PERSONAL_MILEAGE_RATE = 0.725;
export const BUSINESS_ALLOWANCE_MILEAGE_RATE = 0.205;

/** Convert miles → dollars for a DailyAmounts record */
export const milesToDollars = (miles: DailyAmounts, rate: number): DailyAmounts => {
  const result = { Sun: 0, Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0 };
  for (const day of DAYS_OF_WEEK) {
    result[day as DayOfWeek] = Math.round((miles[day] || 0) * rate * 100) / 100;
  }
  return result;
};
