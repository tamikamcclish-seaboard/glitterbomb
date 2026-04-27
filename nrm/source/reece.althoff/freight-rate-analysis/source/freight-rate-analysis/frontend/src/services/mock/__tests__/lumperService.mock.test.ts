import { describe, it, expect, beforeEach, vi } from 'vitest'
import type { ILumperService } from '../lumperService.mock'

// Re-import the module before each test so module-level state is reset
let lumperService: ILumperService

beforeEach(async () => {
  vi.resetModules()
  const mod = await import('../lumperService.mock')
  lumperService = mod.lumperService
})

// ── Read-only shape tests ──────────────────────────────────────────────────────

describe('getLumperCustomers', () => {
  it('returns at least 2 entries', async () => {
    const list = await lumperService.getLumperCustomers()
    expect(list.length).toBeGreaterThanOrEqual(2)
  })

  it('includes at least one entry with level Parent', async () => {
    const list = await lumperService.getLumperCustomers()
    const parent = list.find((c) => c.level === 'Parent')
    expect(parent).toBeDefined()
  })

  it('includes at least one entry with level ShipTo', async () => {
    const list = await lumperService.getLumperCustomers()
    const shipTo = list.find((c) => c.level === 'ShipTo')
    expect(shipTo).toBeDefined()
  })

  it('the Parent entry has a childShipTos array with at least 1 child', async () => {
    const list = await lumperService.getLumperCustomers()
    const parent = list.find((c) => c.level === 'Parent')
    expect(parent?.childShipTos).toBeDefined()
    expect(parent!.childShipTos!.length).toBeGreaterThanOrEqual(1)
  })

  it("each child of the Parent has parentCustomerNumber set to the parent's customerNumber", async () => {
    const list = await lumperService.getLumperCustomers()
    const parent = list.find((c) => c.level === 'Parent')!
    for (const child of parent.childShipTos!) {
      expect(child.parentCustomerNumber).toBe(parent.customerNumber)
    }
  })
})

// ── Mutation tests (each starts from fresh module state via beforeEach) ────────

describe('addLumperCustomer', () => {
  it('returns a LumperCustomer object with the expected customerNumber and level', async () => {
    const result = await lumperService.addLumperCustomer('10001', 'ShipTo')
    expect(result.customerNumber).toBe('10001')
    expect(result.level).toBe('ShipTo')
    expect(result.customerName).toBeTruthy()
  })

  it('added customer appears in subsequent getLumperCustomers call', async () => {
    await lumperService.addLumperCustomer('10001', 'ShipTo')
    const list = await lumperService.getLumperCustomers()
    const found = list.find((c) => c.customerNumber === '10001')
    expect(found).toBeDefined()
  })
})

describe('removeLumperCustomer', () => {
  it('removes the customer from subsequent getLumperCustomers calls', async () => {
    // '10008' is a ShipTo already in the default list
    await lumperService.removeLumperCustomer('10008')
    const list = await lumperService.getLumperCustomers()
    const found = list.find((c) => c.customerNumber === '10008')
    expect(found).toBeUndefined()
  })
})
