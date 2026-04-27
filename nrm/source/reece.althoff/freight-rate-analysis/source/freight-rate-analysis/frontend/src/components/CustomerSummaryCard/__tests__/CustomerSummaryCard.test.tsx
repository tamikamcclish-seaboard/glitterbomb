import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import CustomerSummaryCard from '../index'

const defaultProps = {
  customerNumber: '10001',
  customerName: 'Seaboard Foods',
  avgWeightLbs: 15000,
  totalLoadCount: 42,
  totalAccessorialCharges: 890.0,
  onLookupAnother: vi.fn(),
}

describe('CustomerSummaryCard', () => {
  it('renders customer name', () => {
    render(<CustomerSummaryCard {...defaultProps} />)
    expect(screen.getByText('Seaboard Foods')).toBeTruthy()
  })

  it('renders customer number', () => {
    render(<CustomerSummaryCard {...defaultProps} />)
    expect(screen.getByText('#10001')).toBeTruthy()
  })

  it('renders avg weight formatted with comma', () => {
    render(<CustomerSummaryCard {...defaultProps} />)
    expect(screen.getByText(/15,000/)).toBeTruthy()
  })

  it('renders load count', () => {
    render(<CustomerSummaryCard {...defaultProps} />)
    expect(screen.getByText('42')).toBeTruthy()
  })

  it('renders total accessorial charges formatted as currency', () => {
    render(<CustomerSummaryCard {...defaultProps} />)
    // Component renders $ adjacent to toLocaleString result in the same span: "$890.00"
    expect(screen.getByText(/\$890\.00/)).toBeTruthy()
  })

  it('shows "No shipment history found" when avgWeightLbs=0 and totalLoadCount=0', () => {
    render(
      <CustomerSummaryCard
        {...defaultProps}
        avgWeightLbs={0}
        totalLoadCount={0}
      />,
    )
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(screen.getByText(/No shipment history found/i)).toBeTruthy()
  })

  it('does not show "No shipment history" when data is present', () => {
    render(<CustomerSummaryCard {...defaultProps} />)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText(/No shipment history/i)).toBeNull()
  })

  it('"Look Up Another" button calls onLookupAnother when clicked', () => {
    const onLookupAnother = vi.fn()
    render(<CustomerSummaryCard {...defaultProps} onLookupAnother={onLookupAnother} />)
    fireEvent.click(screen.getByText('Look Up Another'))
    expect(onLookupAnother).toHaveBeenCalledTimes(1)
  })
})
