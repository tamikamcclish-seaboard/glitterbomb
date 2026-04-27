import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import WeightHistoryChart from '../index'
import type { WeightHistoryWindow } from '../../../types/customer'

// jsdom does not implement ResizeObserver
;(window as any).ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// jsdom does not compute layout — give containers a non-zero clientWidth
Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
  configurable: true,
  value: 800,
})

const mockWindows: WeightHistoryWindow[] = [
  { windowDays: 30,  avgWeight: 15000, minWeight: 8000,  maxWeight: 22000, loadCount: 4 },
  { windowDays: 90,  avgWeight: 17000, minWeight: 7000,  maxWeight: 24000, loadCount: 12 },
  { windowDays: 180, avgWeight: 16000, minWeight: 6000,  maxWeight: 25000, loadCount: 22 },
  { windowDays: 365, avgWeight: 16500, minWeight: 5500,  maxWeight: 26000, loadCount: 38 },
]

describe('WeightHistoryChart', () => {
  it('renders without crash when given 4 windows', () => {
    expect(() => render(<WeightHistoryChart windows={mockWindows} />)).not.toThrow()
  })

  it('renders SVG elements', () => {
    const { container } = render(<WeightHistoryChart windows={mockWindows} />)
    expect(container.querySelectorAll('svg').length).toBeGreaterThan(0)
  })

  it('renders window labels 30D, 90D, 180D, 365D as pill buttons', () => {
    const { getByRole } = render(<WeightHistoryChart windows={mockWindows} />)
    // D3 axis also renders SVG text nodes with the same labels — target buttons by role
    expect(getByRole('button', { name: /30D/ })).toBeTruthy()
    expect(getByRole('button', { name: /90D/ })).toBeTruthy()
    expect(getByRole('button', { name: /180D/ })).toBeTruthy()
    expect(getByRole('button', { name: /365D/ })).toBeTruthy()
  })

  it('renders FTL reference line label in the SVG', () => {
    const { container } = render(<WeightHistoryChart windows={mockWindows} />)
    const svgTexts = Array.from(container.querySelectorAll('svg text'))
    const ftlText = svgTexts.find(el => el.textContent === 'FTL')
    expect(ftlText).toBeTruthy()
  })

  it('renders nothing when given an empty windows array', () => {
    const { container } = render(<WeightHistoryChart windows={[]} />)
    expect(container.firstChild).toBeNull()
  })

  it('re-renders when windows prop changes with new avgWeight values', () => {
    const newWindows: WeightHistoryWindow[] = [
      { windowDays: 30,  avgWeight: 20000, minWeight: 10000, maxWeight: 30000, loadCount: 5 },
      { windowDays: 90,  avgWeight: 21000, minWeight: 11000, maxWeight: 31000, loadCount: 15 },
    ]
    const { rerender, container } = render(<WeightHistoryChart windows={mockWindows} />)
    expect(container.querySelector('svg')).not.toBeNull()
    expect(() => rerender(<WeightHistoryChart windows={newWindows} />)).not.toThrow()
    expect(container.querySelector('svg')).not.toBeNull()
  })
})
