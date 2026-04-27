// WeightHistoryChart — 2-panel chart: histogram (left) + lollipop (right) [Task 35]
import { useRef, useEffect, useState } from 'react'
import * as d3 from 'd3'
import type { WeightHistoryWindow } from '../../types/customer'
import styles from './WeightHistoryChart.module.css'

interface WeightHistoryChartProps {
  windows: WeightHistoryWindow[]
  customerNumber?: string
}

const BINS = [
  { label: '0–4,999',       min: 0,     max: 4999,  m: '1.00' },
  { label: '5,000–7,499',   min: 5000,  max: 7499,  m: '0.80' },
  { label: '7,500–9,999',   min: 7500,  max: 9999,  m: '0.60' },
  { label: '10,000–14,999', min: 10000, max: 14999, m: '0.40' },
  { label: '15,000–19,999', min: 15000, max: 19999, m: '0.30' },
  { label: '20,000–24,999', min: 20000, max: 24999, m: '0.25' },
  { label: '25,000–29,999', min: 25000, max: 29999, m: '0.15' },
  { label: '30,000–34,999', min: 30000, max: 34999, m: '0.10' },
  { label: '35,000–38,499', min: 35000, max: 38499, m: '0.05' },
  { label: '38,500+',       min: 38500, max: 45000, m: '0.00' },
]

/** Abramowitz & Stegun error function approximation (max error < 1.5×10⁻⁷) */
function erf(x: number): number {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741
  const a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911
  const sign = x < 0 ? -1 : 1
  const ax = Math.abs(x)
  const t = 1.0 / (1.0 + p * ax)
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-ax * ax)
  return sign * y
}

function normalCDF(x: number, mu: number, sigma: number): number {
  return 0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)))
}

/** CDF-based bin probability — gives accurate distribution even for narrow σ */
function simulateDistribution(
  avgWeight: number,
  minWeight: number,
  maxWeight: number,
  totalLoads: number,
): number[] {
  const mu = avgWeight
  const sigma = Math.max((maxWeight - minWeight) / 4, avgWeight * 0.05, 500)
  const probs = BINS.map((bin, i) => {
    const isLast = i === BINS.length - 1
    const pUpper = isLast ? 1 : normalCDF(bin.max, mu, sigma)
    const pLower = normalCDF(bin.min, mu, sigma)
    return Math.max(0, pUpper - pLower)
  })
  const totalProb = probs.reduce((a, b) => a + b, 0)
  if (totalProb === 0) return BINS.map(() => 0)
  return probs.map(p => Math.max(0, Math.round((p / totalProb) * totalLoads)))
}

