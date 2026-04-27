/**
 * Performance test for NFR-04 and NFR-05.
 *
 * NFR-04: GET /api/work-items with 500 items → p95 < 2000ms
 * NFR-05: POST /api/work-items/:id/transitions → p95 < 500ms
 *
 * Run with: npx playwright test e2e/performance.spec.ts
 * (Backend must be running at http://localhost:5000 with 500+ items seeded)
 */
import { test, expect } from '@playwright/test'

const API_BASE = 'http://localhost:5000/api'
const AUTH_HEADER = {
  'X-MS-CLIENT-PRINCIPAL': Buffer.from(
    JSON.stringify({
      identityProvider: 'aad',
      userId: 'perf-test-user',
      userDetails: 'perf@test.com',
      userRoles: ['Executive'],
    }),
  ).toString('base64'),
}

async function measureP95(samples: number[]): Promise<number> {
  samples.sort((a, b) => a - b)
  const idx = Math.ceil(samples.length * 0.95) - 1
  return samples[idx]
}

// ── NFR-04: GET /api/work-items p95 < 2000ms ─────────────────────────────────

test('NFR-04: GET /api/work-items p95 < 2000ms', async ({ request }) => {
  const RUNS = 20
  const samples: number[] = []

  for (let i = 0; i < RUNS; i++) {
    const start = Date.now()
    const res = await request.get(`${API_BASE}/work-items`, { headers: AUTH_HEADER })
    const elapsed = Date.now() - start
    expect(res.ok(), `Run ${i}: GET /work-items returned ${res.status()}`).toBeTruthy()
    samples.push(elapsed)
  }

  const p95 = await measureP95(samples)
  console.log(`NFR-04: GET /api/work-items — p95=${p95}ms (samples=${RUNS})`)
  expect(p95, `p95 must be < 2000ms, got ${p95}ms`).toBeLessThan(2000)
})

// ── NFR-05: POST /api/work-items/:id/transitions p95 < 500ms ─────────────────

test('NFR-05: POST transition p95 < 500ms', async ({ request }) => {
  // Create a work item and transition it New → Active repeatedly
  const createRes = await request.post(`${API_BASE}/work-items`, {
    headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
    data: { title: 'NFR-05 Perf Test Item', priority: 'Medium' },
  })
  expect(createRes.ok()).toBeTruthy()
  const item = await createRes.json()

  const RUNS = 20
  const samples: number[] = []
  let currentStatus = 'New'

  for (let i = 0; i < RUNS; i++) {
    // Alternate between Active and Waiting to avoid terminal states
    const toStatus = currentStatus === 'New' || currentStatus === 'Waiting' ? 'Active' : 'Waiting'

    const start = Date.now()
    const res = await request.post(`${API_BASE}/work-items/${item.id}/transitions`, {
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      data: { toStatus },
    })
    const elapsed = Date.now() - start

    if (res.ok()) {
      samples.push(elapsed)
      currentStatus = toStatus
    }
  }

  const p95 = await measureP95(samples)
  console.log(`NFR-05: POST transition — p95=${p95}ms (samples=${samples.length})`)
  expect(p95, `p95 must be < 500ms, got ${p95}ms`).toBeLessThan(500)
})
