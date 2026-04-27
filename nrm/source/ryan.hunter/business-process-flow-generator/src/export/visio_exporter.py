"""
Visio Exporter -- generates Microsoft Visio .vsdx (Open XML) from a DiagramModel.

VSDX is a ZIP archive containing XML parts per the Office Open XML Visio spec.
Produces BPMN-style shapes with proper dynamic connector glue so that
moving a shape in Visio keeps all connected arrows attached.

Uses the bundled vsdx library template as the package base to ensure
Visio compatibility (docProps, masters, windows, etc.).
"""
import io
import logging
import math
import os
import zipfile
from lxml import etree

from .visio_schema import (
    PAGE_WIDTH, PAGE_HEIGHT,
    LANE_LABEL_WIDTH, LANE_HEIGHT, LANE_TOP_MARGIN,
    EVENT_RADIUS, TASK_WIDTH, TASK_HEIGHT, GATEWAY_SIZE,
    COLORS, FONT_NAME,
)
from ..diagram.diagram_model import DiagramModel, Step, Decision, Edge, Actor
from ..utils.exceptions import VisioExportError

logger = logging.getLogger(__name__)

# VSDX XML namespaces
_NS_MAIN = "http://schemas.microsoft.com/office/visio/2012/main"
_NS_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"

_XML_DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'

# Path to vsdx library's bundled template (known-good VSDX package)
_TEMPLATE_PATH = os.path.join(
    os.path.dirname(__import__('vsdx').__file__), "media", "media.vsdx"
)


def _el(tag, attrib=None, text=None, nsmap=None):
    """Create an Element in the Visio 2012 namespace."""
    el = etree.Element(f"{{{_NS_MAIN}}}{tag}", attrib=attrib, nsmap=nsmap)
    if text is not None:
        el.text = str(text)
    return el


def _add_cell(parent, name, value, formula=None):
    """Append a <Cell> to parent."""
    attrib = {"N": name, "V": str(value)}
    if formula:
        attrib["F"] = formula
    etree.SubElement(parent, f"{{{_NS_MAIN}}}Cell", attrib=attrib)


def _lxml_to_str(root):
    """Serialize an lxml tree with a standards-compliant XML declaration."""
    body = etree.tostring(root, encoding="unicode", pretty_print=True)
    return f"{_XML_DECL}\n{body}"