export default function WeightHistoryChart({ windows }: WeightHistoryChartProps) {
  const [distWindowDays, setDistWindowDays] = useState<number>(windows[0]?.windowDays ?? 30)

  const lollipopContainerRef = useRef<HTMLDivElement>(null)
  const lollipopSvgRef       = useRef<SVGSVGElement>(null)
  const lollipopTooltipRef   = useRef<HTMLDivElement>(null)
  const histContainerRef     = useRef<HTMLDivElement>(null)
  const histSvgRef           = useRef<SVGSVGElement>(null)

  // ── Lollipop chart ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!lollipopSvgRef.current || !lollipopContainerRef.current || windows.length === 0) return

    const draw = () => {
      if (!lollipopSvgRef.current || !lollipopContainerRef.current) return

      const margin = { top: 30, right: 20, bottom: 40, left: 70 }
      const totalHeight = 320
      const totalWidth  = lollipopContainerRef.current.clientWidth
      const innerWidth  = totalWidth  - margin.left - margin.right
      const innerHeight = totalHeight - margin.top  - margin.bottom

      const svgSel = d3.select(lollipopSvgRef.current)
      svgSel.selectAll('*').remove()
      svgSel.attr('width', totalWidth).attr('height', totalHeight)

      const svg = svgSel.append('g').attr('transform', `translate(${margin.left},${margin.top})`)

      // Reversed domain: 365D, 180D, 90D, 30D
      const labels  = [...windows].reverse().map(w => `${w.windowDays}D`)
      const xScale  = d3.scaleBand<string>().domain(labels).range([0, innerWidth]).padding(0.3)
      const yScale  = d3.scaleLinear().domain([0, 45000]).range([innerHeight, 0])

      // Build a lookup map: label → window data
      const windowMap = new Map(windows.map(w => [`${w.windowDays}D`, w]))

      // FTL reference line @ 38,500 lbs
      svg.append('line')
        .attr('x1', 0).attr('x2', innerWidth)
        .attr('y1', yScale(38500)).attr('y2', yScale(38500))
        .attr('stroke', '#F0682E').attr('stroke-width', 1.5).attr('stroke-dasharray', '5,4')
      svg.append('text')
        .attr('x', innerWidth).attr('y', yScale(38500) - 5)
        .attr('text-anchor', 'end')
        .style('font-size', '11px').style('fill', '#F0682E').style('font-weight', '700')
        .text('FTL')

      // Draw bars
      labels.forEach(label => {
        const w = windowMap.get(label)!
        const x = xScale(label)!
        const barWidth = xScale.bandwidth()
        const barHeight = innerHeight - yScale(w.avgWeight)

        // Bar
        svg.append('rect')
          .attr('x', x)
          .attr('y', yScale(w.avgWeight))
          .attr('width', barWidth)
          .attr('height', barHeight)
          .attr('fill', 'rgba(2, 81, 155, 0.6)')
          .attr('stroke', '#02519B')
          .attr('stroke-width', 1)

        // Error line (min–max range)
        const cx = x + barWidth / 2
        svg.append('line')
          .attr('x1', cx).attr('x2', cx)
          .attr('y1', yScale(w.maxWeight)).attr('y2', yScale(w.minWeight))
          .attr('stroke', '#02519B').attr('stroke-width', 1.5)

        // Error caps
        const capW = 6
        svg.append('line')
          .attr('x1', cx - capW / 2).attr('x2', cx + capW / 2)
          .attr('y1', yScale(w.maxWeight)).attr('y2', yScale(w.maxWeight))
          .attr('stroke', '#02519B').attr('stroke-width', 1.5)
        svg.append('line')
          .attr('x1', cx - capW / 2).attr('x2', cx + capW / 2)
          .attr('y1', yScale(w.minWeight)).attr('y2', yScale(w.minWeight))
          .attr('stroke', '#02519B').attr('stroke-width', 1.5)

        // Data label above bar
        svg.append('text')
          .attr('x', cx).attr('y', yScale(w.maxWeight) - 8)
          .attr('text-anchor', 'middle')
          .style('font-size', '10px').style('fill', '#1a1a1a')
          .text(`${w.avgWeight.toLocaleString()} lbs`)
      })

      // X axis
      svg.append('g')
        .attr('transform', `translate(0,${innerHeight})`)
        .call(d3.axisBottom(xScale))
        .selectAll('text').style('font-size', '12px')

      // Y axis
      svg.append('g')
        .call(
          d3.axisLeft(yScale).ticks(6)
            .tickFormat(d => `${((d as number) / 1000).toFixed(0)}K`),
        )
        .selectAll('text').style('font-size', '11px')

      // Y axis label
      svg.append('text')
        .attr('transform', 'rotate(-90)')
        .attr('y', -58).attr('x', -(innerHeight / 2))
        .attr('text-anchor', 'middle')
        .style('font-size', '11px').style('fill', '#666')
        .text('Weight (lbs)')

      // Tooltips — transparent hit rects per bar
      const tooltip = d3.select(lollipopTooltipRef.current)
      labels.forEach(label => {
        const w = windowMap.get(label)!
        const x = xScale(label)!
        const barWidth = xScale.bandwidth()
        svg.append('rect')
          .attr('x', x)
          .attr('y', 0)
          .attr('width', barWidth)
          .attr('height', innerHeight)
          .attr('fill', 'transparent')
          .attr('pointer-events', 'all')
          .on('mouseenter', () => {
            const containerRect = lollipopContainerRef.current!.getBoundingClientRect()
            const svgRect       = lollipopSvgRef.current!.getBoundingClientRect()
            const px = svgRect.left - containerRect.left + margin.left + x + barWidth / 2
            const py = svgRect.top  - containerRect.top  + margin.top  + yScale(w.avgWeight)
            tooltip
              .style('display', 'block')
              .style('left', `${px}px`)
              .style('top', `${py - 60}px`)
              .html(
                `Avg: ${w.avgWeight.toLocaleString()} | Min: ${w.minWeight.toLocaleString()} | Max: ${w.maxWeight.toLocaleString()} | Loads: ${w.loadCount}`,
              )
          })
          .on('mouseleave', () => tooltip.style('display', 'none'))
      })
    }

    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(lollipopContainerRef.current)
    return () => ro.disconnect()
  }, [windows])

  // ── Histogram ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!histSvgRef.current || !histContainerRef.current || windows.length === 0) return

    const draw = () => {
      if (!histSvgRef.current || !histContainerRef.current) return

      const selectedWin = windows.find(w => w.windowDays === distWindowDays) ?? windows[0]
      const win365      = windows.find(w => w.windowDays === 365) ?? windows[windows.length - 1]
      const counts      = simulateDistribution(
        selectedWin.avgWeight,
        selectedWin.minWeight,
        selectedWin.maxWeight,
        win365.loadCount,
      )

      const margin = { top: 30, right: 10, bottom: 40, left: 96 }
      const totalHeight = 320
      const totalWidth  = histContainerRef.current.clientWidth
      const innerWidth  = totalWidth  - margin.left - margin.right
      const innerHeight = totalHeight - margin.top  - margin.bottom

      const svgSel = d3.select(histSvgRef.current)
      svgSel.selectAll('*').remove()
      svgSel.attr('width', totalWidth).attr('height', totalHeight)

      const svg = svgSel.append('g').attr('transform', `translate(${margin.left},${margin.top})`)

      const maxCount = Math.max(...counts, 1)
      const xScale   = d3.scaleLinear().domain([0, maxCount]).range([0, innerWidth]).nice()

      // Bins ordered highest-weight at top to match lollipop orientation
      const binLabels = [...BINS.map(b => b.label)].reverse()
      const yScale    = d3.scaleBand<string>().domain(binLabels).range([0, innerHeight]).padding(0.2)

      // Horizontal bars — yScale(bin.label) gives correct Y for each weight tier
      BINS.forEach((bin, i) => {
        svg.append('rect')
          .attr('x', 0)
          .attr('y', yScale(bin.label)!)
          .attr('width', xScale(counts[i]))
          .attr('height', yScale.bandwidth())
          .attr('fill', 'rgba(2, 81, 155, 0.35)')
          .attr('stroke', '#02519B')
          .attr('stroke-width', 1)
      })

      // X axis
      svg.append('g')
        .attr('transform', `translate(0,${innerHeight})`)
        .call(d3.axisBottom(xScale).ticks(4))
        .selectAll('text').style('font-size', '10px')

      // X axis label
      svg.append('text')
        .attr('x', innerWidth / 2).attr('y', innerHeight + 35)
        .attr('text-anchor', 'middle')
        .style('font-size', '11px').style('fill', '#666')
        .text('Load Count')

      // Y axis (bin labels with M factor, no domain line)
      const binsReversed = [...BINS].reverse()
      const yAxisG = svg.append('g').call(d3.axisLeft(yScale).tickSize(0))
      yAxisG.select('.domain').remove()
      yAxisG.selectAll('.tick').each(function(_, i) {
        const bin = binsReversed[i]
        if (!bin) return

        // Remove the default text element and rebuild with 2-line layout
        d3.select(this).select('text').remove()

        // Each tick needs two tspans vertically centered on the band midpoint.
        // Band center is at y=0 for each tick (D3 positions the tick group at band center).
        // We offset line 1 up by ~0.55em and line 2 down by ~0.55em so the pair is centered.
        const g = d3.select(this)
        const txt = g.append('text')
          .attr('text-anchor', 'end')
          .attr('x', -6)
          .attr('y', 0)

        // Line 1 — weight range, shifted up half the pair height
        txt.append('tspan')
          .attr('x', -6)
          .attr('dy', '-0.35em')
          .style('font-size', '9px')
          .style('fill', '#333')
          .text(bin.label)

        // Line 2 — M factor, shifted down
        txt.append('tspan')
          .attr('x', -6)
          .attr('dy', '1.15em')
          .style('font-size', '8px')
          .style('fill', '#888')
          .text(`M = ${bin.m}`)
      })
    }

    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(histContainerRef.current)
    return () => ro.disconnect()
  }, [windows, distWindowDays])

  if (windows.length === 0) return null

  return (
    <div className={styles.card}>
      <div className={styles.grid}>
        {/* LEFT — histogram */}
        <div className={styles.leftPanel}>
          <div className={styles.panelLabel}>Load Count by Weight Tier</div>
          <div className={styles.pillRow} role="group" aria-label="Distribution time window">
            {windows.map(w => (
              <button
                key={w.windowDays}
                type="button"
                className={
                  w.windowDays === distWindowDays
                    ? `${styles.pill} ${styles.pillActive}`
                    : styles.pill
                }
                onClick={() => setDistWindowDays(w.windowDays)}
              >
                {w.windowDays}D
              </button>
            ))}
          </div>
          <div ref={histContainerRef} className={styles.svgContainer}>
            <svg ref={histSvgRef} />
          </div>
        </div>

        {/* RIGHT — lollipop */}
        <div className={styles.rightPanel}>
          <div className={styles.panelLabel}>Weight by Window</div>
          <div className={styles.spacer} aria-hidden="true" />
          <div ref={lollipopContainerRef} className={styles.svgContainer}>
            <svg ref={lollipopSvgRef} />
            <div ref={lollipopTooltipRef} className={styles.tooltip} style={{ display: 'none' }} />
          </div>
        </div>
      </div>
    </div>
  )
}

