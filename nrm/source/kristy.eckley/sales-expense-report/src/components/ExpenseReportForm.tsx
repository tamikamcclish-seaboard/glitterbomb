import React, { useCallback, useMemo, useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Divider,
  Alert,
  Snackbar,
  Chip,
  alpha,
} from '@mui/material';
import Grid from '@mui/material/Grid2';

/* ------------------------------------------------------------------ */
/*  Saturday date helpers                                               */
/* ------------------------------------------------------------------ */
function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Most recent Saturday (inclusive if today is Saturday). */
function getPreviousSaturday(): string {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
  return toISODate(d);
}

/** First Saturday on or after Dec 1 of the prior year. */
function getMinSaturday(): string {
  const d = new Date(new Date().getFullYear() - 1, 11, 1);
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7));
  return toISODate(d);
}

/** Last Saturday on or before Dec 31 of the current year. */
function getMaxSaturday(): string {
  const d = new Date(new Date().getFullYear(), 11, 31);
  d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
  return toISODate(d);
}

function isSaturday(dateStr: string): boolean {
  return new Date(dateStr + 'T00:00:00').getDay() === 6;
}
import RestaurantIcon from '@mui/icons-material/Restaurant';
import TheaterComedyIcon from '@mui/icons-material/TheaterComedy';
import FlightIcon from '@mui/icons-material/Flight';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import BusinessIcon from '@mui/icons-material/Business';
import SendIcon from '@mui/icons-material/Send';
import SaveIcon from '@mui/icons-material/Save';

import {
  ExpenseReport,
  emptyExpenseReport,
  DAYS_OF_WEEK,
  DayOfWeek,
} from '../types/expenseReport';
import {
  combineDailyAmounts,
  sumDaily,
  usd,
  num,
  milesToDollars,
  PERSONAL_MILEAGE_RATE,
  BUSINESS_ALLOWANCE_MILEAGE_RATE,
} from '../utils/calculations';
import { PRIMARY, ACCENT } from '../theme/seaboardTheme';

import DailyAmountRow from './DailyAmountRow';
import SubtotalRow from './SubtotalRow';
import SectionHeaderRow from './SectionHeaderRow';
import DescribedLineItemRow from './DescribedLineItemRow';
import MealsEntertainmentDetail from './MealsEntertainmentDetail';
import ReceiptUpload from './ReceiptUpload';
import type { ParsedReceiptData } from './ReceiptUpload';

/* ------------------------------------------------------------------ */
/*  Helper: update a daily amounts field                               */
/* ------------------------------------------------------------------ */
type DailyField = keyof Pick<
  ExpenseReport,
  | 'breakfast' | 'lunch' | 'dinner' | 'groupFoodBeverage'
  | 'entertainment'
  | 'lodging' | 'airfareLocalTransport' | 'carRentalGasParking'
  | 'personalVehicleMiles' | 'businessAllowanceVehicleMiles'
>;

