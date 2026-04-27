// TlRateHistoryChart — D3.js dual chart (rate + distance) with trend guidance (F-H2/F-H3)
import { useRef, useEffect, useState } from 'react'
import * as d3 from 'd3'
import type { TlRatePoint } from '../../types/common'
import type { OriginKey } from '../../services/mock/homeService.mock'
import styles from './TlRateHistoryChart.module.css'

// Assumed CWT per full TL load (40,000 lbs) used to derive $/mile
const AVG_LOAD_CWT = 400

interface TlRateHistoryChartProps {
  data: TlRatePoint[]
  origin: OriginKey
}

type RateMode = 'cwt' | 'mile'

interface TrendInfo {
  headline: string
  detail: string
}

function getTrend(values: number[]): 'up' | 'down' | 'flat' {
  if (values.length < 4) return 'flat'
  const half = Math.floor(values.length / 2)
  const firstHalfAvg = values.slice(0, half).reduce((a, b) => a + b, 0) / half
  const secondHalfAvg = values.slice(half).reduce((a, b) => a + b, 0) / (values.length - half)
  const pct = (secondHalfAvg - firstHalfAvg) / firstHalfAvg
  if (pct > 0.015) return 'up'
  if (pct < -0.015) return 'down'
  return 'flat'
}

function computeTrendGuidance(data: TlRatePoint[]): TrendInfo | null {
  if (data.length < 5) return null
  const rateDir = getTrend(data.map(d => d.avgRate))
  const distDir = getTrend(data.map(d => d.avgDist))

  if (rateDir === 'up' && distDir === 'up') {
    return {
      headline: 'Avg distance driving rate higher',
      detail: 'Both linehaul rates and average lane distance are trending upward. Consider reviewing lane pricing for affected origins.',
    }
  }
  if (rateDir === 'up' && distDir === 'flat') {
    return {
      headline: 'Rates rising independent of distance',
      detail: 'Linehaul rates are increasing while avg distance holds steady. Market rate pressure or fuel cost changes may be the driver.',
    }
  }
  if (rateDir === 'up' && distDir === 'down') {
    return {
      headline: 'Rates rising despite shorter distances',
      detail: 'Rates are climbing even as avg lane distance shortens — possible tightening carrier capacity or market-rate pressure.',
    }
  }
  if (rateDir === 'down' && distDir === 'up') {
    return {
      headline: 'Distance up but rates easing',
      detail: 'Avg lane distance is growing while rates are softening. Favorable carrier market conditions may be offsetting distance costs.',
    }
  }
  if (rateDir === 'down' && distDir === 'down') {
    return {
      headline: 'Rates and distance both declining',
      detail: 'Shorter avg lanes and softening rates. Monitor for shifts in customer mix or origin utilization.',
    }
  }
  if (rateDir === 'down') {
    return {
      headline: 'Rates softening',
      detail: 'Linehaul rates are trending downward. Review whether model rates reflect current market conditions.',
    }
  }
  return {
    headline: 'Rates and distance stable',
    detail: 'No significant trend detected across the selected origin.',
  }
}

