import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Home from './index'

vi.mock('../../services', () => ({
  homeService: { getTlRateHistory: vi.fn().mockResolvedValue([]) },
  dieselPriceService: { getDieselPrices: vi.fn().mockResolvedValue([]) },
}))

// jsdom does not implement ResizeObserver (used by chart components)
;(window as any).ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function renderHome() {
  return render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>
  )
}

describe('Home page', () => {
  it('renders without throwing', () => {
    expect(() => renderHome()).not.toThrow()
  })

  it('displays origin-selection pill buttons for all origins', async () => {
    renderHome()
    await waitFor(() => {
      expect(screen.getByText('All')).toBeInTheDocument()
      expect(screen.getByText('360 \u2014 Guymon, OK')).toBeInTheDocument()
      expect(screen.getByText('440 \u2014 Sioux City, IA')).toBeInTheDocument()
      expect(screen.getByText('960 \u2014 St. Joseph, MO')).toBeInTheDocument()
    })
  })

})