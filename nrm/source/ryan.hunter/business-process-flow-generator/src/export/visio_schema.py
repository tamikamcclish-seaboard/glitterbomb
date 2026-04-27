"""
Visio Schema — XML constants and shape templates for .vdx file generation.
Based on Microsoft Visio DrawingML/VDX schema with BPMN conventions.
"""

# XML namespace for Visio Drawing
VDX_XMLNS = "http://schemas.microsoft.com/visio/2003/core"

# Page dimensions in inches (Landscape)
PAGE_WIDTH = 22.0
PAGE_HEIGHT = 17.0

# Horizontal swimlane layout
LANE_LABEL_WIDTH = 1.5     # Width of actor label column on the left
LANE_HEIGHT = 2.0          # Height of each swimlane row
LANE_TOP_MARGIN = 0.5      # Gap from page top to first lane
HORIZONTAL_GAP = 1.0       # Gap between shapes left-to-right
VERTICAL_PAD = 0.3         # Vertical padding inside lane

# BPMN shape sizes (inches)
EVENT_RADIUS = 0.3         # Start/End event circle radius
TASK_WIDTH = 2.0           # Task (process step) width
TASK_HEIGHT = 0.8          # Task height
GATEWAY_SIZE = 0.8         # Decision diamond side length

# Shape fill colors (hex) — BPMN conventions
COLORS = {
    "start_fill":     "#55AA55",   # Green for start event
    "end_fill":       "#CC3333",   # Red for end event
    "task_fill":      "#DCEEFB",   # Light blue for tasks
    "gateway_fill":   "#FFF2CC",   # Light yellow for gateways
    "lane_fill":      "#F2F2F2",   # Very light gray for lane background
    "lane_label_fill": "#4472C4",  # Blue for lane label
    "lane_label_text": "#FFFFFF",  # White text on lane label
    "text_color":     "#000000",   # Black text
    "line_color":     "#333333",   # Dark gray outlines
}

# Font settings
FONT_NAME = "Calibri"
FONT_SIZE = "10pt"
