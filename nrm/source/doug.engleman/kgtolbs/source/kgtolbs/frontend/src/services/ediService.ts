// src/services/ediService.ts
// Generates EDI 855 (Order Acknowledgement) and EDI 810 (Invoice) in X12 format.
// Per SPEC F15–F19: includes both LBS (internal) and KG (customer) MEA segments.
// Pure functions — no side effects, fully testable.

import type { OrderLine, Precision } from '../types';
import { convertKgToLbs, formatLbs, formatKg } from '../utils/conversionEngine';

function ediDate(): string {
  return new Date().toISOString().slice(0, 10).replace(/-/g, '');
}

function ediTime(): string {
  return new Date().toTimeString().slice(0, 5).replace(':', '');
}

/**
 * Generate EDI 855 – Purchase Order Acknowledgement.
 * Returns an array of X12 segment strings (join with '\n' for file output).
 */
export function generateEdi855(lines: OrderLine[], precision: Precision): string[] {
  const dt = ediDate();
  const tm = ediTime();
  const poRef = `PO-${dt}-001`;
  const segments: string[] = [];

  // ISA envelope
  segments.push(`ISA*00*          *00*          *ZZ*SEABOARD       *ZZ*NPI001         *${dt}*${tm}*^*00401*000000001*0*P*:`);
  segments.push(`GS*PR*SEABOARD*NPI001*${dt}*${tm}*1*X*004010`);
  segments.push(`ST*855*0001`);
  segments.push(`BAK*00*AC*${poRef}*${dt}**${dt}`);

  // Trading partner names
  segments.push(`N1*BY*Northern Protein Inc.*ZZ*NPI001`);
  segments.push(`N1*SE*Seaboard Foods LLC*ZZ*SEABOARD`);

  // Line items
  lines.forEach((line, index) => {
    const lineNum = index + 1;
    const extKg  = line.item.unitWeightKg * line.qty;
    const extLbs = convertKgToLbs(line.item.unitWeightKg) * line.qty;

    segments.push(`PO1*${lineNum}*${line.qty}*LB*0**VC*${line.item.id}*UA*${line.item.description.substring(0, 35)}`);
    // MEA: lbs (internal unit per SPEC)
    segments.push(`MEA*WT*G*${formatLbs(extLbs, precision)}*LB`);
    // MEA: kg (customer unit — Canada customer uses kg per SPEC F17)
    segments.push(`MEA*WT*G*${formatKg(extKg)}*KG`);
    segments.push(`ACK*IA*${line.qty}*LB***${dt}`);
  });

  const lineCount = lines.length;
  // SE segment count = all segments after ST through before SE
  const seCount = segments.length - 2; // subtract ISA + GS
  segments.push(`CTT*${lineCount}`);
  segments.push(`SE*${seCount + 1}*0001`);
  segments.push(`GE*1*1`);
  segments.push(`IEA*1*000000001`);

  return segments;
}

/**
 * Generate EDI 810 – Invoice.
 * Returns an array of X12 segment strings.
 */
export function generateEdi810(lines: OrderLine[], precision: Precision): string[] {
  const dt = ediDate();
  const tm = ediTime();
  const poRef = `PO-${dt}-001`;
  const invRef = `INV-${dt}-0001`;
  const segments: string[] = [];

  segments.push(`ISA*00*          *00*          *ZZ*SEABOARD       *ZZ*NPI001         *${dt}*${tm}*^*00401*000000002*0*P*:`);
  segments.push(`GS*IN*SEABOARD*NPI001*${dt}*${tm}*2*X*004010`);
  segments.push(`ST*810*0001`);
  segments.push(`BIG*${dt}*${invRef}**${poRef}***DR`);
  segments.push(`REF*BM*${poRef}`);

  // Trading partners
  segments.push(`N1*BT*Northern Protein Inc.*ZZ*NPI001`);
  segments.push(`N1*ST*Northern Protein Inc.*ZZ*NPI001`);
  segments.push(`N1*SE*Seaboard Foods LLC*ZZ*SEABOARD`);
  segments.push(`CUR*SE*USD`);

  // Line items
  lines.forEach((line, index) => {
    const lineNum = index + 1;
    const extKg  = line.item.unitWeightKg * line.qty;
    const extLbs = convertKgToLbs(line.item.unitWeightKg) * line.qty;

    segments.push(`IT1*${lineNum}*${line.qty}*LB*0*PE*VC*${line.item.id}`);
    // Both units per SPEC F17
    segments.push(`MEA*WT*G*${formatLbs(extLbs, precision)}*LB`);
    segments.push(`MEA*WT*G*${formatKg(extKg)}*KG`);
    segments.push(`PID*F****${line.item.description.substring(0, 35)}`);
  });

  segments.push(`TDS*0`);
  segments.push(`CAD*****PREPAID`);
  segments.push(`CTT*${lines.length}`);
  const seCount = segments.length - 2;
  segments.push(`SE*${seCount + 1}*0001`);
  segments.push(`GE*1*2`);
  segments.push(`IEA*1*000000002`);

  return segments;
}