class VisioExporter:
    """Converts a DiagramModel into a Visio .vsdx file (bytes)."""

    def to_vdx(self, model: DiagramModel) -> bytes:
        try:
            logger.info(f"Generating Visio .vsdx for diagram: {model.title}")
            buf = io.BytesIO()

            # Clone the vsdx library template (known-good package structure)
            # and replace only the parts we customise.
            with zipfile.ZipFile(_TEMPLATE_PATH, "r") as src, \
                 zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as dst:
                replaced = {
                    "visio/pages/pages.xml",
                    "visio/pages/page1.xml",
                }
                # Copy all template parts except the ones we replace
                for item in src.infolist():
                    if item.filename not in replaced:
                        dst.writestr(item, src.read(item.filename))
                # Write our custom parts – page1 first (may adjust page dims)
                self._final_page_dims = None
                page1_xml = self._page1_xml(model)
                dst.writestr("visio/pages/pages.xml", self._pages_xml(model))
                dst.writestr("visio/pages/page1.xml", page1_xml)

            vsdx_bytes = buf.getvalue()
            logger.info(f"Generated {len(vsdx_bytes):,} bytes of Visio VSDX")
            return vsdx_bytes
        except VisioExportError:
            raise
        except Exception as e:
            raise VisioExportError(
                output_path="(in-memory)", xml_error=str(e),
                message=f"Failed to generate Visio VSDX: {e}",
            )

    # -- Pages XML (uses template format: single quotes, xml:space) -----------

    def _pages_xml(self, model):
        if self._final_page_dims:
            page_w, page_h = self._final_page_dims
        else:
            page_w, page_h = self._page_dims(model)
        return (
            f"{_XML_DECL}\n\n"
            f"<Pages xmlns='{_NS_MAIN}' xmlns:r='{_NS_REL}' xml:space='preserve'>"
            f"<Page ID='0' NameU='Page-1' Name='Page-1'>"
            f"<PageSheet>"
            f"<Cell N='PageWidth' V='{page_w}'/>"
            f"<Cell N='PageHeight' V='{page_h}'/>"
            f"<Cell N='PageScale' V='1'/>"
            f"<Cell N='DrawingScale' V='1'/>"
            f"<Cell N='DrawingResizeType' V='0'/>"
            f"<Cell N='RouteStyle' V='6'/>"
            f"<Cell N='LineRouteExt' V='2'/>"
            f"</PageSheet>"
            f"<Rel r:id='rId1'/>"
            f"</Page></Pages>"
        )

    # -- Shared helpers -------------------------------------------------------

    @staticmethod
    def _page_dims(model):
        max_x = 10.0
        for s in model.steps:
            max_x = max(max_x, s.x + s.width + 1.0)
        for d in model.decisions:
            max_x = max(max_x, d.x + d.width + 1.0)
        # Fit page tightly to content so the diagram starts at the top-left.
        page_w = max_x + 2.0
        page_h = LANE_TOP_MARGIN + len(model.actors) * LANE_HEIGHT + 1.0
        return page_w, page_h

    # -- Page1 XML (all shapes and connects) ----------------------------------

    def _page1_xml(self, model):
        nsmap = {None: _NS_MAIN, "r": _NS_REL}
        root = etree.Element(f"{{{_NS_MAIN}}}PageContents", nsmap=nsmap)
        root.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")

        page_w, page_h = self._page_dims(model)

        shape_id_map: dict[str, int] = {}
        shape_bounds: dict[str, tuple[float, float, float, float]] = {}
        next_id = [1]

        def alloc_id():
            sid = next_id[0]
            next_id[0] += 1
            return sid

        shapes_to_add = []
        connects_list = []

        # 1. Swimlane backgrounds and labels
        for actor in model.actors:
            row = actor.swimlane_index
            lane_top = LANE_TOP_MARGIN + row * LANE_HEIGHT
            shapes_to_add.append(self._lane_background(
                alloc_id(), lane_top, page_w, page_h, row % 2 == 0,
            ))
            shapes_to_add.append(self._lane_label(
                alloc_id(), actor, lane_top, page_h,
            ))

        # 2. Process steps
        for step in model.steps:
            sid = alloc_id()
            shape_id_map[step.step_id] = sid
            cx = step.x + step.width / 2
            cy = page_h - (step.y + step.height / 2)
            shape_bounds[step.step_id] = (cx, cy, step.width, step.height)
            if step.shape_type in ("start", "end"):
                shapes_to_add.append(self._event_shape(sid, step, page_h))
            else:
                shapes_to_add.append(self._task_shape(sid, step, page_h))

        # 3. Decisions
        for decision in model.decisions:
            sid = alloc_id()
            shape_id_map[decision.step_id] = sid
            cx = decision.x + decision.width / 2
            cy = page_h - (decision.y + decision.height / 2)
            shape_bounds[decision.step_id] = (cx, cy, decision.width, decision.height)
            shapes_to_add.append(self._gateway_shape(sid, decision, page_h))

        # 4. Connectors
        def _cp_coords(cx, cy, w, h, cp):
            """Return (x, y) page coordinates for a connection point."""
            hw, hh = w / 2, h / 2
            if cp == 0:
                return cx + hw, cy      # right
            elif cp == 1:
                return cx - hw, cy      # left
            elif cp == 2:
                return cx, cy + hh      # top
            else:
                return cx, cy - hh      # bottom

        # Compute the lowest shape Y (bottom edge) for below-shapes routing
        _min_shape_bottom = min(
            (cy - h / 2) for (cx, cy, w, h) in shape_bounds.values()
        ) if shape_bounds else 0
        _below_channel_gap = 0.5  # first channel offset below lowest shape

        # Pre-compute decision partner targets for smart CP assignment.
        decision_targets: dict[str, dict[str, tuple]] = {}
        for _e in model.edges:
            if _e.label in ('Yes', 'No') and _e.to_id in shape_bounds:
                decision_targets.setdefault(_e.from_id, {})[_e.label] = shape_bounds[_e.to_id]

        # Sort edges: forward sequential first, forward branches, back last.
        def _edge_sort_key(e):
            fb = shape_bounds.get(e.from_id)
            tb = shape_bounds.get(e.to_id)
            if fb and tb:
                is_back = 1 if fb[0] > tb[0] + 0.1 else 0
                is_branch = 1 if e.label else 0
                return (is_back, is_branch)
            return (0, 0)
        sorted_edges = sorted(model.edges, key=_edge_sort_key)

        # Track placed connector segments for crossing avoidance
        placed_segments: list[tuple[tuple[float, float], tuple[float, float]]] = []

        def _route_crosses_shape(fx, fy, tx, ty, wps, from_id, to_id):
            """Check if any segment of a route crosses through any shape.

            First and last segments only exclude their own endpoint shape.
            Middle segments are checked against ALL shapes (including
            endpoints) so a connector can never pass through a shape body.
            """
            pts = [(fx, fy)] + (wps or []) + [(tx, ty)]
            n = len(pts) - 1
            for i in range(n):
                excludes = set()
                if i == 0:
                    excludes.add(from_id)
                if i == n - 1:
                    excludes.add(to_id)
                for sid, bounds in shape_bounds.items():
                    if sid in excludes:
                        continue
                    if self._line_crosses_bounds(pts[i], pts[i + 1], *bounds):
                        return True
            return False

        for edge in sorted_edges:
            from_sid = shape_id_map.get(edge.from_id)
            to_sid = shape_id_map.get(edge.to_id)
            fb = shape_bounds.get(edge.from_id)
            tb = shape_bounds.get(edge.to_id)
            if not (from_sid and to_sid and fb and tb):
                continue

            src_cx, src_cy, src_w, src_h = fb
            tgt_cx, tgt_cy, tgt_w, tgt_h = tb

            is_back = src_cx > tgt_cx + 0.1
            same_lane = abs(src_cy - tgt_cy) < 0.3
            tgt_below = tgt_cy < src_cy - 0.3
            tgt_above = tgt_cy > src_cy + 0.3

            waypoints = None
            dynamic = False

            # ── CP SELECTION ─────────────────────────────────────
            # CPs are assigned directly (no fallback) so the route
            # geometry always matches the chosen connection points.
            # Sharing a CP is acceptable; going through a shape is not.

            if is_back:
                # Loopback: always route below all shapes.
                from_cp = 3   # bottom
                to_cp = 3     # bottom
            elif edge.label in ('Yes', 'No'):
                # Decision branch — separate Yes/No departure CPs.
                yes_bounds = decision_targets.get(edge.from_id, {}).get('Yes')
                no_bounds = decision_targets.get(edge.from_id, {}).get('No')

                def _tgt_dir(bounds):
                    if not bounds:
                        return 'same'
                    if abs(bounds[1] - src_cy) < 0.3:
                        return 'same'
                    return 'below' if bounds[1] < src_cy else 'above'

                yes_dir = _tgt_dir(yes_bounds)
                no_dir = _tgt_dir(no_bounds)

                if edge.label == 'Yes':
                    my_dir, other_dir = yes_dir, no_dir
                else:
                    my_dir, other_dir = no_dir, yes_dir

                if my_dir != other_dir:
                    # Targets in different directions — depart toward own target.
                    if my_dir == 'below':
                        from_cp = 3   # bottom
                    elif my_dir == 'above':
                        from_cp = 2   # top
                    else:
                        from_cp = 0   # right (same lane, other goes vert)
                elif my_dir == 'same':
                    # Both targets same lane — Yes right, No bottom detour.
                    from_cp = 0 if edge.label == 'Yes' else 3
                else:
                    # Both targets in same vertical direction.
                    # Yes gets the natural vertical CP; No goes right.
                    if edge.label == 'Yes':
                        from_cp = 3 if my_dir == 'below' else 2
                    else:
                        from_cp = 0
                to_cp = 1  # arrive from left (forward flow)
            else:
                # Sequential forward edge.
                from_cp = 0   # right
                to_cp = 1     # left

            from_x, from_y = _cp_coords(src_cx, src_cy, src_w, src_h, from_cp)
            to_x, to_y = _cp_coords(tgt_cx, tgt_cy, tgt_w, tgt_h, to_cp)

            # ── ROUTE COMPUTATION ────────────────────────────────
            # ALL connectors must use right-angle (orthogonal) segments.
            # Never allow a diagonal line between two points.

            if is_back:
                # Below-all-shapes channel.
                channel_y = _min_shape_bottom - _below_channel_gap
                _below_channel_gap += 0.4
                waypoints = [(from_x, channel_y), (to_x, channel_y)]

            elif from_cp in (2, 3) and to_cp in (2, 3):
                # Both vertical CPs (e.g. below-channel fallback).
                # Already handled by channel routing above, but just in case:
                mid_y = min(from_y, to_y) - 0.5
                waypoints = [(from_x, mid_y), (to_x, mid_y)]

            elif from_cp in (2, 3) and to_cp == 1:
                # Vertical departure, horizontal arrival → L-shaped.
                waypoints = [(from_x, to_y)]

            elif from_cp == 0 and to_cp in (2, 3):
                # Horizontal departure, vertical arrival → L-shaped.
                waypoints = [(to_x, from_y)]

            elif from_cp == 0 and to_cp == 1:
                # Both horizontal CPs (right → left).
                if abs(from_y - to_y) > 0.01:
                    # Cross-lane: S-shaped elbow.
                    mid_x = (from_x + to_x) / 2
                    waypoints = [(mid_x, from_y), (mid_x, to_y)]
                # else: same Y — truly horizontal, no waypoints needed.

            elif from_cp == 0 and to_cp == 0:
                # Both right CPs (unusual — e.g. two shapes side by side)
                jog_x = max(from_x, to_x) + 0.5
                mid_y = (from_y + to_y) / 2
                waypoints = [(jog_x, from_y), (jog_x, to_y)]

            elif from_cp == 1 and to_cp == 1:
                # Both left CPs
                jog_x = min(from_x, to_x) - 0.5
                waypoints = [(jog_x, from_y), (jog_x, to_y)]

            else:
                # Any other CP combination — ensure orthogonal routing.
                if abs(from_y - to_y) > 0.01 and abs(from_x - to_x) > 0.01:
                    # Not aligned — route with an S-elbow.
                    if from_cp in (0, 1):
                        # Horizontal departure
                        mid_x = (from_x + to_x) / 2
                        waypoints = [(mid_x, from_y), (mid_x, to_y)]
                    else:
                        # Vertical departure
                        mid_y = (from_y + to_y) / 2
                        waypoints = [(from_x, mid_y), (to_x, mid_y)]

            # ── VALIDATION ───────────────────────────────────────
            # Ensure no segment goes through any shape (including the
            # source and target shapes for internal waypoint segments).
            if _route_crosses_shape(from_x, from_y, to_x, to_y,
                                    waypoints, edge.from_id, edge.to_id):
                # Fallback: route below everything via global channel.
                from_cp = 3
                to_cp = 3
                from_x, from_y = _cp_coords(src_cx, src_cy, src_w, src_h, 3)
                to_x, to_y = _cp_coords(tgt_cx, tgt_cy, tgt_w, tgt_h, 3)
                channel_y = _min_shape_bottom - _below_channel_gap
                _below_channel_gap += 0.4
                waypoints = [(from_x, channel_y), (to_x, channel_y)]
                # If even this fails, let Visio route dynamically.
                if _route_crosses_shape(from_x, from_y, to_x, to_y,
                                        waypoints, edge.from_id, edge.to_id):
                    waypoints = None
                    dynamic = True

            # ── CONNECTOR-TO-CONNECTOR CROSSING AVOIDANCE ────────
            # Check if this connector's segments cross any previously
            # placed connector.  Shift the channel to avoid overlap.
            _CROSS_OFFSET = 0.35
            all_pts = [(from_x, from_y)] + (waypoints or []) + [(to_x, to_y)]
            new_segs = [
                (all_pts[i], all_pts[i + 1])
                for i in range(len(all_pts) - 1)
            ]
            for _attempt in range(6):
                found_cross = False
                for ns in new_segs:
                    for ps in placed_segments:
                        if self._segments_intersect(ns[0], ns[1], ps[0], ps[1]):
                            found_cross = True
                            break
                    if found_cross:
                        break
                if not found_cross:
                    break
                # Shift internal waypoints down to open a gap.
                if waypoints:
                    waypoints = [(x, y - _CROSS_OFFSET) for x, y in waypoints]
                else:
                    low_y = min(from_y, to_y) - _CROSS_OFFSET
                    waypoints = [(from_x, low_y), (to_x, low_y)]
                # Re-validate against shapes after shift
                if _route_crosses_shape(from_x, from_y, to_x, to_y,
                                        waypoints, edge.from_id, edge.to_id):
                    # Shift went into a shape — push further below everything
                    channel_y = _min_shape_bottom - _below_channel_gap
                    _below_channel_gap += 0.4
                    from_cp = 3
                    to_cp = 3
                    from_x, from_y = _cp_coords(src_cx, src_cy, src_w, src_h, 3)
                    to_x, to_y = _cp_coords(tgt_cx, tgt_cy, tgt_w, tgt_h, 3)
                    waypoints = [(from_x, channel_y), (to_x, channel_y)]
                all_pts = [(from_x, from_y)] + waypoints + [(to_x, to_y)]
                new_segs = [
                    (all_pts[i], all_pts[i + 1])
                    for i in range(len(all_pts) - 1)
                ]

            # Store this connector's final segments
            placed_segments.extend(new_segs)

            conn_sid = alloc_id()
            shapes_to_add.append(self._connector_shape(
                conn_sid, edge.label, (from_x, from_y), (to_x, to_y),
                from_sid, to_sid, from_cp, to_cp, waypoints, dynamic,
            ))
            connects_list.append((conn_sid, "BeginX", from_sid, from_cp))
            connects_list.append((conn_sid, "EndX", to_sid, to_cp))

        # ── PAGE BOUNDARY CHECK ──────────────────────────────
        # Ensure no connector waypoint exits the page.  Find the
        # minimum Y across all placed segments; if it sits below a
        # safety margin, grow the page and shift every shape upward.
        _PAGE_BOTTOM_MARGIN = 0.5
        min_y = min(
            (pt[1] for seg in placed_segments for pt in seg),
            default=_PAGE_BOTTOM_MARGIN
        )
        if min_y < _PAGE_BOTTOM_MARGIN:
            delta = _PAGE_BOTTOM_MARGIN - min_y
            page_h += delta
            ns = _NS_MAIN
            for shape in shapes_to_add:
                for cell in shape.findall(f"{{{ns}}}Cell"):
                    name = cell.get("N")
                    if name in ("PinY", "BeginY", "EndY"):
                        try:
                            cell.set("V", str(float(cell.get("V")) + delta))
                        except (TypeError, ValueError):
                            pass

        # Store final page dimensions for _pages_xml consistency
        self._final_page_dims = (page_w, page_h)

        # Build XML -- shapes MUST be wrapped in <Shapes> element
        shapes_el = etree.SubElement(root, f"{{{_NS_MAIN}}}Shapes")
        for shape in shapes_to_add:
            shapes_el.append(shape)

        if connects_list:
            connects_el = etree.SubElement(root, f"{{{_NS_MAIN}}}Connects")
            for (from_sheet, from_cell, to_sheet, cp_idx) in connects_list:
                etree.SubElement(connects_el, f"{{{_NS_MAIN}}}Connect", attrib={
                    "FromSheet": str(from_sheet),
                    "FromCell": from_cell,
                    "FromPart": "9" if from_cell == "BeginX" else "12",
                    "ToSheet": str(to_sheet),
                    "ToCell": "PinX",
                    "ToPart": str(100 + cp_idx),
                })

        return _lxml_to_str(root)

    # -- Swimlane shapes ------------------------------------------------------------------------------------------------------

    def _lane_background(self, sid, lane_top, page_w, page_h, even):
        shape = _el("Shape", {"ID": str(sid), "Type": "Shape", "NameU": f"LaneBg.{sid}"})
        w = page_w - LANE_LABEL_WIDTH - 0.5
        h = LANE_HEIGHT
        cx = LANE_LABEL_WIDTH + 0.25 + w / 2
        cy = page_h - (lane_top + h / 2)
        self._shape_xform(shape, cx, cy, w, h)
        color = COLORS["lane_fill"] if even else "#FAFAFA"
        _add_cell(shape, "FillForegnd", color)
        _add_cell(shape, "FillPattern", "1")
        _add_cell(shape, "LineWeight", "0.005")
        _add_cell(shape, "LineColor", "#BBBBBB")
        _add_cell(shape, "LinePattern", "2")
        self._rect_geom(shape, w, h)
        return shape

    def _lane_label(self, sid, actor, lane_top, page_h):
        shape = _el("Shape", {"ID": str(sid), "Type": "Shape", "NameU": f"Lane.{sid}"})
        w = LANE_LABEL_WIDTH
        h = LANE_HEIGHT
        cx = w / 2
        cy = page_h - (lane_top + h / 2)
        self._shape_xform(shape, cx, cy, w, h)
        _add_cell(shape, "FillForegnd", COLORS["lane_label_fill"])
        _add_cell(shape, "FillPattern", "1")
        _add_cell(shape, "LineWeight", "0.02")
        _add_cell(shape, "LineColor", "#2F5496")
        _add_cell(shape, "LinePattern", "1")
        _add_cell(shape, "VerticalAlign", "1")
        self._para_section(shape, "1")
        self._char_section(shape, "0.1667", COLORS["lane_label_text"])
        self._rect_geom(shape, w, h)
        self._text_element(shape, actor.name)
        return shape

    # -- BPMN shapes ----------------------------------------------------------

    def _event_shape(self, sid, step, page_h):
        shape = _el("Shape", {"ID": str(sid), "Type": "Shape", "NameU": f"Event.{sid}"})
        d = step.width
        r = d / 2
        cx = step.x + r
        cy = page_h - (step.y + r)
        self._shape_xform(shape, cx, cy, d, d)
        color = COLORS["start_fill"] if step.shape_type == "start" else COLORS["end_fill"]
        _add_cell(shape, "FillForegnd", color)
        _add_cell(shape, "FillPattern", "1")
        lw = "0.04" if step.shape_type == "end" else "0.02"
        _add_cell(shape, "LineWeight", lw)
        _add_cell(shape, "LineColor", COLORS["line_color"])
        _add_cell(shape, "LinePattern", "1")
        _add_cell(shape, "VerticalAlign", "1")
        self._para_section(shape, "1")
        self._char_section(shape, "0.0972", "#FFFFFF")
        self._circle_geom(shape, d)
        self._connection_points(shape, d, d)
        self._text_element(shape, step.description)
        return shape

    def _task_shape(self, sid, step, page_h):
        shape = _el("Shape", {"ID": str(sid), "Type": "Shape", "NameU": f"Task.{sid}"})
        cx = step.x + step.width / 2
        cy = page_h - (step.y + step.height / 2)
        self._shape_xform(shape, cx, cy, step.width, step.height)
        _add_cell(shape, "FillForegnd", COLORS["task_fill"])
        _add_cell(shape, "FillPattern", "1")
        _add_cell(shape, "LineWeight", "0.02")
        _add_cell(shape, "LineColor", COLORS["line_color"])
        _add_cell(shape, "LinePattern", "1")
        _add_cell(shape, "Rounding", "0.1")
        _add_cell(shape, "VerticalAlign", "1")
        self._para_section(shape, "1")
        self._char_section(shape, "0.1111", "#000000")
        self._rect_geom(shape, step.width, step.height)
        self._connection_points(shape, step.width, step.height)
        self._text_element(shape, step.description[:120])
        return shape

    def _gateway_shape(self, sid, decision, page_h):
        shape = _el("Shape", {"ID": str(sid), "Type": "Shape", "NameU": f"Gateway.{sid}"})
        cx = decision.x + decision.width / 2
        cy = page_h - (decision.y + decision.height / 2)
        self._shape_xform(shape, cx, cy, decision.width, decision.height)
        _add_cell(shape, "FillForegnd", COLORS["gateway_fill"])
        _add_cell(shape, "FillPattern", "1")
        _add_cell(shape, "LineWeight", "0.02")
        _add_cell(shape, "LineColor", COLORS["line_color"])
        _add_cell(shape, "LinePattern", "1")
        _add_cell(shape, "VerticalAlign", "1")
        self._para_section(shape, "1")
        self._char_section(shape, "0.0833", "#000000")
        self._diamond_geom(shape, decision.width, decision.height)
        self._connection_points(shape, decision.width, decision.height)
        self._text_element(shape, decision.condition[:80])
        return shape

    # -- Connector ------------------------------------------------------------

    # -- Endpoint formula helpers -----------------------------------------------

    # For each connection-point index (0=right, 1=left, 2=top, 3=bottom),
    # build Visio formulas that evaluate to the page-coordinate position of
    # that connection point on the target shape.
    #   Page X = PinX - LocPinX + Connections.Xi  (LocPinX == Width*0.5)
    #   Page Y = PinY - LocPinY + Connections.Yi  (LocPinY == Height*0.5)
    # Simplified:
    #   right  → PinX + Width*0.5,  PinY
    #   left   → PinX - Width*0.5,  PinY
    #   top    → PinX,              PinY + Height*0.5
    #   bottom → PinX,              PinY - Height*0.5
    _CP_FORMULAS = {
        0: ("Sheet.{s}!PinX+Sheet.{s}!Width*0.5",  "Sheet.{s}!PinY"),
        1: ("Sheet.{s}!PinX-Sheet.{s}!Width*0.5",  "Sheet.{s}!PinY"),
        2: ("Sheet.{s}!PinX",                       "Sheet.{s}!PinY+Sheet.{s}!Height*0.5"),
        3: ("Sheet.{s}!PinX",                       "Sheet.{s}!PinY-Sheet.{s}!Height*0.5"),
    }

    def _connector_shape(self, sid, label, from_pos, to_pos, from_sid, to_sid,
                          from_cp=0, to_cp=1, waypoints=None, dynamic=False):
        shape = _el("Shape", {"ID": str(sid), "Type": "Shape", "NameU": f"Flow.{sid}"})
        bx, by = from_pos
        ex, ey = to_pos

        # 1-D endpoints with formulas that reference the connected shape's
        # connection-point position.  This keeps the connector glued to the
        # shape when it is moved.
        bx_f, by_f = (t.format(s=from_sid) for t in self._CP_FORMULAS[from_cp])
        ex_f, ey_f = (t.format(s=to_sid) for t in self._CP_FORMULAS[to_cp])
        _add_cell(shape, "BeginX", bx, bx_f)
        _add_cell(shape, "BeginY", by, by_f)
        _add_cell(shape, "EndX", ex, ex_f)
        _add_cell(shape, "EndY", ey, ey_f)

        if waypoints:
            # --- Routed multi-segment connector ---
            # Place origin at begin point, no rotation.
            # Geometry uses local coords = page coords minus begin point.
            all_pts = [(bx, by)] + waypoints + [(ex, ey)]
            all_x = [p[0] for p in all_pts]
            all_y = [p[1] for p in all_pts]
            bbox_w = max(abs(max(all_x) - min(all_x)), 0.001)
            bbox_h = max(abs(max(all_y) - min(all_y)), 0.001)

            _add_cell(shape, "PinX", bx, "BeginX")
            _add_cell(shape, "PinY", by, "BeginY")
            _add_cell(shape, "Width", bbox_w)
            _add_cell(shape, "Height", bbox_h)
            _add_cell(shape, "LocPinX", 0)
            _add_cell(shape, "LocPinY", 0)
            _add_cell(shape, "Angle", 0)

            _add_cell(shape, "BegTrigger", "2",
                      f"_XFTRIGGER(Sheet.{from_sid}!EventXFMod)")
            _add_cell(shape, "EndTrigger", "2",
                      f"_XFTRIGGER(Sheet.{to_sid}!EventXFMod)")

            _add_cell(shape, "ObjType", "2")
            _add_cell(shape, "ConFixedCode", "0" if dynamic else "6")
            _add_cell(shape, "ConLineRouteExt", "2") # right-angle
            _add_cell(shape, "ShapeRouteStyle", "16")

            _add_cell(shape, "LineWeight", "0.02")
            _add_cell(shape, "LineColor", COLORS["line_color"])
            _add_cell(shape, "LinePattern", "1")
            _add_cell(shape, "EndArrow", "4")
            _add_cell(shape, "EndArrowSize", "2")

            geom = etree.SubElement(shape, f"{{{_NS_MAIN}}}Section",
                                    attrib={"N": "Geometry", "IX": "0"})
            _add_cell(geom, "NoFill", "1")
            _add_cell(geom, "NoLine", "0")

            row0 = etree.SubElement(geom, f"{{{_NS_MAIN}}}Row",
                                    attrib={"T": "MoveTo", "IX": "1"})
            _add_cell(row0, "X", 0)
            _add_cell(row0, "Y", 0)

            ix = 2
            for wp_x, wp_y in waypoints:
                row = etree.SubElement(geom, f"{{{_NS_MAIN}}}Row",
                                       attrib={"T": "LineTo", "IX": str(ix)})
                _add_cell(row, "X", wp_x - bx)
                _add_cell(row, "Y", wp_y - by)
                ix += 1

            row_end = etree.SubElement(geom, f"{{{_NS_MAIN}}}Row",
                                       attrib={"T": "LineTo", "IX": str(ix)})
            _add_cell(row_end, "X", ex - bx, "EndX-BeginX")
            _add_cell(row_end, "Y", ey - by, "EndY-BeginY")

        else:
            # --- Straight-line connector (original logic) ---
            length = math.sqrt((ex - bx) ** 2 + (ey - by) ** 2)
            if length < 0.001:
                length = 0.001
            mid_x = (bx + ex) / 2
            mid_y = (by + ey) / 2
            angle = math.atan2(ey - by, ex - bx)

            _add_cell(shape, "PinX", mid_x,
                      "(BeginX+EndX)/2")
            _add_cell(shape, "PinY", mid_y,
                      "(BeginY+EndY)/2")
            _add_cell(shape, "Width", length,
                      "SQRT((EndX-BeginX)^2+(EndY-BeginY)^2)")
            _add_cell(shape, "Height", 0)
            _add_cell(shape, "LocPinX", length / 2,
                      "Width*0.5")
            _add_cell(shape, "LocPinY", 0)
            _add_cell(shape, "Angle", angle,
                      "ATAN2(EndY-BeginY,EndX-BeginX)")

            _add_cell(shape, "BegTrigger", "2",
                      f"_XFTRIGGER(Sheet.{from_sid}!EventXFMod)")
            _add_cell(shape, "EndTrigger", "2",
                      f"_XFTRIGGER(Sheet.{to_sid}!EventXFMod)")

            _add_cell(shape, "ObjType", "2")
            _add_cell(shape, "ConFixedCode", "0" if dynamic else "6")
            _add_cell(shape, "ConLineRouteExt", "2") # right-angle
            _add_cell(shape, "ShapeRouteStyle", "16")

            _add_cell(shape, "LineWeight", "0.02")
            _add_cell(shape, "LineColor", COLORS["line_color"])
            _add_cell(shape, "LinePattern", "1")
            _add_cell(shape, "EndArrow", "4")
            _add_cell(shape, "EndArrowSize", "2")

            geom = etree.SubElement(shape, f"{{{_NS_MAIN}}}Section",
                                    attrib={"N": "Geometry", "IX": "0"})
            _add_cell(geom, "NoFill", "1")
            _add_cell(geom, "NoLine", "0")
            row1 = etree.SubElement(geom, f"{{{_NS_MAIN}}}Row",
                                    attrib={"T": "MoveTo", "IX": "1"})
            _add_cell(row1, "X", "0", "Width*0")
            _add_cell(row1, "Y", "0")
            row2 = etree.SubElement(geom, f"{{{_NS_MAIN}}}Row",
                                    attrib={"T": "LineTo", "IX": "2"})
            _add_cell(row2, "X", length, "Width*1")
            _add_cell(row2, "Y", "0")

        if label:
            # White background behind label so it's readable over the line
            _add_cell(shape, "TxtBkgnd", "1")
            # Fixed-size text block so it doesn't collapse to zero height
            _add_cell(shape, "TxtWidth", "0.75")
            _add_cell(shape, "TxtHeight", "0.25")
            _add_cell(shape, "TxtLocPinX", "0.375", "TxtWidth*0.5")
            _add_cell(shape, "TxtLocPinY", "0.125", "TxtHeight*0.5")

            # Position text at the midpoint of the connector path
            if waypoints:
                _add_cell(shape, "TxtAngle", "0")
                # Walk segments to find the point at half the total path length
                all_local = ([(0, 0)]
                             + [(wx - bx, wy - by) for wx, wy in waypoints]
                             + [(ex - bx, ey - by)])
                total_len = sum(
                    math.sqrt((all_local[i+1][0] - all_local[i][0]) ** 2
                              + (all_local[i+1][1] - all_local[i][1]) ** 2)
                    for i in range(len(all_local) - 1))
                half = total_len / 2
                accum = 0.0
                mid_lx = mid_ly = 0.0
                for i in range(len(all_local) - 1):
                    seg = math.sqrt(
                        (all_local[i+1][0] - all_local[i][0]) ** 2
                        + (all_local[i+1][1] - all_local[i][1]) ** 2)
                    if accum + seg >= half and seg > 0:
                        t = (half - accum) / seg
                        mid_lx = all_local[i][0] + t * (all_local[i+1][0] - all_local[i][0])
                        mid_ly = all_local[i][1] + t * (all_local[i+1][1] - all_local[i][1])
                        break
                    accum += seg
                _add_cell(shape, "TxtPinX", mid_lx)
                _add_cell(shape, "TxtPinY", mid_ly)
            else:
                # Counteract shape rotation so text stays horizontal
                _add_cell(shape, "TxtAngle", -angle)
                # Midpoint along the connector line (local coords)
                _add_cell(shape, "TxtPinX", length / 2, "Width*0.5")
                _add_cell(shape, "TxtPinY", "0")

            self._para_section(shape, "1")
            self._char_section(shape, "0.1389", COLORS["line_color"], bold=True)
            self._text_element(shape, label)

        return shape

    @staticmethod
    def _line_crosses_bounds(from_pos, to_pos, cx, cy, w, h, margin=0.15):
        """Return True if line segment from_pos->to_pos crosses through a shape AABB.

        Uses Liang-Barsky clipping: compute t-intervals where the line is
        inside the rectangle on each axis, then check overlap.
        """
        bx, by = from_pos
        ex, ey = to_pos
        hw = w / 2 + margin
        hh = h / 2 + margin
        # Rectangle bounds
        x_min, x_max = cx - hw, cx + hw
        y_min, y_max = cy - hh, cy + hh
        dx = ex - bx
        dy = ey - by
        t0, t1 = 0.01, 0.99  # exclude endpoints (source/target shapes)
        for p, q in [(-dx, bx - x_min), (dx, x_max - bx),
                      (-dy, by - y_min), (dy, y_max - by)]:
            if abs(p) < 1e-9:
                if q < 0:
                    return False  # parallel and outside
            else:
                r = q / p
                if p < 0:
                    t0 = max(t0, r)
                else:
                    t1 = min(t1, r)
                if t0 > t1:
                    return False
        return True

    @staticmethod
    def _segments_intersect(p1, p2, p3, p4):
        """Return True if line segment p1-p2 intersects segment p3-p4 (interior only)."""
        x1, y1 = p1
        x2, y2 = p2
        x3, y3 = p3
        x4, y4 = p4
        denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
        if abs(denom) < 1e-10:
            return False  # parallel / collinear
        t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom
        u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom
        eps = 0.02
        return eps < t < (1 - eps) and eps < u < (1 - eps)

    # -- Helpers --------------------------------------------------------------

    @staticmethod
    def _shape_xform(shape, cx, cy, w, h):
        _add_cell(shape, "PinX", cx)
        _add_cell(shape, "PinY", cy)
        _add_cell(shape, "Width", w)
        _add_cell(shape, "Height", h)
        _add_cell(shape, "LocPinX", w / 2)
        _add_cell(shape, "LocPinY", h / 2)

    @staticmethod
    def _para_section(shape, align="1"):
        """Add Paragraph section. align: 0=left, 1=center, 2=right."""
        sec = etree.SubElement(shape, f"{{{_NS_MAIN}}}Section", attrib={"N": "Paragraph"})
        row = etree.SubElement(sec, f"{{{_NS_MAIN}}}Row", attrib={"IX": "0"})
        _add_cell(row, "HorzAlign", align)

    @staticmethod
    def _char_section(shape, size, color, bold=False):
        sec = etree.SubElement(shape, f"{{{_NS_MAIN}}}Section", attrib={"N": "Character"})
        row = etree.SubElement(sec, f"{{{_NS_MAIN}}}Row", attrib={"IX": "0"})
        _add_cell(row, "Font", "0")
        _add_cell(row, "Size", size)
        _add_cell(row, "Style", "1" if bold else "0")
        _add_cell(row, "Color", color)

    @staticmethod
    def _text_element(shape, text):
        """Add a <Text> element with paragraph and character format refs."""
        text_el = etree.SubElement(shape, f"{{{_NS_MAIN}}}Text")
        # Reference Paragraph row 0 and Character row 0 so formatting applies
        etree.SubElement(text_el, f"{{{_NS_MAIN}}}pp", attrib={"IX": "0"})
        etree.SubElement(text_el, f"{{{_NS_MAIN}}}cp", attrib={"IX": "0"})
        text_el[-1].tail = text

    @staticmethod
    def _connection_points(shape, w, h):
        sec = etree.SubElement(shape, f"{{{_NS_MAIN}}}Section", attrib={"N": "Connection"})
        pts = [
            (w, h / 2),    # 0: right
            (0, h / 2),    # 1: left
            (w / 2, h),    # 2: top
            (w / 2, 0),    # 3: bottom
        ]
        for ix, (x, y) in enumerate(pts):
            row = etree.SubElement(sec, f"{{{_NS_MAIN}}}Row", attrib={"IX": str(ix)})
            _add_cell(row, "X", x)
            _add_cell(row, "Y", y)
            _add_cell(row, "DirX", "0")
            _add_cell(row, "DirY", "0")
            _add_cell(row, "Type", "0")

    @staticmethod
    def _rect_geom(shape, w, h):
        geom = etree.SubElement(shape, f"{{{_NS_MAIN}}}Section", attrib={"N": "Geometry", "IX": "0"})
        _add_cell(geom, "NoFill", "0")
        _add_cell(geom, "NoLine", "0")
        pts = [(0, 0), (w, 0), (w, h), (0, h), (0, 0)]
        row0 = etree.SubElement(geom, f"{{{_NS_MAIN}}}Row", attrib={"T": "MoveTo", "IX": "1"})
        _add_cell(row0, "X", pts[0][0])
        _add_cell(row0, "Y", pts[0][1])
        for i, (px, py) in enumerate(pts[1:], start=2):
            row = etree.SubElement(geom, f"{{{_NS_MAIN}}}Row", attrib={"T": "LineTo", "IX": str(i)})
            _add_cell(row, "X", px)
            _add_cell(row, "Y", py)

    @staticmethod
    def _diamond_geom(shape, w, h):
        geom = etree.SubElement(shape, f"{{{_NS_MAIN}}}Section", attrib={"N": "Geometry", "IX": "0"})
        _add_cell(geom, "NoFill", "0")
        _add_cell(geom, "NoLine", "0")
        pts = [(w/2, 0), (w, h/2), (w/2, h), (0, h/2), (w/2, 0)]
        row0 = etree.SubElement(geom, f"{{{_NS_MAIN}}}Row", attrib={"T": "MoveTo", "IX": "1"})
        _add_cell(row0, "X", pts[0][0])
        _add_cell(row0, "Y", pts[0][1])
        for i, (px, py) in enumerate(pts[1:], start=2):
            row = etree.SubElement(geom, f"{{{_NS_MAIN}}}Row", attrib={"T": "LineTo", "IX": str(i)})
            _add_cell(row, "X", px)
            _add_cell(row, "Y", py)

    @staticmethod
    def _circle_geom(shape, diameter):
        r = diameter / 2
        geom = etree.SubElement(shape, f"{{{_NS_MAIN}}}Section", attrib={"N": "Geometry", "IX": "0"})
        _add_cell(geom, "NoFill", "0")
        _add_cell(geom, "NoLine", "0")
        # Start at right of circle
        row0 = etree.SubElement(geom, f"{{{_NS_MAIN}}}Row", attrib={"T": "MoveTo", "IX": "1"})
        _add_cell(row0, "X", diameter)
        _add_cell(row0, "Y", r)
        # Top half arc
        row1 = etree.SubElement(geom, f"{{{_NS_MAIN}}}Row", attrib={"T": "EllipticalArcTo", "IX": "2"})
        _add_cell(row1, "X", "0")
        _add_cell(row1, "Y", r)
        _add_cell(row1, "A", r)
        _add_cell(row1, "B", diameter)
        _add_cell(row1, "C", "0")
        _add_cell(row1, "D", "1")
        # Bottom half arc
        row2 = etree.SubElement(geom, f"{{{_NS_MAIN}}}Row", attrib={"T": "EllipticalArcTo", "IX": "3"})
        _add_cell(row2, "X", diameter)
        _add_cell(row2, "Y", r)
        _add_cell(row2, "A", r)
        _add_cell(row2, "B", "0")
        _add_cell(row2, "C", "0")
        _add_cell(row2, "D", "1")

    @staticmethod
    def _edge_point(cx, cy, w, h, target_x, target_y):
        """Compute point on shape border and connection-point index closest to target center.

        Returns (x, y, cp_index) where cp_index matches the IX in the
        Connection section: 0=right, 1=left, 2=top, 3=bottom.
        """
        hw, hh = w / 2, h / 2
        dx = target_x - cx
        dy = target_y - cy
        if abs(dx) < 0.001 and abs(dy) < 0.001:
            return (cx + hw, cy, 0)  # default: right
        if abs(dx) * hh >= abs(dy) * hw:
            if dx >= 0:
                return (cx + hw, cy, 0)   # right
            else:
                return (cx - hw, cy, 1)   # left
        else:
            if dy >= 0:
                return (cx, cy + hh, 2)   # top
            else:
                return (cx, cy - hh, 3)   # bottom

