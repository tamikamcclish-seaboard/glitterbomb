export interface RoiInputs {
  investmentAmount: number;
  annualCashFlow: number;
  durationMonths: number;
  discountRate: number; // as decimal, e.g. 0.10 for 10%
}

export interface RoiResults {
  npv: number;
  irr: number | null;
  roi: number;
  paybackMonths: number | null;
}

function calcNPV(cashFlows: number[], rate: number): number {
  let npv = 0;
  for (let t = 0; t < cashFlows.length; t++) {
    npv += cashFlows[t] / Math.pow(1 + rate, t);
  }
  return npv;
}

function calcIRR(cashFlows: number[], guess = 0.1): number | null {
  let rate = guess;
  const maxIter = 100;
  const tolerance = 0.00001;

  for (let i = 0; i < maxIter; i++) {
    let npv = 0;
    let dnpv = 0;
    for (let t = 0; t < cashFlows.length; t++) {
      const factor = Math.pow(1 + rate, t);
      npv += cashFlows[t] / factor;
      if (t > 0) {
        dnpv -= (t * cashFlows[t]) / Math.pow(1 + rate, t + 1);
      }
    }
    if (Math.abs(dnpv) < 1e-10) return null;
    const newRate = rate - npv / dnpv;
    if (Math.abs(newRate - rate) < tolerance) return newRate;
    rate = newRate;
  }
  return null;
}

export function calculateRoi(inputs: RoiInputs): RoiResults {
  const { investmentAmount, annualCashFlow, durationMonths, discountRate } = inputs;
  const durationYears = Math.ceil(durationMonths / 12) || 10;

  const cashFlows = [-investmentAmount];
  for (let t = 0; t < durationYears; t++) {
    cashFlows.push(annualCashFlow);
  }

  const npv = calcNPV(cashFlows, discountRate);
  const irr = calcIRR(cashFlows);
  const totalReturns = annualCashFlow * durationYears;
  const roi = ((totalReturns - investmentAmount) / investmentAmount) * 100;
  const paybackMonths = annualCashFlow > 0 ? Math.ceil((investmentAmount / annualCashFlow) * 12) : null;

  return { npv: Math.round(npv), irr, roi: Math.round(roi * 10) / 10, paybackMonths };
}
