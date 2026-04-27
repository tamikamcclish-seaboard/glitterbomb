// Phase 2: replace with api/lumperService.ts
import type { LumperCustomer } from '../../types/admin'

export interface ILumperService {
  getLumperCustomers(): Promise<LumperCustomer[]>
  addLumperCustomer(customerNumber: string, level: 'ShipTo' | 'Parent'): Promise<LumperCustomer>
  removeLumperCustomer(customerNumber: string): Promise<void>
}

// ── Mock customer name lookup ─────────────────────────────────────────────────

const CUSTOMER_NAMES: Record<string, string> = {
  '10001': 'Acme Pork Company',
  '10002': 'Blue Ridge Distribution',
  '10003': 'Cranberry Foods LLC',
  '10004': 'Delta Fresh Inc.',
  '10005': 'Eagle Valley Meats',
  '10006': 'Fairview Foods LLC',
  '10007': 'Greenfield Grocery Co.',
  '10008': 'Harbor Distribution Inc.',
  '10009-P': 'Island Foods Group',
  '10009-A': 'Island Foods - Omaha',
  '10009-B': 'Island Foods - Denver',
  '10009-C': 'Island Foods - Des Moines',
}

function lookupName(customerNumber: string): string {
  return CUSTOMER_NAMES[customerNumber] ?? customerNumber
}

// ── In-memory state ───────────────────────────────────────────────────────────

let _lumperList: LumperCustomer[] = [
  {
    customerNumber: '10008',
    customerName: 'Harbor Distribution Inc.',
    level: 'ShipTo',
  },
  {
    customerNumber: '10009-P',
    customerName: 'Island Foods Group',
    level: 'Parent',
    childShipTos: [
      {
        customerNumber: '10009-A',
        customerName: 'Island Foods - Omaha',
        level: 'ShipTo',
        parentCustomerNumber: '10009-P',
      },
      {
        customerNumber: '10009-B',
        customerName: 'Island Foods - Denver',
        level: 'ShipTo',
        parentCustomerNumber: '10009-P',
      },
    ],
  },
]

// ── Service implementation ────────────────────────────────────────────────────

export const lumperService: ILumperService = {
  async getLumperCustomers(): Promise<LumperCustomer[]> {
    return [..._lumperList]
  },

  async addLumperCustomer(customerNumber: string, level: 'ShipTo' | 'Parent'): Promise<LumperCustomer> {
    // Find if any Parent on the list could be the parent of this ShipTo
    const coveringParent =
      level === 'ShipTo'
        ? _lumperList.find(
            (c) =>
              c.level === 'Parent' &&
              c.childShipTos?.some((child) => child.customerNumber === customerNumber),
          )
        : undefined

    const newEntry: LumperCustomer = {
      customerNumber,
      customerName: lookupName(customerNumber),
      level,
      ...(level === 'ShipTo' && coveringParent
        ? { parentCustomerNumber: coveringParent.customerNumber }
        : {}),
    }

    _lumperList = [..._lumperList, newEntry]
    return { ...newEntry }
  },

  async removeLumperCustomer(customerNumber: string): Promise<void> {
    _lumperList = _lumperList.filter((c) => c.customerNumber !== customerNumber)
  },
}