function drawLineChart(
  svgEl: SVGSVGElement,
  containerEl: HTMLDivElement,
  tooltipEl: HTMLDivElement,
  points: { date: Date; val: number }[],
  color: string,
  yFormat: (v: number) => string,
  yLabel: string,
  leftMargin = 72,
) {
  const margin = { top: 16, right: 16, bottom: 36, left: leftMargin }
  const totalHeight = 200
  const totalWidth = containerEl.clientWidth || 300
  const innerWidth = totalWidth - margin.left - margin.right
  const innerHeight = totalHeight - margin.top - margin.bottom

  d3.select(svgEl).selectAll('*').remove()
  const svg = d3
    .select(svgEl)
    .attr('width', totalWidth)
    .attr('height', totalHeight)
    .append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`)

  const xScale = d3
    .scaleTime()
    .domain(d3.extent(points, d => d.date) as [Date, Date])
    .range([0, innerWidth])

  const yMin = d3.min(points, d => d.val) ?? 0
  const yMax = d3.max(points, d => d.val) ?? 0
  const yScale = d3
    .scaleLinear()
    .domain([yMin * 0.97, yMax * 1.03])
    .range([innerHeight, 0])

  // Area
  const area = d3
    .area<{ date: Date; val: number }>()
    .x(d => xScale(d.date))
    .y0(innerHeight)
    .y1(d => yScale(d.val))
    .curve(d3.curveMonotoneX)

  svg.append('path').datum(points).attr('fill', color).attr('fill-opacity', 0.12).attr('d', area)

  // Line
  const line = d3
    .line<{ date: Date; val: number }>()
    .x(d => xScale(d.date))
    .y(d => yScale(d.val))
    .curve(d3.curveMonotoneX)

  svg.append('path').datum(points).attr('fill', 'none').attr('stroke', color).attr('stroke-width', 2).attr('d', line)

  // X axis
  svg
    .append('g')
    .attr('transform', `translate(0,${innerHeight})`)
    .call(d3.axisBottom(xScale).ticks(d3.timeMonth.every(1)).tickFormat(d => d3.timeFormat("%b '%y")(d as Date)))
    .selectAll('text')
    .style('font-size', '11px')

  // Y axis
  svg
    .append('g')
    .call(d3.axisLeft(yScale).ticks(5).tickFormat(d => yFormat(d as number)))
    .selectAll('text')
    .style('font-size', '11px')

  // Y label
  svg
    .append('text')
    .attr('transform', 'rotate(-90)')
    .attr('y', -84)
    .attr('x', -(innerHeight / 2))
    .attr('text-anchor', 'middle')
    .style('font-size', '11px')
    .style('fill', '#6b7280')
    .text(yLabel)

  // Tooltip overlay
  const tooltip = d3.select(tooltipEl)
  const bisect = d3.bisector<{ date: Date; val: number }, Date>(d => d.date).left

  svg
    .append('rect')
    .attr('width', innerWidth)
    .attr('height', innerHeight)
    .attr('fill', 'none')
    .attr('pointer-events', 'all')
    .on('mousemove', (event: MouseEvent) => {
      const [mx] = d3.pointer(event)
      const date = xScale.invert(mx)
      const idx = bisect(points, date, 1)
      const d0 = points[idx - 1]
      const d1 = points[idx]
      const pt = d1 && date.getTime() - d0.date.getTime() > d1.date.getTime() - date.getTime() ? d1 : d0
      if (!pt) return
      const cRect = containerEl.getBoundingClientRect()
      const sRect = svgEl.getBoundingClientRect()
      const px = sRect.left - cRect.left + margin.left + xScale(pt.date)
      const py = sRect.top - cRect.top + margin.top + yScale(pt.val)
      tooltip
        .style('display', 'block')
        .style('left', `${px}px`)
        .style('top', `${py - 50}px`)
        .html(`${d3.timeFormat('%b %d, %Y')(pt.date)}<br/><strong>${yFormat(pt.val)}</strong>`)
    })
    .on('mouseleave', () => tooltip.style('display', 'none'))
}

export default function TlRateHistoryChart({ data, origin }: TlRateHistoryChartProps) {
  const rateContainerRef = useRef<HTMLDivElement>(null)
  const rateSvgRef = useRef<SVGSVGElement>(null)
  const rateTooltipRef = useRef<HTMLDivElement>(null)

  const distContainerRef = useRef<HTMLDivElement>(null)
  const distSvgRef = useRef<SVGSVGElement>(null)
  const distTooltipRef = useRef<HTMLDivElement>(null)

  const [trendInfo, setTrendInfo] = useState<TrendInfo | null>(null)
  const [rateMode, setRateMode] = useState<RateMode>('cwt')

  useEffect(() => {
    if (data.length === 0) return
    if (!rateSvgRef.current || !rateContainerRef.current || !rateTooltipRef.current) return
    if (!distSvgRef.current || !distContainerRef.current || !distTooltipRef.current) return

    const rateParsed = data.map(d => ({
      date: new Date(d.period),
      val: rateMode === 'cwt'
        ? d.avgRate
        : (d.avgRate * AVG_LOAD_CWT) / d.avgDist,
    }))
    const distParsed = data.map(d => ({ date: new Date(d.period), val: d.avgDist }))

    drawLineChart(
      rateSvgRef.current,
      rateContainerRef.current,
      rateTooltipRef.current,
      rateParsed,
      '#02519B',
      v => `$${v.toFixed(rateMode === 'mile' ? 3 : 2)}${rateMode === 'cwt' ? '/CWT' : '/mi'}`,
      rateMode === 'cwt' ? '$/CWT' : '$/mi',
      96,
    )

    drawLineChart(
      distSvgRef.current,
      distContainerRef.current,
      distTooltipRef.current,
      distParsed,
      '#F0682E',
      v => `${Math.round(v)} mi`,
      'Miles',
    )

    setTrendInfo(computeTrendGuidance(data))
  }, [data, origin, rateMode])

  const rateSubLabel = rateMode === 'cwt' ? 'Avg Rate ($/CWT)' : 'Avg Rate ($/mile)'

  return (
    <div className={styles.chartWrap}>
      <div className={styles.dualGrid}>
        <div>
          <div className={styles.chartSubLabelRow}>
            <span className={styles.chartSubLabel}>{rateSubLabel}</span>
            <div className={styles.modePillGroup}>
              <button
                className={rateMode === 'cwt' ? `${styles.modePill} ${styles.modePillActive}` : styles.modePill}
                onClick={() => setRateMode('cwt')}
              >
                $/CWT
              </button>
              <button
                className={rateMode === 'mile' ? `${styles.modePill} ${styles.modePillActive}` : styles.modePill}
                onClick={() => setRateMode('mile')}
              >
                $/Mile
              </button>
            </div>
          </div>
          <div ref={rateContainerRef} className={styles.container}>
            <svg ref={rateSvgRef} />
            <div ref={rateTooltipRef} className={styles.tooltip} style={{ display: 'none' }} />
          </div>
        </div>
        <div>
          <div className={styles.chartSubLabel}>Avg Distance (miles)</div>
          <div ref={distContainerRef} className={styles.container}>
            <svg ref={distSvgRef} />
            <div ref={distTooltipRef} className={styles.tooltip} style={{ display: 'none' }} />
          </div>
        </div>
      </div>

      {trendInfo && (
        <div className={styles.trendPanel} role="status">
          <svg className={styles.trendIcon} viewBox="0 0 24 24" fill="#02519B" aria-hidden="true">
            <path d="M21 6.5l-4-4-6.5 6.5-3-3L3 10.5 4.5 12l4.5-4.5 3 3L19 4l2 2.5z"/>
          </svg>
          <div>
            <div className={styles.trendHeadline}>{trendInfo.headline}</div>
            <div className={styles.trendDetail}>{trendInfo.detail}</div>
          </div>
        </div>
      )}

      <p className={styles.chartNote}>
        Linehaul rates and average lane distance for the selected origin.
      </p>
    </div>
  )
}
