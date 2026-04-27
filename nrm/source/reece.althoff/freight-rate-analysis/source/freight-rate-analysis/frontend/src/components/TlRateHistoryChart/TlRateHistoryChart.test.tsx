import { describe, it, expect, beforeAll } from 'vitest'
import { render } from '@testing-library/react'
import TlRateHistoryChart from './index'
import { homeService } from '../../services/mock/homeService.mock'
import type { TlRatePoint } from '../../types/common'
import type { OriginKey } from '../../services/mock/homeService.mock'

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

describe('TlRateHistoryChart', () => {
  let data: TlRatePoint[]

  beforeAll(async () => {
    data = await homeService.getTlRateHistory('All')
  })

  it('renders without throwing given valid data', () => {
    expect(() =>
      render(<TlRateHistoryChart data={data} origin="All" />)
    ).not.toThrow()
  })

  it('renders an SVG element', () => {
    const { container } = render(<TlRateHistoryChart data={data} origin="All" />)
    expect(container.querySelector('svg')).not.toBeNull()
  })

  it('does not throw when re-rendered with a different window prop', () => {
    const origins: OriginKey[] = ['All', '360', '440', '960']
    for (const o of origins) {
      expect(() =>
        render(<TlRateHistoryChart data={data} origin={o} />)
      ).not.toThrow()
    }
  })
})