const ExpenseReportForm: React.FC = () => {
  const [report, setReport] = useState<ExpenseReport>(() => ({
    ...emptyExpenseReport(),
    weekEndedDate: getPreviousSaturday(),
  }));
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [dateError, setDateError] = useState('');

  const minDate = useMemo(() => getMinSaturday(), []);
  const maxDate = useMemo(() => getMaxSaturday(), []);

  const handleWeekEndedChange = useCallback((value: string) => {
    setDateError(!isSaturday(value) ? 'Must be a Saturday' : '');
    setReport((prev) => ({ ...prev, weekEndedDate: value }));
  }, []);

  /** When receipts are uploaded, auto-add Meals & Entertainment lines
   *  AND populate the daily food grid (Breakfast/Lunch/Dinner rows). */
  const handleReceiptsParsed = useCallback((parsed: ParsedReceiptData[]) => {
    // Only food & entertainment receipts belong in the M&E detail section
    const NON_ME_CATEGORIES = new Set([
      'Lodging', 'Airfare / Local Transport', 'Car Rental / Gas / Parking',
      'Travel Misc', 'Nontravel',
    ]);
    // Individual meals under $50 go straight to Food & Beverage, not M&E
    const SMALL_MEAL_CATEGORIES = new Set(['Breakfast', 'Lunch', 'Dinner']);
    const SMALL_MEAL_THRESHOLD = 50;
    const newLines = parsed
      .filter((p) => {
        if (NON_ME_CATEGORIES.has(p.category)) return false;
        if (SMALL_MEAL_CATEGORIES.has(p.category) && p.amount < SMALL_MEAL_THRESHOLD) return false;
        return true;
      })
      .map((p) => ({
        day: p.date,
        establishment: p.vendor,
        itemAndPurpose: p.mealType,
        personsEntertainedRelationship: '',
        amount: p.amount,
      }));
    if (newLines.length === 0 && !parsed.some((p) => p.amount > 0)) return;
    setReport((prev) => {
      // If the only existing line is the blank default, replace it
      const existing = prev.mealEntertainmentDetails;
      const isOnlyBlank =
        existing.length === 1 &&
        !existing[0].day &&
        !existing[0].establishment &&
        existing[0].amount === 0;

      // Also populate the daily grids based on detected category
      const updatedBreakfast = { ...prev.breakfast };
      const updatedLunch = { ...prev.lunch };
      const updatedDinner = { ...prev.dinner };
      const updatedGroupFood = { ...prev.groupFoodBeverage };
      const updatedEntertainment = { ...prev.entertainment };
      const updatedLodging = { ...prev.lodging };
      const updatedAirfare = { ...prev.airfareLocalTransport };
      const updatedCarRental = { ...prev.carRentalGasParking };

      // Categories that populate the daily Food & Beverage grid
      const FOOD_CATEGORIES = new Set([
        'Breakfast', 'Lunch', 'Dinner', 'Group Food & Beverage',
      ]);

      if (prev.weekEndedDate) {
        // weekEndedDate is a Saturday — the week runs Sun through Sat
        const sat = new Date(prev.weekEndedDate + 'T00:00:00');
        const sunday = new Date(sat);
        sunday.setDate(sat.getDate() - 6);

        for (const p of parsed) {
          if (!p.date || p.amount <= 0) continue;
          const rd = new Date(p.date + 'T00:00:00');
          const diff = Math.round((rd.getTime() - sunday.getTime()) / 86400000);
          if (diff < 0 || diff > 6) continue; // outside this week
          const dayKey = DAYS_OF_WEEK[diff] as DayOfWeek;

          const cat = p.category;

          // Lodging → Lodging daily row
          if (cat === 'Lodging') {
            updatedLodging[dayKey] = (updatedLodging[dayKey] || 0) + p.amount;
            continue;
          }
          // Airfare / Local Transport → Airfare daily row
          if (cat === 'Airfare / Local Transport') {
            updatedAirfare[dayKey] = (updatedAirfare[dayKey] || 0) + p.amount;
            continue;
          }
          // Car Rental / Gas / Parking → Car Rental daily row
          if (cat === 'Car Rental / Gas / Parking') {
            updatedCarRental[dayKey] = (updatedCarRental[dayKey] || 0) + p.amount;
            continue;
          }
          // Entertainment → Entertainment daily row
          if (cat === 'Entertainment') {
            updatedEntertainment[dayKey] = (updatedEntertainment[dayKey] || 0) + p.amount;
            continue;
          }
          // Travel Misc & Nontravel — require manual entry, skip grid
          if (cat === 'Travel Misc' || cat === 'Nontravel') continue;

          // Food & Beverage categories
          const isFood = FOOD_CATEGORIES.has(cat) || !cat;
          if (!isFood) continue;

          if (cat === 'Group Food & Beverage') {
            updatedGroupFood[dayKey] = (updatedGroupFood[dayKey] || 0) + p.amount;
          } else if (cat === 'Breakfast' || (!cat && p.mealType === 'Breakfast')) {
            updatedBreakfast[dayKey] = (updatedBreakfast[dayKey] || 0) + p.amount;
          } else if (cat === 'Lunch' || (!cat && p.mealType === 'Lunch')) {
            updatedLunch[dayKey] = (updatedLunch[dayKey] || 0) + p.amount;
          } else {
            updatedDinner[dayKey] = (updatedDinner[dayKey] || 0) + p.amount;
          }
        }
      }

      return {
        ...prev,
        breakfast: updatedBreakfast,
        lunch: updatedLunch,
        dinner: updatedDinner,
        groupFoodBeverage: updatedGroupFood,
        entertainment: updatedEntertainment,
        lodging: updatedLodging,
        airfareLocalTransport: updatedAirfare,
        carRentalGasParking: updatedCarRental,
        mealEntertainmentDetails:
          newLines.length === 0
            ? existing
            : isOnlyBlank
              ? newLines
              : [...existing, ...newLines],
      };
    });
  }, []);

  /* --- field updaters ------------------------------------------------ */
  const setField = useCallback(<K extends keyof ExpenseReport>(key: K, value: ExpenseReport[K]) => {
    setReport((prev) => ({ ...prev, [key]: value }));
  }, []);

  const setDailyField = useCallback((field: DailyField, day: DayOfWeek, value: number) => {
    setReport((prev) => ({
      ...prev,
      [field]: { ...prev[field], [day]: value },
    }));
  }, []);

  /* --- computed totals ---------------------------------------------- */
  const foodSubtotal = useMemo(
    () => combineDailyAmounts(report.breakfast, report.lunch, report.dinner, report.groupFoodBeverage),
    [report.breakfast, report.lunch, report.dinner, report.groupFoodBeverage],
  );

  const travelMiscSubtotal = useMemo(
    () => combineDailyAmounts(report.travelMisc[0].amounts, report.travelMisc[1].amounts),
    [report.travelMisc],
  );

  const otherTravelSubtotal = useMemo(
    () => combineDailyAmounts(report.carRentalGasParking, travelMiscSubtotal),
    [report.carRentalGasParking, travelMiscSubtotal],
  );

  const personalMileageDollars = useMemo(
    () => milesToDollars(report.personalVehicleMiles, PERSONAL_MILEAGE_RATE),
    [report.personalVehicleMiles],
  );
  const businessMileageDollars = useMemo(
    () => milesToDollars(report.businessAllowanceVehicleMiles, BUSINESS_ALLOWANCE_MILEAGE_RATE),
    [report.businessAllowanceVehicleMiles],
  );
  const mileageSubtotal = useMemo(
    () => combineDailyAmounts(personalMileageDollars, businessMileageDollars),
    [personalMileageDollars, businessMileageDollars],
  );

  const nonTravelSubtotal = useMemo(
    () => combineDailyAmounts(report.nonTravel[0].amounts, report.nonTravel[1].amounts),
    [report.nonTravel],
  );

  const totalExpensesPaidByEmployee = useMemo(
    () =>
      combineDailyAmounts(
        foodSubtotal,
        report.entertainment,
        report.lodging,
        report.airfareLocalTransport,
        otherTravelSubtotal,
        mileageSubtotal,
        nonTravelSubtotal,
      ),
    [foodSubtotal, report.entertainment, report.lodging, report.airfareLocalTransport, otherTravelSubtotal, mileageSubtotal, nonTravelSubtotal],
  );

  const companyPaidSubtotal = useMemo(
    () => combineDailyAmounts(report.companyPaid[0], report.companyPaid[1]),
    [report.companyPaid],
  );

  const grandTotal = sumDaily(totalExpensesPaidByEmployee) + sumDaily(companyPaidSubtotal);
  const companyPaidTotal = sumDaily(companyPaidSubtotal);
  const balanceDueEmployee = grandTotal - companyPaidTotal - report.travelAdvance;

  /* --- actions ------------------------------------------------------- */
  const handleSubmit = useCallback(() => {
    if (!report.fullName || !report.employeeId || !report.weekEndedDate) {
      setToastMsg('Please fill in Full Name, Employee ID, and Week Ended Date.');
      setToastOpen(true);
      return;
    }
    setToastMsg('Expense report submitted successfully!');
    setToastOpen(true);
  }, [report.fullName, report.employeeId, report.weekEndedDate]);

  const handleSaveDraft = useCallback(() => {
    setToastMsg('Draft saved.');
    setToastOpen(true);
  }, []);

  /* ================================================================== */
  return (
    <Box sx={{ maxWidth: 1260, mx: 'auto', py: 4, px: 2 }}>
      {/* ---- Page Title ---- */}
      <Paper
        elevation={3}
        sx={{
          p: 4,
          mb: 3,
          background: `linear-gradient(135deg, #013d74 0%, ${PRIMARY} 100%)`,
          color: '#fff',
          position: 'relative',
          overflow: 'hidden',
          '&::after': {
            content: '""',
            position: 'absolute',
            top: -40,
            right: -40,
            width: 160,
            height: 160,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.06)',
          },
        }}
      >
        <Typography variant="h4" sx={{ color: '#fff', mb: 0.5 }}>
          Travel Expense Report
        </Typography>
        <Typography sx={{ color: alpha('#fff', 0.75), fontSize: 13 }}>
          Revised: Jan 2026
        </Typography>
      </Paper>

      {/* ============================================================= */}
      {/*  HEADER SECTION                                                */}
      {/* ============================================================= */}
      <Paper elevation={2} sx={{ p: 3, mb: 3, borderTop: `4px solid ${PRIMARY}` }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Employee Information
        </Typography>
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              label="Full Name"
              required
              fullWidth
              value={report.fullName}
              onChange={(e) => setField('fullName', e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              label="Employee ID"
              required
              fullWidth
              value={report.employeeId}
              onChange={(e) => setField('employeeId', e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 2 }}>
            <TextField
              label="Cost Center"
              fullWidth
              value={report.costCenter}
              onChange={(e) => setField('costCenter', e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 2 }}>
            <TextField
              label="Dept & Location"
              fullWidth
              value={report.deptLocation}
              onChange={(e) => setField('deptLocation', e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              label="For Travel During Week Ended (Saturday)"
              type="date"
              required
              fullWidth
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { min: minDate, max: maxDate },
              }}
              value={report.weekEndedDate}
              onChange={(e) => handleWeekEndedChange(e.target.value)}
              error={!!dateError}
              helperText={dateError || 'Saturdays only — Dec prior year through Dec current year'}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 8 }}>
            <TextField
              label="Mailing Address (interview candidates only)"
              fullWidth
              value={report.mailingAddress}
              onChange={(e) => setField('mailingAddress', e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Travel Destination"
              fullWidth
              value={report.travelDestination}
              onChange={(e) => setField('travelDestination', e.target.value)}
            />
          </Grid>
        </Grid>

        {/* Business Purpose */}
        <Typography variant="subtitle1" sx={{ mt: 3, mb: 1.5 }}>
          Business Purpose of Travel
        </Typography>
        <Grid container spacing={2}>
          {report.businessPurposes.map((bp, i) => (
            <Grid size={{ xs: 12, sm: 4 }} key={i}>
              <TextField
                label={`Purpose ${i + 1}`}
                fullWidth
                value={bp}
                onChange={(e) => {
                  const updated = [...report.businessPurposes] as [string, string, string];
                  updated[i] = e.target.value;
                  setField('businessPurposes', updated);
                }}
              />
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* ============================================================= */}
      {/*  RECEIPT UPLOAD                                                */}
      {/* ============================================================= */}
      <ReceiptUpload
        receipts={report.receipts}
        onChange={(receipts) => setField('receipts', receipts)}
        onReceiptsParsed={handleReceiptsParsed}
        weekEndedDate={report.weekEndedDate}
      />

      {/* ============================================================= */}
      {/*  NOTE BANNER                                                   */}
      {/* ============================================================= */}
      <Alert
        severity="info"
        sx={{ mb: 3, borderRadius: 2, fontSize: '13px' }}
        icon={<ReceiptLongIcon />}
      >
        The detail schedule below must be completed for all{' '}
        <strong>Meals &amp; Entertainment</strong> charges (indicated by **).
        Receipts required for all items exceeding $5.00.
      </Alert>

      {/* ============================================================= */}
      {/*  EXPENSE GRID                                                  */}
      {/* ============================================================= */}
      <Paper elevation={2} sx={{ mb: 3, overflow: 'hidden', borderTop: `4px solid ${ACCENT}` }}>
        <TableContainer>
          <Table size="small" aria-label="Expense report daily breakdown">
            <TableHead>
              <TableRow>
                <TableCell sx={{ minWidth: 220 }}>Expense Category</TableCell>
                {DAYS_OF_WEEK.map((d) => (
                  <TableCell key={d} align="center" sx={{ width: 90 }}>
                    {d}
                  </TableCell>
                ))}
                <TableCell align="right" sx={{ minWidth: 95 }}>
                  Totals
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {/* ---- FOOD & BEVERAGE ---- */}
              <SectionHeaderRow label="Food & Beverage" icon={<RestaurantIcon />} />
              <DailyAmountRow label="Breakfast (self only)" amounts={report.breakfast} onChange={(d, v) => setDailyField('breakfast', d, v)} />
              <DailyAmountRow label="Lunch (self only)" amounts={report.lunch} onChange={(d, v) => setDailyField('lunch', d, v)} />
              <DailyAmountRow label="Dinner (self only)" amounts={report.dinner} onChange={(d, v) => setDailyField('dinner', d, v)} />
              <DailyAmountRow label="Group Food & Beverage **" amounts={report.groupFoodBeverage} onChange={(d, v) => setDailyField('groupFoodBeverage', d, v)} />
              <SubtotalRow label="FOOD & BEVERAGE SUBTOTAL" combined={foodSubtotal} acctCode="8736" />

              {/* ---- ENTERTAINMENT ---- */}
              <SectionHeaderRow label="Entertainment" icon={<TheaterComedyIcon />} />
              <DailyAmountRow label="Entertainment **" amounts={report.entertainment} onChange={(d, v) => setDailyField('entertainment', d, v)} acctCode="8737" />

              {/* ---- TRAVEL ---- */}
              <SectionHeaderRow label="Travel" icon={<FlightIcon />} />
              <DailyAmountRow label="Lodging (by day)" amounts={report.lodging} onChange={(d, v) => setDailyField('lodging', d, v)} acctCode="8734" />
              <DailyAmountRow label="Airfare, Local Transport" amounts={report.airfareLocalTransport} onChange={(d, v) => setDailyField('airfareLocalTransport', d, v)} acctCode="8729" />
              <DailyAmountRow label="Car Rental / Gas / Parking" amounts={report.carRentalGasParking} onChange={(d, v) => setDailyField('carRentalGasParking', d, v)} acctCode="8730" />

              {/* Travel Misc described lines */}
              <TableRow>
                <TableCell colSpan={9} sx={{ py: 0.5, borderBottom: 'none' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '12px', color: PRIMARY }}>
                    Travel Misc. (postage, fax, copies, etc.) — Describe:
                  </Typography>
                </TableCell>
              </TableRow>
              {report.travelMisc.map((item, idx) => (
                <DescribedLineItemRow
                  key={idx}
                  index={idx}
                  item={item}
                  onDescriptionChange={(v) => {
                    const updated = [...report.travelMisc] as [typeof item, typeof item];
                    updated[idx] = { ...item, description: v };
                    setField('travelMisc', updated);
                  }}
                  onAmountChange={(day, v) => {
                    const updated = [...report.travelMisc] as [typeof item, typeof item];
                    updated[idx] = { ...item, amounts: { ...item.amounts, [day]: v } };
                    setField('travelMisc', updated);
                  }}
                />
              ))}
              <SubtotalRow label="SUBTOTAL OTHER TRAVEL" combined={otherTravelSubtotal} acctCode="8730" />

              {/* ---- MILEAGE ---- */}
              <SectionHeaderRow label="Mileage — Business Use of Vehicle" icon={<DirectionsCarIcon />} />
              <DailyAmountRow
                label="Personal Vehicle (miles)"
                amounts={report.personalVehicleMiles}
                onChange={(d, v) => setDailyField('personalVehicleMiles', d, v)}
                isMileage
                mileageRate={PERSONAL_MILEAGE_RATE}
                acctCode="8732"
              />
              <DailyAmountRow
                label="Business Allowance Vehicle (miles)"
                amounts={report.businessAllowanceVehicleMiles}
                onChange={(d, v) => setDailyField('businessAllowanceVehicleMiles', d, v)}
                isMileage
                mileageRate={BUSINESS_ALLOWANCE_MILEAGE_RATE}
                acctCode="8732"
              />
              <SubtotalRow label="SUBTOTAL MILEAGE" combined={mileageSubtotal} acctCode="8732" />

              {/* ---- NONTRAVEL ---- */}
              <SectionHeaderRow label="Other / Nontravel" icon={<ReceiptLongIcon />} />
              <TableRow>
                <TableCell colSpan={9} sx={{ py: 0.5, borderBottom: 'none' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '12px', color: PRIMARY }}>
                    Nontravel (dues, fees, etc.) — Describe:
                  </Typography>
                </TableCell>
              </TableRow>
              {report.nonTravel.map((item, idx) => (
                <DescribedLineItemRow
                  key={idx}
                  index={idx}
                  item={item}
                  onDescriptionChange={(v) => {
                    const updated = [...report.nonTravel] as [typeof item, typeof item];
                    updated[idx] = { ...item, description: v };
                    setField('nonTravel', updated);
                  }}
                  onAmountChange={(day, v) => {
                    const updated = [...report.nonTravel] as [typeof item, typeof item];
                    updated[idx] = { ...item, amounts: { ...item.amounts, [day]: v } };
                    setField('nonTravel', updated);
                  }}
                />
              ))}
              <SubtotalRow label="SUBTOTAL NONTRAVEL" combined={nonTravelSubtotal} />

              {/* ---- TOTAL EMPLOYEE ---- */}
              <TableRow sx={{ backgroundColor: alpha(PRIMARY, 0.1) }}>
                <TableCell sx={{ py: 1.5 }}>
                  <Typography variant="body1" sx={{ fontWeight: 800, color: PRIMARY }}>
                    TOTAL EXPENSES PAID BY EMPLOYEE
                  </Typography>
                </TableCell>
                {DAYS_OF_WEEK.map((day) => (
                  <TableCell key={day} align="center" sx={{ py: 1.5 }}>
                    <Typography variant="body2" sx={{ fontWeight: 800, fontFamily: '"Lato", monospace' }}>
                      {usd(totalExpensesPaidByEmployee[day])}
                    </Typography>
                  </TableCell>
                ))}
                <TableCell align="right" sx={{ py: 1.5 }}>
                  <Typography variant="body1" sx={{ fontWeight: 900, color: ACCENT, fontSize: '15px' }}>
                    {usd(sumDaily(totalExpensesPaidByEmployee))}
                  </Typography>
                </TableCell>
              </TableRow>

              {/* ---- COMPANY PAID ---- */}
              <SectionHeaderRow label="Expenses Paid Directly by Seaboard" icon={<BusinessIcon />} />
              {report.companyPaid.map((row, idx) => (
                <DescribedLineItemRow
                  key={idx}
                  index={idx}
                  item={{ description: report.companyPaidDescriptions[idx], amounts: row }}
                  onDescriptionChange={(v) => {
                    const updated = [...report.companyPaidDescriptions] as [string, string];
                    updated[idx] = v;
                    setField('companyPaidDescriptions', updated);
                  }}
                  onAmountChange={(day, v) => {
                    const updated = [...report.companyPaid] as typeof report.companyPaid;
                    updated[idx] = { ...row, [day]: v };
                    setField('companyPaid', updated);
                  }}
                />
              ))}
              <SubtotalRow label="TOTAL EXPENSES PAID BY COMPANY" combined={companyPaidSubtotal} />
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* ============================================================= */}
      {/*  SUMMARY CARD                                                  */}
      {/* ============================================================= */}
      <Paper
        elevation={3}
        sx={{
          p: 3,
          mb: 3,
          borderLeft: `6px solid ${ACCENT}`,
          background: `linear-gradient(135deg, #fff 0%, ${alpha(PRIMARY, 0.03)} 100%)`,
        }}
      >
        <Typography variant="h6" sx={{ mb: 2 }}>
          Summary
        </Typography>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 6, sm: 3 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>Grand Total:</Typography>
            <Typography variant="h5" sx={{ color: PRIMARY }}>{usd(grandTotal)}</Typography>
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>Less Company Paid:</Typography>
            <Typography variant="h5" sx={{ color: 'text.secondary' }}>({usd(companyPaidTotal)})</Typography>
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <TextField
              label="Less Travel Advance"
              type="number"
              fullWidth
              value={report.travelAdvance || ''}
              onChange={(e) => setField('travelAdvance', num(e.target.value))}
              inputProps={{ min: 0, step: 0.01 }}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>Balance Due Employee:</Typography>
            <Chip
              label={usd(balanceDueEmployee)}
              color={balanceDueEmployee >= 0 ? 'success' : 'error'}
              sx={{ fontSize: '16px', fontWeight: 800, height: 36, px: 1 }}
            />
          </Grid>
        </Grid>
      </Paper>

      {/* ============================================================= */}
      {/*  MEALS & ENTERTAINMENT DETAIL (Page 2)                         */}
      {/* ============================================================= */}
      <MealsEntertainmentDetail
        lines={report.mealEntertainmentDetails}
        onChange={(lines) => setField('mealEntertainmentDetails', lines)}
        foodEntertainmentTotal={sumDaily(foodSubtotal) + sumDaily(report.entertainment)}
      />

      {/* ============================================================= */}
      {/*  CERTIFICATION & ACTIONS                                       */}
      {/* ============================================================= */}
      <Paper elevation={2} sx={{ p: 3, mb: 3, borderTop: `4px solid ${PRIMARY}` }}>
        <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
          I hereby certify that the above expenditures represent amounts spent for legitimate company business only
          and include no items of a personal nature.
        </Alert>

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField label="Employee Signature (typed name)" fullWidth />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Date"
              type="date"
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField label="Approver Name (printed)" fullWidth />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Approver Date"
              type="date"
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
          <Button
            variant="outlined"
            startIcon={<SaveIcon />}
            onClick={handleSaveDraft}
            sx={{ minWidth: 140 }}
          >
            Save Draft
          </Button>
          <Button
            variant="contained"
            startIcon={<SendIcon />}
            onClick={handleSubmit}
            sx={{ minWidth: 160 }}
          >
            Submit Report
          </Button>
        </Box>
      </Paper>

      {/* Toast */}
      <Snackbar
        open={toastOpen}
        autoHideDuration={4000}
        onClose={() => setToastOpen(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setToastOpen(false)}
          severity={toastMsg.includes('success') ? 'success' : toastMsg.includes('Draft') ? 'info' : 'warning'}
          variant="filled"
          sx={{ borderRadius: 2 }}
        >
          {toastMsg}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ExpenseReportForm;
