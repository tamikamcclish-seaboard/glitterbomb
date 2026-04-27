// DieselPriceTrendChart — D3.js line chart (F-H7/F-H9)
import { useRef, useEffect } from 'react'
import * as d3 from 'd3'
import type { DieselPricePoint } from '../../types/common'
import styles from './DieselPriceTrendChart.module.css'

interface DieselPriceTrendChartProps {
  data: DieselPricePoint[]
}

export default function DieselPriceTrendChart({ data }: DieselPriceTrendChartProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || data.length === 0) return

    const margin = { top: 20, right: 20, bottom: 40, left: 72 }
    const totalHeight = 220
    const totalWidth = containerRef.current.clientWidth
    const innerWidth = totalWidth - margin.left - margin.right
    const innerHeight = totalHeight - margin.top - margin.bottom

    d3.select(svgRef.current).selectAll('*').remove()

    const svg = d3
      .select(svgRef.current)
      .attr('width', totalWidth)
      .attr('height', totalHeight)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    const parsed = data.map(d => ({
      date: new Date(d.period),
      value: d.value,
    }))

    const xScale = d3
      .scaleTime()
      .domain(d3.extent(parsed, d => d.date) as [Date, Date])
      .range([0, innerWidth])

    const yMin = d3.min(parsed, d => d.value) ?? 3.0
    const yMax = d3.max(parsed, d => d.value) ?? 4.5

    const yScale = d3
      .scaleLinear()
      .domain([yMin * 0.97, yMax * 1.03])
      .range([innerHeight, 0])

    // Area fill
    const area = d3
      .area<{ date: Date; value: number }>()
      .x(d => xScale(d.date))
      .y0(innerHeight)
      .y1(d => yScale(d.value))
      .curve(d3.curveMonotoneX)

    svg
      .append('path')
      .datum(parsed)
      .attr('fill', '#0E7C6E')
      .attr('fill-opacity', 0.15)
      .attr('d', area)

    // Line
    const line = d3
      .line<{ date: Date; value: number }>()
      .x(d => xScale(d.date))
      .y(d => yScale(d.value))
      .curve(d3.curveMonotoneX)

    svg
      .append('path')
      .datum(parsed)
      .attr('fill', 'none')
      .attr('stroke', '#0E7C6E')
      .attr('stroke-width', 2)
      .attr('d', line)

    // X axis — monthly ticks formatted "Mon 'YY"
    svg
      .append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(
        d3
          .axisBottom(xScale)
          .ticks(d3.timeMonth.every(1))
          .tickFormat(d => d3.timeFormat("%b '%y")(d as Date)),
      )
      .selectAll('text')
      .style('font-size', '11px')

    // Y axis — $/gal
    svg
      .append('g')
      .call(
        d3
          .axisLeft(yScale)
          .ticks(5)
          .tickFormat(d => `$${(d as number).toFixed(2)}`),
      )
      .selectAll('text')
      .style('font-size', '11px')

    // Y axis label
    svg
      .append('text')
      .attr('transform', 'rotate(-90)')
      .attr('y', -62)
      .attr('x', -(innerHeight / 2))
      .attr('text-anchor', 'middle')
      .style('font-size', '11px')
      .style('fill', '#666')
      .text('$/gal')

    // Tooltip overlay
    const tooltip = d3.select(tooltipRef.current)
    const bisectDate = d3.bisector<{ date: Date; value: number }, Date>(d => d.date).left

    svg
      .append('rect')
      .attr('width', innerWidth)
      .attr('height', innerHeight)
      .attr('fill', 'none')
      .attr('pointer-events', 'all')
      .on('mousemove', (event: MouseEvent) => {
        const [mx] = d3.pointer(event)
        const date = xScale.invert(mx)
        const idx = bisectDate(parsed, date, 1)
        const d0 = parsed[idx - 1]
        const d1 = parsed[idx]
        const pt =
          d1 && date.getTime() - d0.date.getTime() > d1.date.getTime() - date.getTime()
            ? d1
            : d0
        if (!pt) return
        const containerRect = containerRef.current!.getBoundingClientRect()
        const svgRect = svgRef.current!.getBoundingClientRect()
        const px = svgRect.left - containerRect.left + margin.left + xScale(pt.date)
        const py = svgRect.top - containerRect.top + margin.top + yScale(pt.value)
        tooltip
          .style('display', 'block')
          .style('left', `${px}px`)
          .style('top', `${py - 50}px`)
          .html(
            `${d3.timeFormat('%b %d, %Y')(pt.date)} — <strong>$${pt.value.toFixed(2)}/gal</strong>`,
          )
      })
      .on('mouseleave', () => {
        tooltip.style('display', 'none')
      })
  }, [data])

  return (
    <div ref={containerRef} className={styles.container}>
      <p className={styles.title}>National Diesel Price ($/gal)</p>
      <svg ref={svgRef} />
      <div ref={tooltipRef} className={styles.tooltip} style={{ display: 'none' }} />
    </div>
  )
}

