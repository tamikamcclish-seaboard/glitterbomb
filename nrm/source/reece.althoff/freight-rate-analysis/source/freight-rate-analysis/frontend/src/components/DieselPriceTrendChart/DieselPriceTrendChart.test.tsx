import { describe, it, expect, beforeAll } from 'vitest'
import { render } from '@testing-library/react'
import DieselPriceTrendChart from './index'
import { dieselPriceService } from '../../services/mock/dieselPriceService.mock'
import type { DieselPricePoint } from '../../types/common'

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

describe('DieselPriceTrendChart', () => {
  let data: DieselPricePoint[]

  beforeAll(async () => {
    data = await dieselPriceService.getDieselPrices()
  })

  it('renders without throwing given valid data', () => {
    expect(() => render(<DieselPriceTrendChart data={data} />)).not.toThrow()
  })

  it('renders an SVG element', () => {
    const { container } = render(<DieselPriceTrendChart data={data} />)
    expect(container.querySelector('svg')).not.toBeNull()
  })

  it('renders with an empty data array without throwing', () => {
    expect(() => render(<DieselPriceTrendChart data={[]} />)).not.toThrow()
  })
})
