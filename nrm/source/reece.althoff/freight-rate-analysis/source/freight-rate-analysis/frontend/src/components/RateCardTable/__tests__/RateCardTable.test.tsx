import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import RateCardTable from '../index'
import type { RateCard } from '../../../types/rateCard'

const mockRateCard: RateCard = {
  customerNumber: '10001',
  latestAvgWeight: 42000,
  rows: [
    {
      originId: '360',
      originLabel: 'Guymon, OK',
      lh: 9.8,
      fsc: 1.45,
      acc: 0.0,
      soc: 0.0,
      m: 0.0,
      totalRate: 11.25,
      priorRate: 10.58,
      laneLevel: 'Z3→Z3',
    },
    {
      originId: '960',
      originLabel: 'Liberal, KS',
      lh: 7.2,
      fsc: 1.05,
      acc: 0.0,
      soc: 0.0,
      m: 0.0,
      totalRate: 8.25,
      priorRate: 7.76,
      laneLevel: 'Z3→Z3',
    },
    {
      originId: '440',
      originLabel: 'Huron, SD',
      lh: 8.1,
      fsc: 1.22,
      acc: 0.0,
      soc: 0.0,
      m: 0.0,
      totalRate: 9.32,
      priorRate: 8.76,
      laneLevel: 'Z3→Z2',
    },
  ],
}

const defaultProps = {
  rateCard: mockRateCard,
  onRecalculate: vi.fn(),
}

describe('RateCardTable', () => {
  it('renders table with 3 data rows', () => {
    const { container } = render(<RateCardTable {...defaultProps} />)
    const rows = container.querySelectorAll('tbody tr')
    expect(rows.length).toBe(3)
  })

  it('renders all expected column headers', () => {
    render(<RateCardTable {...defaultProps} />)
    // The formula paragraph also contains LH/FSC/ACC/SOC — target <th> by columnheader role
    expect(screen.getByRole('columnheader', { name: /LH/ })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: /FSC/ })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: /ACC/ })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: /SOC/ })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: /M Factor/ })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: /Total Rate/ })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: /Lane Level/ })).toBeTruthy()
  })

  it('displays origin codes 360, 960, 440', () => {
    render(<RateCardTable {...defaultProps} />)
    expect(screen.getAllByText('360').length).toBeGreaterThan(0)
    expect(screen.getAllByText('960').length).toBeGreaterThan(0)
    expect(screen.getAllByText('440').length).toBeGreaterThan(0)
  })

  it('displays LH values formatted to 4 decimal places', () => {
    render(<RateCardTable {...defaultProps} />)
    expect(screen.getByText('9.8000')).toBeTruthy()
    expect(screen.getByText('7.2000')).toBeTruthy()
    expect(screen.getByText('8.1000')).toBeTruthy()
  })

  it('Total Rate column is present and shows values', () => {
    render(<RateCardTable {...defaultProps} />)
    expect(screen.getByText('11.2500')).toBeTruthy()
    expect(screen.getByText('8.2500')).toBeTruthy()
    expect(screen.getByText('9.3200')).toBeTruthy()
  })

  it('renders lane level badge for Z3→Z3', () => {
    render(<RateCardTable {...defaultProps} />)
    const badges = screen.getAllByText('Z3→Z3')
    expect(badges.length).toBeGreaterThan(0)
  })

  it('renders lane level badge for Z3→Z2 with a different class than Z3→Z3', () => {
    render(<RateCardTable {...defaultProps} />)
    const z3z3Badge = screen.getAllByText('Z3→Z3')[0]
    const z3z2Badge = screen.getByText('Z3→Z2')
    expect(z3z2Badge).toBeTruthy()
    // Badges are styled differently via CSS module keys (badgeGreen vs badgeYellow)
    expect(z3z3Badge.className).not.toBe(z3z2Badge.className)
  })

  it('renders override weight input with default value of rateCard.latestAvgWeight', () => {
    render(<RateCardTable {...defaultProps} />)
    const input = screen.getByLabelText(/Override average weight/i) as HTMLInputElement
    expect(Number(input.value)).toBe(42000)
  })

  it('clicking Recalculate calls onRecalculate with the current input value', () => {
    const onRecalculate = vi.fn()
    render(<RateCardTable {...defaultProps} onRecalculate={onRecalculate} />)
    fireEvent.click(screen.getByText('Recalculate'))
    expect(onRecalculate).toHaveBeenCalledWith(42000)
  })

  it('isRecalculating=true disables the Recalculate button', () => {
    render(<RateCardTable {...defaultProps} isRecalculating />)
    const button = screen.getByText('Recalculating…') as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })
})
