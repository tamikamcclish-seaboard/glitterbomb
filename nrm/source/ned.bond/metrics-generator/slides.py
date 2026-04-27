"""
Slide-building and presentation helper functions for the Quarterly Metrics deck.
"""

from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.chart.data import ChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LEGEND_POSITION
from datetime import datetime
from constants import *


# ─────────────────────────────────────────────
# PRESENTATION HELPERS
# ─────────────────────────────────────────────

def blank_slide(prs):
    blank_layout = prs.slide_layouts[6]     # truly blank layout
    return prs.slides.add_slide(blank_layout)


def remove_shape(shape):
    element = shape._element
    element.getparent().remove(element)


def reset_template_slide(prs):
    """Reuse the first slide from the template deck for regenerated content."""
    if prs.slides:
        slide = prs.slides[0]
        for shape in list(slide.shapes):
            if not shape.is_placeholder:
                remove_shape(shape)
        return slide

    return blank_slide(prs)


def add_rect(slide, left, top, width, height, fill_color, line_color=None, line_width=None):
    shape = slide.shapes.add_shape(
        1,  # MSO_SHAPE_TYPE.RECTANGLE
        Inches(left), Inches(top), Inches(width), Inches(height)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    if line_color:
        shape.line.color.rgb = line_color
        if line_width:
            shape.line.width = Pt(line_width)
    else:
        shape.line.fill.background()
    return shape


def add_text(slide, text, left, top, width, height,
             font_name=FONT_BODY, font_size=12, bold=False,
             color=BODY, align=PP_ALIGN.LEFT, wrap=True):
    txb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    txb.word_wrap = wrap
    tf = txb.text_frame
    tf.word_wrap = wrap
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    run.font.name = font_name
    run.font.size = Pt(font_size)
    run.font.bold = bold
    run.font.color.rgb = color
    return txb


def add_kpi_card(slide, left, top, width, height, label, value, value_color=ACCENT_BLUE, subtitle=None):
    """Seaboard-style KPI card with card background."""
    add_rect(slide, left, top, width, height, CARD_BG, STROKE, 0.5)
    add_text(slide, label,
             left=left + 0.12, top=top + 0.1, width=width - 0.24, height=0.3,
             font_size=9, bold=False, color=BODY, align=PP_ALIGN.CENTER)
    add_text(slide, str(value),
             left=left + 0.12, top=top + 0.35, width=width - 0.24, height=0.6,
             font_size=26, bold=True, color=value_color, align=PP_ALIGN.CENTER)
    if subtitle:
        add_text(slide, subtitle,
                 left=left + 0.12, top=top + 0.9, width=width - 0.24, height=0.25,
                 font_size=8, bold=False, color=BODY, align=PP_ALIGN.CENTER)


def set_title_placeholder(slide, text):
    if slide.shapes.title is not None:
        slide.shapes.title.text = text
        paragraph = slide.shapes.title.text_frame.paragraphs[0]
        paragraph.alignment = PP_ALIGN.LEFT
        for run in paragraph.runs:
            run.font.name = FONT_TITLE
            run.font.size = Pt(24)
            run.font.bold = False
            run.font.color.rgb = TITLE_RED
        return

    add_text(slide, text,
             left=0.5, top=0.3, width=8.5, height=0.6,
             font_name=FONT_TITLE, font_size=24, bold=False,
             color=TITLE_RED, align=PP_ALIGN.LEFT)


def style_axis(axis, font_size):
    axis.tick_labels.font.size = Pt(font_size)
    axis.tick_labels.font.color.rgb = SUBTLE_TEXT


def style_clustered_columns(chart, series_colors):
    chart.has_title = False
    chart.has_legend = True
    chart.legend.position = XL_LEGEND_POSITION.BOTTOM
    chart.legend.include_in_layout = False

    plot = chart.plots[0]
    plot.gap_width = 70
    for series, color in zip(plot.series, series_colors):
        series.format.fill.solid()
        series.format.fill.fore_color.rgb = color
        series.format.line.color.rgb = color

    style_axis(chart.category_axis, 8)
    style_axis(chart.value_axis, 9)


# ─────────────────────────────────────────────
# SLIDE 1: TITLE SLIDE
# ─────────────────────────────────────────────

def build_title_slide(prs, quarter_label=None, report_period=None):
    if quarter_label is None:
        quarter_label = "Q1 2026"
    if report_period is None:
        report_period = "January – March 2026"

    slide = blank_slide(prs)

    # Full blue background top half
    add_rect(slide, 0, 0, 13.33, 4.2, ACCENT_BLUE)

    # White bottom half
    add_rect(slide, 0, 4.2, 13.33, 3.8, WHITE)

    # Accent orange stripe
    add_rect(slide, 0, 4.0, 13.33, 0.22, ACCENT_ORANGE)

    # Title
    add_text(slide, f"{quarter_label} Quarterly Metrics",
             left=0.8, top=1.6, width=11.8, height=1.0,
             font_name=FONT_TITLE, font_size=38, bold=True, color=WHITE,
             align=PP_ALIGN.LEFT)

    # Metadata below stripe
    add_text(slide, f"Report Period:  {report_period}",
             left=0.8, top=4.5, width=8, height=0.4,
             font_size=14, bold=False, color=BODY, align=PP_ALIGN.LEFT)
    add_text(slide, "Data Sources:  PPM Metrics  |  Incident Tracker  |  Service Requests  |  After Hours Escalation Log",
             left=0.8, top=5.0, width=11, height=0.4,
             font_size=12, bold=False, color=BODY, align=PP_ALIGN.LEFT)
    add_text(slide, f"Generated:  {datetime.now().strftime('%B %d, %Y')}",
             left=0.8, top=5.45, width=8, height=0.4,
             font_size=12, bold=False, color=BODY, align=PP_ALIGN.LEFT)

    # Seaboard tag bottom right
    add_text(slide, "Seaboard Foods",
             left=9.5, top=6.8, width=3.6, height=0.4,
             font_size=13, bold=True, color=ACCENT_BLUE, align=PP_ALIGN.RIGHT)


# ─────────────────────────────────────────────
# SLIDE 2: WEEKLY TEAM HOURS SUMMARY + KPIs
# ─────────────────────────────────────────────

def build_summary_slide(prs, week_labels, focus_tasks, incident_counts, ah_counts, sr_counts, me_counts, quarter_label=None, slide=None):
    if quarter_label is None:
        quarter_label = "Q1 2026"

    slide = slide or blank_slide(prs)

    set_title_placeholder(slide, "AID Team Information")
    add_text(slide, f"{quarter_label} support metrics overview",
             left=0.40, top=1.18, width=4.7, height=0.25,
             font_name=FONT_BODY, font_size=10, bold=False,
             color=SUBTLE_TEXT, align=PP_ALIGN.LEFT)

    # ── KPI cards ──────────────────────────────
    incident_hours    = focus_tasks["Incidents"]
    enhancement_hours = focus_tasks["Minor Enhancements"]
    sr_hours          = focus_tasks["Service Requests"]
    total_incidents   = sum(incident_counts)
    total_ah          = sum(ah_counts)
    total_mes         = sum(me_counts)
    total_srs         = sum(sr_counts)
    avg_incident_hours    = round(sum(incident_hours) / len(week_labels), 1) if week_labels else 0
    avg_enhancement_hours = round(sum(enhancement_hours) / len(week_labels), 1) if week_labels else 0

    kpi_top  = 1.6
    card_w   = 1.45
    card_gap = 0.12
    starts   = [0.40 + i * (card_w + card_gap) for i in range(6)]
    add_kpi_card(slide, starts[0], kpi_top, card_w, 0.95, "Incident Hours Avg / Week",      f"{avg_incident_hours:,.1f}h",    ACCENT_BLUE)
    add_kpi_card(slide, starts[1], kpi_top, card_w, 0.95, "Minor Enhancements Avg / Week",  f"{avg_enhancement_hours:,.1f}h", ACCENT_ORANGE)
    add_kpi_card(slide, starts[2], kpi_top, card_w, 0.95, "Quarterly Incidents",             total_incidents,                  ACCENT_BLUE)
    add_kpi_card(slide, starts[3], kpi_top, card_w, 0.95, "Minor Enhancements",         total_mes,                        ACCENT_ORANGE)
    add_kpi_card(slide, starts[4], kpi_top, card_w, 0.95, "Service Requests",                total_srs,                        ACCENT_PURPLE)
    add_kpi_card(slide, starts[5], kpi_top, card_w, 0.95, "After-Hours Escalations",         total_ah,                         ACCENT_TEAL)

    add_text(slide, "Support Hours by Week",
             left=0.40, top=2.8, width=3.5, height=0.25,
             font_name=FONT_BODY, font_size=11, bold=True, color=BODY, align=PP_ALIGN.LEFT)
    add_text(slide, "Ticket Volume by Week",
             left=4.95, top=2.8, width=3.5, height=0.25,
             font_name=FONT_BODY, font_size=11, bold=True, color=BODY, align=PP_ALIGN.LEFT)

    hours_chart_data = ChartData()
    hours_chart_data.categories = week_labels
    hours_chart_data.add_series("Incident Hours",     incident_hours)
    hours_chart_data.add_series("Minor Enhancements", enhancement_hours)
    hours_chart_data.add_series("Service Req. Hours", sr_hours)

    x, y, cx, cy = Inches(0.40), Inches(3.1), Inches(4.35), Inches(3.15)
    hours_chart = slide.shapes.add_chart(
        XL_CHART_TYPE.COLUMN_CLUSTERED, x, y, cx, cy, hours_chart_data
    ).chart
    style_clustered_columns(hours_chart, [ACCENT_BLUE, ACCENT_ORANGE, ACCENT_PURPLE])

    volume_chart_data = ChartData()
    volume_chart_data.categories = week_labels
    volume_chart_data.add_series("Incident Count",   incident_counts)
    volume_chart_data.add_series("Minor Enhancements", me_counts)
    volume_chart_data.add_series("Service Requests", sr_counts)
    volume_chart_data.add_series("After-Hours",      ah_counts)

    x, y, cx, cy = Inches(4.95), Inches(3.1), Inches(4.35), Inches(3.15)
    volume_chart = slide.shapes.add_chart(
        XL_CHART_TYPE.COLUMN_CLUSTERED, x, y, cx, cy, volume_chart_data
    ).chart
    style_clustered_columns(volume_chart, [ACCENT_BLUE, ACCENT_ORANGE, ACCENT_PURPLE, ACCENT_TEAL])


def build_team_slide(prs, team_name, team_label, week_labels, team_hours, incident_counts, sr_counts, me_counts, ah_counts=None, tpi_counts=None, quarter_label=None):
    """Build a slide for a specific team's metrics."""
    if quarter_label is None:
        quarter_label = "Q1 2026"

    slide = blank_slide(prs)
    
    set_title_placeholder(slide, team_label)
    add_text(slide, f"{quarter_label} team performance metrics",
             left=0.40, top=0.80, width=4.7, height=0.25,
             font_name=FONT_BODY, font_size=10, bold=False,
             color=SUBTLE_TEXT, align=PP_ALIGN.LEFT)
    
    # KPI cards
    incident_hours = team_hours.get("Incidents", [0.0] * 14)
    sr_hours = team_hours.get("Service Requests", [0.0] * 14)
    enhancement_hours = team_hours.get("Minor Enhancements", [0.0] * 14)
    
    total_incidents = sum(incident_counts)
    total_mes = sum(me_counts)
    total_srs = sum(sr_counts)
    avg_incident_hours = round(sum(incident_hours) / len(week_labels), 1) if week_labels else 0
    avg_sr_hours = round(sum(sr_hours) / len(week_labels), 1) if week_labels else 0
    avg_enhancement_hours = round(sum(enhancement_hours) / len(week_labels), 1) if week_labels else 0
    
    # For ETL: 6 cards in 2 rows (3 per row)
    if ah_counts is not None:
        total_ah = sum(ah_counts)
        card_w = 1.9
        card_gap = 0.22
        row_gap = 0.1
        kpi_top = 1.3
        
        # Row 1: Hours averages (Incident, Minor Enhancements, Service Requests)
        starts_row1 = [0.40 + i * (card_w + card_gap) for i in range(3)]
        add_kpi_card(slide, starts_row1[0], kpi_top, card_w, 0.95, "Incident Hours Avg / Week", f"{avg_incident_hours:,.1f}h", ACCENT_BLUE)
        add_kpi_card(slide, starts_row1[1], kpi_top, card_w, 0.95, "Minor Enhancements Avg / Week", f"{avg_enhancement_hours:,.1f}h", ACCENT_ORANGE)
        add_kpi_card(slide, starts_row1[2], kpi_top, card_w, 0.95, "SR Hours Avg / Week", f"{avg_sr_hours:,.1f}h", ACCENT_PURPLE)
        
        # Row 2: 4 count cards
        kpi_top2 = kpi_top + 0.95 + row_gap
        count_card_w = 1.38
        count_card_gap = 0.16
        starts_row2 = [0.40 + i * (count_card_w + count_card_gap) for i in range(4)]
        add_kpi_card(slide, starts_row2[0], kpi_top2, count_card_w, 0.95, "Total Incidents", total_incidents, ACCENT_BLUE)
        add_kpi_card(slide, starts_row2[1], kpi_top2, count_card_w, 0.95, "Minor Enhancements", total_mes, ACCENT_ORANGE)
        add_kpi_card(slide, starts_row2[2], kpi_top2, count_card_w, 0.95, "Service Requests", total_srs, ACCENT_PURPLE)
        add_kpi_card(slide, starts_row2[3], kpi_top2, count_card_w, 0.95, "After-Hours Escalations", total_ah, ACCENT_TEAL)
        
        chart_top = kpi_top2 + 0.95 + 0.2
    else:
        # Other teams: top row = hour averages, bottom row = total counts
        total_tpis = sum(tpi_counts) if tpi_counts is not None else 0
        card_w = 1.9
        card_gap = 0.22
        row_gap = 0.1
        kpi_top = 1.3

        starts_row1 = [0.40 + i * (card_w + card_gap) for i in range(3)]
        add_kpi_card(slide, starts_row1[0], kpi_top, card_w, 0.95, "Incident Hours Avg / Week", f"{avg_incident_hours:,.1f}h", ACCENT_BLUE)
        add_kpi_card(slide, starts_row1[1], kpi_top, card_w, 0.95, "Minor Enhancements Avg / Week", f"{avg_enhancement_hours:,.1f}h", ACCENT_ORANGE)
        add_kpi_card(slide, starts_row1[2], kpi_top, card_w, 0.95, "SR Hours Avg / Week", f"{avg_sr_hours:,.1f}h", ACCENT_PURPLE)

        kpi_top2 = kpi_top + 0.95 + row_gap
        if tpi_counts is not None:
            count_card_w = 1.38
            count_card_gap = 0.16
            starts_row2 = [0.40 + i * (count_card_w + count_card_gap) for i in range(4)]
            add_kpi_card(slide, starts_row2[0], kpi_top2, count_card_w, 0.95, "Total Incidents", total_incidents, ACCENT_BLUE)
            add_kpi_card(slide, starts_row2[1], kpi_top2, count_card_w, 0.95, "Minor Enhancements", total_mes, ACCENT_ORANGE)
            add_kpi_card(slide, starts_row2[2], kpi_top2, count_card_w, 0.95, "Service Requests", total_srs, ACCENT_PURPLE)
            add_kpi_card(slide, starts_row2[3], kpi_top2, count_card_w, 0.95, "Trade Partner Impl.", total_tpis, ACCENT_YELLOW)
        else:
            starts_row2 = [0.40 + i * (card_w + card_gap) for i in range(3)]
            add_kpi_card(slide, starts_row2[0], kpi_top2, card_w, 0.95, "Total Incidents", total_incidents, ACCENT_BLUE)
            add_kpi_card(slide, starts_row2[1], kpi_top2, card_w, 0.95, "Minor Enhancements", total_mes, ACCENT_ORANGE)
            add_kpi_card(slide, starts_row2[2], kpi_top2, card_w, 0.95, "Service Requests", total_srs, ACCENT_PURPLE)

        chart_top = kpi_top2 + 0.95 + 0.2
    
    add_text(slide, "Hours by Week",
             left=0.40, top=chart_top, width=3.5, height=0.25,
             font_name=FONT_BODY, font_size=11, bold=True, color=BODY, align=PP_ALIGN.LEFT)
    add_text(slide, "Ticket Volume by Week",
             left=4.95, top=chart_top, width=3.5, height=0.25,
             font_name=FONT_BODY, font_size=11, bold=True, color=BODY, align=PP_ALIGN.LEFT)
    
    hours_chart_data = ChartData()
    hours_chart_data.categories = week_labels
    hours_chart_data.add_series("Incidents", incident_hours)
    hours_chart_data.add_series("Minor Enhancements", enhancement_hours)
    hours_chart_data.add_series("Service Requests", sr_hours)
    
    x, y, cx, cy = Inches(0.40), Inches(chart_top + 0.35), Inches(4.35), Inches(3.15)
    hours_chart = slide.shapes.add_chart(
        XL_CHART_TYPE.COLUMN_CLUSTERED, x, y, cx, cy, hours_chart_data
    ).chart
    style_clustered_columns(hours_chart, [ACCENT_BLUE, ACCENT_ORANGE, ACCENT_PURPLE])
    
    volume_chart_data = ChartData()
    volume_chart_data.categories = week_labels
    volume_chart_data.add_series("Incident Count", incident_counts)
    volume_chart_data.add_series("Minor Enhancements", me_counts)
    volume_chart_data.add_series("Service Requests", sr_counts)
    
    if ah_counts is not None:
        volume_chart_data.add_series("After-Hours", ah_counts)
        chart_colors = [ACCENT_BLUE, ACCENT_ORANGE, ACCENT_PURPLE, ACCENT_TEAL]
    elif tpi_counts is not None:
        volume_chart_data.add_series("Trade Partner Impl.", tpi_counts)
        chart_colors = [ACCENT_BLUE, ACCENT_ORANGE, ACCENT_PURPLE, ACCENT_YELLOW]
    else:
        chart_colors = [ACCENT_BLUE, ACCENT_ORANGE, ACCENT_PURPLE]
    
    x, y, cx, cy = Inches(4.95), Inches(chart_top + 0.35), Inches(4.35), Inches(3.15)
    volume_chart = slide.shapes.add_chart(
        XL_CHART_TYPE.COLUMN_CLUSTERED, x, y, cx, cy, volume_chart_data
    ).chart
    style_clustered_columns(volume_chart, chart_colors)


# ─────────────────────────────────────────────
# SLIDE 3: SERVICES & VENDOR HEALTH
# ─────────────────────────────────────────────

def _rating_color(val):
    v = str(val or "").strip().upper()
    if v == "G":
        return ACCENT_GREEN
    if v == "Y":
        return ACCENT_YELLOW
    if v == "R":
        return ACCENT_RED
    return STROKE


def build_services_slide(prs, services, rate_headers, quarter_label=None):
    if quarter_label is None:
        quarter_label = "Q1 2026"

    slide = blank_slide(prs)
    set_title_placeholder(slide, "Services")
    add_text(slide, f"{quarter_label} vendor relationship scorecard",
             left=0.55, top=0.84, width=6.0, height=0.25,
             font_name=FONT_BODY, font_size=10, bold=False,
             color=SUBTLE_TEXT, align=PP_ALIGN.LEFT)

    SLIDE_W       = prs.slide_width.inches
    SLIDE_H       = prs.slide_height.inches
    LEFT          = 0.2
    RIGHT_MARGIN  = 0.2
    COL_VENDOR    = 1.3
    COL_NOTES     = 3.6
    COL_RATE      = (SLIDE_W - LEFT - RIGHT_MARGIN - COL_VENDOR - COL_NOTES) / 6
    TOTAL_W       = COL_VENDOR + COL_NOTES + 6 * COL_RATE
    TABLE_TOP     = 1.38
    HEADER_H      = 0.35
    LEGEND_H      = 0.22
    LEGEND_GAP    = 0.08
    BOTTOM_MARGIN = 0.15
    ROW_H = (SLIDE_H - TABLE_TOP - HEADER_H - LEGEND_H - LEGEND_GAP - BOTTOM_MARGIN) / len(services)

    x_vendor = LEFT
    x_notes  = LEFT + COL_VENDOR
    x_rates  = [LEFT + COL_VENDOR + COL_NOTES + i * COL_RATE for i in range(6)]

    rate_keys    = ["skilled", "commitments", "touchpoints", "responsive", "overall", "cost"]

    # Header row
    add_rect(slide, LEFT, TABLE_TOP, TOTAL_W, HEADER_H, ACCENT_BLUE)
    add_text(slide, "Vendor",
             x_vendor + 0.06, TABLE_TOP + 0.09, COL_VENDOR - 0.12, HEADER_H - 0.12,
             font_size=8, bold=True, color=WHITE, align=PP_ALIGN.LEFT)
    add_text(slide, "Notes",
             x_notes + 0.06, TABLE_TOP + 0.09, COL_NOTES - 0.12, HEADER_H - 0.12,
             font_size=8, bold=True, color=WHITE, align=PP_ALIGN.LEFT)
    for hdr, x in zip(rate_headers, x_rates):
        add_text(slide, hdr, x, TABLE_TOP + 0.07, COL_RATE, HEADER_H - 0.1,
                 font_size=7.5, bold=True, color=WHITE, align=PP_ALIGN.CENTER)

    # Data rows
    for ri, svc in enumerate(services):
        y = TABLE_TOP + HEADER_H + ri * ROW_H
        row_bg = WHITE if ri % 2 == 0 else CARD_BG
        add_rect(slide, LEFT, y, TOTAL_W, ROW_H, row_bg, STROKE, 0.25)

        add_text(slide, svc["vendor"],
                 x_vendor + 0.06, y, COL_VENDOR - 0.12, ROW_H,
                 font_size=8, bold=False, color=BODY, align=PP_ALIGN.LEFT, wrap=False)

        notes = svc["notes"]
        add_text(slide, notes,
                 x_notes + 0.06, y, COL_NOTES - 0.12, ROW_H,
                 font_size=7, bold=False, color=SUBTLE_TEXT, align=PP_ALIGN.LEFT, wrap=True)

        for ki, key in enumerate(rate_keys):
            color = _rating_color(svc[key])
            x = x_rates[ki]
            dot_w, dot_h = 0.25, 0.18
            dot_x = x + (COL_RATE - dot_w) / 2
            dot_y = y + (ROW_H - dot_h) / 2
            add_rect(slide, dot_x, dot_y, dot_w, dot_h, color)

    # Legend - center item groups visually, not just the outer bounding box.
    legend_y = TABLE_TOP + HEADER_H + len(services) * ROW_H + LEGEND_GAP
    dot_w = 0.18
    dot_h = 0.15
    dot_gap = 0.08
    group_gap = 0.35
    legend_items = [
        (ACCENT_GREEN, "Meeting Expectations", 1.65),
        (ACCENT_YELLOW, "Needs Attention", 1.35),
        (ACCENT_RED, "Not Meeting Expectations", 2.05),
    ]
    group_widths = [dot_w + dot_gap + text_w for _, _, text_w in legend_items]
    legend_width = sum(group_widths) + group_gap * (len(legend_items) - 1)
    legend_shift_right = 0.45
    current_x = (SLIDE_W - legend_width) / 2 + legend_shift_right

    for index, (color, label, text_w) in enumerate(legend_items):
        add_rect(slide, current_x, legend_y, dot_w, dot_h, color)
        add_text(slide, label,
                 current_x + dot_w + dot_gap, legend_y - 0.02, text_w, LEGEND_H,
                 font_size=7.5, color=SUBTLE_TEXT)
        current_x += group_widths[index] + group_gap
