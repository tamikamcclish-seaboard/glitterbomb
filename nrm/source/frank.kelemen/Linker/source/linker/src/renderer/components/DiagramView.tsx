import { useState, useCallback, useRef, useEffect } from 'react';
import { useTreeStore } from '../store/tree-store';
import { findNodeById } from '../store/tree-utils';
import { SecondaryButton } from './ui/SecondaryButton';
import { PrimaryButton } from './ui/PrimaryButton';
import type { TreeNode, DiagramNode, Relationship, ConnectorType, AttributeDefinition } from '../../shared/types';

interface DiagramViewProps {
  node: TreeNode;
  onClose: () => void;
}

// ── Constants ───────────────────────────────────────────
const DEFAULT_R = 42;
const MIN_R = 24;
const MAX_R = 120;
const LABEL_MAX = 25;
const FONT_SIZE = 7;
const PORT_R = 5;
const NUM_PORTS = 8;
const NODE_COLORS: Record<string, string> = {
  link: '#02519B',
  wiki: '#9c27b0',
  group: '#4CAF50',
  diagram: '#FF9800',
  application: '#1565C0',
  sub_application: '#5E35B1',
};

// ── Geometry helpers ────────────────────────────────────
function deg2rad(d: number) { return (d * Math.PI) / 180; }
function rad2deg(r: number) { return (r * 180) / Math.PI; }

/** Get an array of N evenly spaced port angles (in degrees) */
function portAngles(n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push((360 / n) * i);
  return out;
}
const PORT_ANGLES = portAngles(NUM_PORTS); // [0, 45, 90, 135, 180, 225, 270, 315]

/** Point on ellipse at given angle (degrees). 0°=right, 90°=down */
function ellipsePoint(cx: number, cy: number, rx: number, ry: number, angleDeg: number) {
  const a = deg2rad(angleDeg);
  return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
}

/** Auto-compute angle from source center to target center */
function autoAngle(sx: number, sy: number, tx: number, ty: number): number {
  return rad2deg(Math.atan2(ty - sy, tx - sx));
}

/** Snap an angle (degrees) to the nearest port angle */
function snapToPort(angleDeg: number): number {
  let best = PORT_ANGLES[0];
  let bestDist = 999;
  for (const pa of PORT_ANGLES) {
    let d = Math.abs(angleDeg - pa);
    if (d > 180) d = 360 - d;
    if (d < bestDist) { bestDist = d; best = pa; }
  }
  return best;
}

// ── Helper: compute icon for a node ─────────────────────
function nodeIcon(n: TreeNode | null): string {
  if (!n) return '?';
  if (n.type === 'wiki') return '📝';
  if (n.type === 'group') return '📁';
  if (n.type === 'diagram') return '🧠';
  if (n.type === 'application') return '🏢';
  if (n.type === 'sub_application') return '📦';
  if (n.linkType === 'web') return '🌐';
  if (n.linkType === 'onedrive') return '☁️';
  return '🔗';
}

// ── Main component ──────────────────────────────────────
export function DiagramView({ node, onClose }: DiagramViewProps) {
  const tree = useTreeStore((s) => s.tree);
  const relationships = useTreeStore((s) => s.relationships);
  const addNodeToDiagram = useTreeStore((s) => s.addNodeToDiagram);
  const removeNodeFromDiagram = useTreeStore((s) => s.removeNodeFromDiagram);
  const updateDiagramNodePosition = useTreeStore((s) => s.updateDiagramNodePosition);
  const updateDiagramNodeSize = useTreeStore((s) => s.updateDiagramNodeSize);
  const updateDiagramNodeOval = useTreeStore((s) => s.updateDiagramNodeOval);
  const addRelationship = useTreeStore((s) => s.addRelationship);
  const removeRelationship = useTreeStore((s) => s.removeRelationship);
  const connectorTypes = useTreeStore((s) => s.connectorTypes);
  const setRelationshipConnectorType = useTreeStore((s) => s.setRelationshipConnectorType);
  const setRelationshipAttribute = useTreeStore((s) => s.setRelationshipAttribute);
  const setRelationshipPorts = useTreeStore((s) => s.setRelationshipPorts);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);
  const trackRecent = useTreeStore((s) => s.trackRecent);
  const updateNodeAction = useTreeStore((s) => s.updateNode);

  const svgRef = useRef<SVGSVGElement>(null);

  const diagramNodes: DiagramNode[] = node.diagramNodes ?? [];

  // ── State ─────────────────────────────────────────────
  const [dragging, setDragging] = useState<{ nodeId: string; offsetX: number; offsetY: number } | null>(null);
  const [resizing, setResizing] = useState<{ nodeId: string; startR: number; startY: number } | null>(null);
  const [resizingH, setResizingH] = useState<{ nodeId: string; startRx: number; startX: number } | null>(null);
  const [svgSize, setSvgSize] = useState({ width: 800, height: 600 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const [selectedCircle, setSelectedCircle] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [title, setTitle] = useState(node.name);
  const [editingTitle, setEditingTitle] = useState(false);
  const [edgePopover, setEdgePopover] = useState<{ edge: Relationship; x: number; y: number } | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [drawingLine, setDrawingLine] = useState<{ fromId: string; sourceAngle: number; mouseX: number; mouseY: number } | null>(null);
  const [pendingEdge, setPendingEdge] = useState<{ fromId: string; toId: string; sourceAngle: number; targetAngle: number } | null>(null);
  const [edgeDetailId, setEdgeDetailId] = useState<string | null>(null);
  const [draggingPort, setDraggingPort] = useState<{ relId: string; end: 'source' | 'target'; mouseX: number; mouseY: number } | null>(null);

  // Resize observer
  useEffect(() => {
    const el = svgRef.current?.parentElement;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setSvgSize({ width: rect.width, height: rect.height });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Sync title
  useEffect(() => { setTitle(node.name); }, [node.name]);

  // ── Keyboard: Delete selected edge ────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedEdge && !editingTitle) {
          const edge = relationships.find((r) => r.id === selectedEdge);
          if (edge) {
            const from = posOf(edge.sourceId);
            const to = posOf(edge.targetId);
            setEdgePopover({ edge, x: (from.x + to.x) / 2 + pan.x, y: (from.y + to.y) / 2 + pan.y });
          }
          e.preventDefault();
        }
      }
      if (e.key === 'Escape') {
        setSelectedEdge(null);
        setEdgePopover(null);
        setConnecting(null);
        setDrawingLine(null);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedEdge, editingTitle, relationships, pan]);

  // ── Resolve a DiagramNode to the actual TreeNode ────────
  const resolveNode = useCallback(
    (dn: DiagramNode) => findNodeById(tree, dn.nodeId),
    [tree],
  );

  // ── Edges: only relationships where BOTH endpoints are in this diagram ──
  const nodeIdSet = new Set(diagramNodes.map((dn) => dn.nodeId));
  const visibleEdges = relationships.filter(
    (r) => nodeIdSet.has(r.sourceId) && nodeIdSet.has(r.targetId),
  );

  // Position lookup
  const posOf = (id: string): { x: number; y: number } => {
    const dn = diagramNodes.find((d) => d.nodeId === id);
    return dn ? { x: dn.x, y: dn.y } : { x: 0, y: 0 };
  };

  const radiusOf = (id: string) => {
    const dn = diagramNodes.find((d) => d.nodeId === id);
    return dn?.r ?? DEFAULT_R;
  };

  /** Get the ellipse radii (rx, ry) for a diagram node */
  const sizeOf = (id: string): { rx: number; ry: number } => {
    const dn = diagramNodes.find((d) => d.nodeId === id);
    const baseR = dn?.r ?? DEFAULT_R;
    return { rx: dn?.rx ?? baseR, ry: dn?.ry ?? baseR };
  };

  /** Compute where on an edge (ellipse border) the connection point is */
  const edgePoint = (nodeId: string, angleDeg: number) => {
    const pos = posOf(nodeId);
    const { rx, ry } = sizeOf(nodeId);
    return ellipsePoint(pos.x, pos.y, rx, ry, angleDeg);
  };

  /* Group edges between the same pair of nodes for arc offsetting */
  const edgePairKey = (a: string, b: string) => a < b ? `${a}|${b}` : `${b}|${a}`;
  const edgeGroupCounts = new Map<string, number>();
  const edgeGroupIndex = new Map<string, number>();
  for (const edge of visibleEdges) {
    const key = edgePairKey(edge.sourceId, edge.targetId);
    edgeGroupCounts.set(key, (edgeGroupCounts.get(key) ?? 0) + 1);
  }
  const edgeGroupCurrent = new Map<string, number>();
  for (const edge of visibleEdges) {
    const key = edgePairKey(edge.sourceId, edge.targetId);
    const cur = edgeGroupCurrent.get(key) ?? 0;
    edgeGroupIndex.set(edge.id, cur);
    edgeGroupCurrent.set(key, cur + 1);
  }

  // ── Circle dragging (centre = move) ───────────────────
  const handleCircleMouseDown = useCallback(
    (e: React.MouseEvent, dnNodeId: string) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      if (connecting) return;
      const svgRect = svgRef.current!.getBoundingClientRect();
      const pos = posOf(dnNodeId);
      setDragging({
        nodeId: dnNodeId,
        offsetX: e.clientX - svgRect.left - pan.x - pos.x,
        offsetY: e.clientY - svgRect.top - pan.y - pos.y,
      });
      setSelectedCircle(dnNodeId);
      setSelectedEdge(null);
      setEdgePopover(null);
    },
    [connecting, pan, diagramNodes],
  );

  // ── Port drag starts rubber band connector ────────────
  const handlePortMouseDown = useCallback(
    (e: React.MouseEvent, dnNodeId: string, portAngleDeg: number) => {
      e.stopPropagation();
      e.preventDefault();
      const svgRect = svgRef.current!.getBoundingClientRect();
      setDrawingLine({ fromId: dnNodeId, sourceAngle: portAngleDeg, mouseX: e.clientX - svgRect.left, mouseY: e.clientY - svgRect.top });
      setSelectedCircle(dnNodeId);
    },
    [],
  );

  // ── Resize handle drag (vertical = ry) ─────────────────
  const handleResizeMouseDown = useCallback(
    (e: React.MouseEvent, dnNodeId: string) => {
      e.stopPropagation();
      e.preventDefault();
      const { ry } = sizeOf(dnNodeId);
      setResizing({ nodeId: dnNodeId, startR: ry, startY: e.clientY });
    },
    [diagramNodes],
  );

  // ── Resize handle drag (horizontal = rx) ──────────────
  const handleResizeHMouseDown = useCallback(
    (e: React.MouseEvent, dnNodeId: string) => {
      e.stopPropagation();
      e.preventDefault();
      const { rx } = sizeOf(dnNodeId);
      setResizingH({ nodeId: dnNodeId, startRx: rx, startX: e.clientX });
    },
    [diagramNodes],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (resizing) {
        const deltaY = e.clientY - resizing.startY;
        const { rx } = sizeOf(resizing.nodeId);
        const newRy = Math.max(MIN_R, Math.min(MAX_R, Math.round(resizing.startR + deltaY * 0.5)));
        updateDiagramNodeOval(node.id, resizing.nodeId, rx, newRy);
      } else if (resizingH) {
        const deltaX = e.clientX - resizingH.startX;
        const { ry } = sizeOf(resizingH.nodeId);
        const newRx = Math.max(MIN_R, Math.min(MAX_R, Math.round(resizingH.startRx + deltaX * 0.5)));
        updateDiagramNodeOval(node.id, resizingH.nodeId, newRx, ry);
      } else if (draggingPort) {
        const svgRect = svgRef.current!.getBoundingClientRect();
        setDraggingPort((prev) => prev ? { ...prev, mouseX: e.clientX - svgRect.left, mouseY: e.clientY - svgRect.top } : null);
      } else if (drawingLine) {
        const svgRect = svgRef.current!.getBoundingClientRect();
        setDrawingLine((prev) => prev ? { ...prev, mouseX: e.clientX - svgRect.left, mouseY: e.clientY - svgRect.top } : null);
      } else if (dragging) {
        const svgRect = svgRef.current!.getBoundingClientRect();
        const x = e.clientX - svgRect.left - pan.x - dragging.offsetX;
        const y = e.clientY - svgRect.top - pan.y - dragging.offsetY;
        updateDiagramNodePosition(node.id, dragging.nodeId, Math.round(x), Math.round(y));
      } else if (isPanning) {
        const dx = e.clientX - panStart.current.x;
        const dy = e.clientY - panStart.current.y;
        setPan({ x: panStart.current.panX + dx, y: panStart.current.panY + dy });
      }
    },
    [resizing, resizingH, draggingPort, drawingLine, dragging, isPanning, pan, node.id, updateDiagramNodePosition, updateDiagramNodeOval],
  );

  const handleMouseUp = useCallback(
    (e: React.MouseEvent) => {
      if (resizing) {
        setResizing(null);
        return;
      }
      if (resizingH) {
        setResizingH(null);
        return;
      }
      if (draggingPort) {
        // Compute snapped angle from mouse position relative to the node center
        const svgRect = svgRef.current!.getBoundingClientRect();
        const mx = draggingPort.mouseX - pan.x;
        const my = draggingPort.mouseY - pan.y;
        const nodeId = draggingPort.end === 'source'
          ? relationships.find((r) => r.id === draggingPort.relId)?.sourceId
          : relationships.find((r) => r.id === draggingPort.relId)?.targetId;
        if (nodeId) {
          const pos = posOf(nodeId);
          const angle = snapToPort(rad2deg(Math.atan2(my - pos.y, mx - pos.x)));
          const rel = relationships.find((r) => r.id === draggingPort.relId);
          if (rel) {
            if (draggingPort.end === 'source') {
              setRelationshipPorts(rel.id, angle, rel.targetAngle);
            } else {
              setRelationshipPorts(rel.id, rel.sourceAngle, angle);
            }
          }
        }
        setDraggingPort(null);
        return;
      }
      if (drawingLine) {
        const target = e.target as SVGElement;
        const circleGroup = target.closest<SVGGElement>('[data-node-id]');
        const targetNodeId = circleGroup?.getAttribute('data-node-id');
        if (targetNodeId && targetNodeId !== drawingLine.fromId) {
          // Compute target angle: from target center to the mouse position
          const targetPos = posOf(targetNodeId);
          const svgRect = svgRef.current!.getBoundingClientRect();
          const mx = e.clientX - svgRect.left - pan.x;
          const my = e.clientY - svgRect.top - pan.y;
          const tAngle = snapToPort(rad2deg(Math.atan2(my - targetPos.y, mx - targetPos.x)));
          if (connectorTypes.length > 0) {
            setPendingEdge({ fromId: drawingLine.fromId, toId: targetNodeId, sourceAngle: drawingLine.sourceAngle, targetAngle: tAngle });
          } else {
            addRelationship(drawingLine.fromId, targetNodeId);
            // Set ports on the just-created relationship
            setTimeout(() => {
              const rels = useTreeStore.getState().relationships;
              const rel = rels.find(
                (r) => r.sourceId === drawingLine.fromId && r.targetId === targetNodeId && r.sourceAngle === undefined,
              );
              if (rel) setRelationshipPorts(rel.id, drawingLine.sourceAngle, tAngle);
            }, 0);
          }
        }
        setDrawingLine(null);
        return;
      }
      setDragging(null);
      setIsPanning(false);
    },
    [resizing, resizingH, draggingPort, drawingLine, addRelationship, connectorTypes, pan, relationships, setRelationshipPorts],
  );

  // ── Pan on background drag ──────────────────────────────
  const handleBgMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      setEdgePopover(null);
      setSelectedEdge(null);
      if ((e.target as SVGElement).tagName === 'svg' || (e.target as SVGElement).classList?.contains('diagram-bg')) {
        setIsPanning(true);
        panStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
        setSelectedCircle(null);
      }
    },
    [pan],
  );

  // ── Connect mode click on circle ────────────────────────
  const handleCircleClick = useCallback(
    (e: React.MouseEvent, dnNodeId: string) => {
      e.stopPropagation();
      if (connecting) {
        if (connecting !== dnNodeId) {
          addRelationship(connecting, dnNodeId);
        }
        setConnecting(null);
      }
    },
    [connecting, addRelationship],
  );

  // ── Drop from tree ──────────────────────────────────────
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData('application/linker-node');
      if (!raw) return;
      try {
        const { nodeId } = JSON.parse(raw);
        if (nodeId === node.id) return; // can't add diagram to itself
        const svgRect = svgRef.current!.getBoundingClientRect();
        const x = Math.round(e.clientX - svgRect.left - pan.x);
        const y = Math.round(e.clientY - svgRect.top - pan.y);
        addNodeToDiagram(node.id, nodeId, x, y);
      } catch { /* ignore */ }
    },
    [node.id, pan, addNodeToDiagram],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  // ── Expand: add all related nodes to diagram ────────────
  const handleExpand = useCallback(
    (nodeId: string) => {
      const related = relationships.filter(
        (r) => r.sourceId === nodeId || r.targetId === nodeId,
      );
      const existingIds = new Set(diagramNodes.map((dn) => dn.nodeId));
      const centerPos = posOf(nodeId);
      let angle = 0;
      const step = (2 * Math.PI) / Math.max(related.length, 1);
      for (const rel of related) {
        const otherId = rel.sourceId === nodeId ? rel.targetId : rel.sourceId;
        if (existingIds.has(otherId)) continue;
        const x = centerPos.x + Math.cos(angle) * 160;
        const y = centerPos.y + Math.sin(angle) * 160;
        addNodeToDiagram(node.id, otherId, Math.round(x), Math.round(y));
        angle += step;
      }
    },
    [relationships, diagramNodes, node.id, addNodeToDiagram],
  );

  // ── Expand ALL (recursive expand for every visible node) ──
  const handleExpandAll = useCallback(() => {
    const currentIds = new Set(diagramNodes.map((dn) => dn.nodeId));
    let newNodes: { nodeId: string; x: number; y: number }[] = [];

    for (const dn of diagramNodes) {
      const related = relationships.filter(
        (r) => r.sourceId === dn.nodeId || r.targetId === dn.nodeId,
      );
      let angle = 0;
      const step = (2 * Math.PI) / Math.max(related.length, 1);
      for (const rel of related) {
        const otherId = rel.sourceId === dn.nodeId ? rel.targetId : rel.sourceId;
        if (currentIds.has(otherId) || newNodes.some((n) => n.nodeId === otherId)) continue;
        const x = dn.x + Math.cos(angle) * 160;
        const y = dn.y + Math.sin(angle) * 160;
        newNodes.push({ nodeId: otherId, x: Math.round(x), y: Math.round(y) });
        angle += step;
      }
    }
    for (const nn of newNodes) {
      addNodeToDiagram(node.id, nn.nodeId, nn.x, nn.y);
    }
  }, [diagramNodes, relationships, node.id, addNodeToDiagram]);

  // ── Remove selected from diagram ────────────────────────
  const handleRemoveSelected = useCallback(() => {
    if (selectedCircle) {
      removeNodeFromDiagram(node.id, selectedCircle);
      setSelectedCircle(null);
    }
  }, [selectedCircle, node.id, removeNodeFromDiagram]);

  // ── Double-click to navigate to node ────────────────────
  const handleCircleDblClick = useCallback(
    (nodeId: string) => {
      setSelectedId(nodeId);
      trackRecent(nodeId);
    },
    [setSelectedId, trackRecent],
  );

  // ── Save title ──────────────────────────────────────────
  const handleTitleBlur = useCallback(() => {
    setEditingTitle(false);
    if (title !== node.name) updateNodeAction(node.id, { name: title });
  }, [title, node.id, node.name, updateNodeAction]);

  // Count of relationships for a node (used for ring thickness)
  const relCountFor = (id: string) =>
    relationships.filter((r) => r.sourceId === id || r.targetId === id).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 20px',
          borderBottom: '1px solid var(--stroke)',
          background: 'var(--surface-raised)',
          flexShrink: 0,
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 18 }}>🧠</span>
          {editingTitle ? (
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleTitleBlur}
              onKeyDown={(e) => { if (e.key === 'Enter') handleTitleBlur(); }}
              style={{
                fontSize: 16,
                fontWeight: 700,
                border: 'none',
                borderBottom: '2px solid var(--primary)',
                background: 'transparent',
                outline: 'none',
                fontFamily: "'Lato', sans-serif",
                width: 200,
              }}
            />
          ) : (
            <span
              onDoubleClick={() => setEditingTitle(true)}
              style={{ fontSize: 16, fontWeight: 700, cursor: 'pointer' }}
              title="Double-click to rename"
            >
              {node.name}
            </span>
          )}
          <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>
            {diagramNodes.length} nodes · {visibleEdges.length} edges
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <SecondaryButton
            onClick={() => setConnecting(connecting ? null : (selectedCircle ?? null))}
            style={{
              padding: '4px 10px',
              fontSize: 10,
              background: connecting ? 'rgba(2,81,155,0.1)' : undefined,
              borderColor: connecting ? 'var(--primary)' : undefined,
            }}
            title="Toggle connect mode: click one circle then another to create a relationship"
          >
            {connecting ? '🔗 Connecting...' : '🔗 Connect'}
          </SecondaryButton>
          {selectedCircle && (
            <>
              <SecondaryButton
                onClick={() => handleExpand(selectedCircle)}
                style={{ padding: '4px 10px', fontSize: 10 }}
                title="Expand: show all items related to the selected node"
              >
                ⚡ Expand
              </SecondaryButton>
              <SecondaryButton
                onClick={handleRemoveSelected}
                style={{ padding: '4px 10px', fontSize: 10, color: 'var(--error)', borderColor: 'var(--error)' }}
              >
                ✕ Remove
              </SecondaryButton>
            </>
          )}
          {selectedEdge && (
            <>
              <SecondaryButton
                onClick={() => { setEdgeDetailId(selectedEdge); setEdgePopover(null); }}
                style={{ padding: '4px 10px', fontSize: 10 }}
              >
                ✏️ Edit Edge
              </SecondaryButton>
              <SecondaryButton
                onClick={() => {
                  const edge = relationships.find((r) => r.id === selectedEdge);
                  if (edge) {
                    const from = posOf(edge.sourceId);
                    const to = posOf(edge.targetId);
                    setEdgePopover({ edge, x: (from.x + to.x) / 2 + pan.x, y: (from.y + to.y) / 2 + pan.y });
                  }
                }}
                style={{ padding: '4px 10px', fontSize: 10, color: 'var(--error)', borderColor: 'var(--error)' }}
              >
                🗑️ Delete Edge
              </SecondaryButton>
            </>
          )}
          <SecondaryButton
            onClick={handleExpandAll}
            style={{ padding: '4px 10px', fontSize: 10 }}
            title="Show all related nodes for every visible item"
          >
            🌐 Expand All
          </SecondaryButton>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-tertiary)',
              fontSize: 16,
              padding: '2px 4px',
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Instructions bar */}
      <div
        style={{
          padding: '4px 20px',
          fontSize: 10,
          color: 'var(--text-tertiary)',
          background: 'var(--surface-sunken)',
          borderBottom: '1px solid var(--divider)',
          flexShrink: 0,
        }}
      >
        Drag items from tree onto canvas · Drag circles to move · Drag connector ports (●) to draw lines ·
        Click a line to select · Delete key to remove · Drag ═ to resize height, ║ to resize width · Double-click to navigate
      </div>

      {/* SVG Canvas */}
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative', background: 'var(--surface-raised)' }}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          style={{ cursor: isPanning ? 'grabbing' : (resizing || resizingH) ? (resizingH ? 'ew-resize' : 'ns-resize') : dragging ? 'move' : (connecting || drawingLine || draggingPort) ? 'crosshair' : 'default' }}
          onMouseDown={handleBgMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          {/* Background grid + arrowhead markers */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"
              x={pan.x % 40} y={pan.y % 40}
            >
              <circle cx="20" cy="20" r="0.5" fill="var(--stroke)" />
            </pattern>
            <marker id="arrowhead" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto" markerUnits="strokeWidth">
              <path d="M0,0 L10,4 L0,8 L2,4 Z" fill="var(--text-dim)" />
            </marker>
            <marker id="arrowhead-sel" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto" markerUnits="strokeWidth">
              <path d="M0,0 L10,4 L0,8 L2,4 Z" fill="var(--primary)" />
            </marker>
          </defs>
          <rect className="diagram-bg" width="100%" height="100%" fill="url(#grid)" />

          <g transform={`translate(${pan.x},${pan.y})`}>
            {/* Edges */}
            {visibleEdges.map((edge) => {
              const from = posOf(edge.sourceId);
              const to = posOf(edge.targetId);
              const fromSize = sizeOf(edge.sourceId);
              const toSize = sizeOf(edge.targetId);
              const isSelectedEdge = selectedEdge === edge.id;

              // Determine attachments: use stored angles or auto-compute
              const baseAngleS2T = autoAngle(from.x, from.y, to.x, to.y);
              const baseAngleT2S = autoAngle(to.x, to.y, from.x, from.y);
              const sAngle = edge.sourceAngle ?? baseAngleS2T;
              const tAngle = edge.targetAngle ?? baseAngleT2S;

              const sp = ellipsePoint(from.x, from.y, fromSize.rx, fromSize.ry, sAngle);
              const tp = ellipsePoint(to.x, to.y, toSize.rx, toSize.ry, tAngle);

              // Multi-edge arc offset
              const pairKey = edgePairKey(edge.sourceId, edge.targetId);
              const totalInGroup = edgeGroupCounts.get(pairKey) ?? 1;
              const idxInGroup = edgeGroupIndex.get(edge.id) ?? 0;
              let arcOffset = 0;
              if (totalInGroup > 1) {
                const spread = 40;
                arcOffset = (idxInGroup - (totalInGroup - 1) / 2) * spread;
              }

              // Control point for quadratic bezier
              const mx = (sp.x + tp.x) / 2;
              const my = (sp.y + tp.y) / 2;
              let cpx = mx;
              let cpy = my;
              if (arcOffset !== 0) {
                const dx = tp.x - sp.x;
                const dy = tp.y - sp.y;
                const len = Math.sqrt(dx * dx + dy * dy) || 1;
                const nx = -dy / len;
                const ny = dx / len;
                cpx = mx + nx * arcOffset;
                cpy = my + ny * arcOffset;
              }

              const pathD = arcOffset !== 0
                ? `M${sp.x},${sp.y} Q${cpx},${cpy} ${tp.x},${tp.y}`
                : `M${sp.x},${sp.y} L${tp.x},${tp.y}`;

              return (
                <g key={edge.id}>
                  {/* Visible path with arrowhead on target side */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={isSelectedEdge ? 'var(--primary)' : 'var(--text-dim)'}
                    strokeWidth={isSelectedEdge ? 3 : 2}
                    markerEnd={isSelectedEdge ? 'url(#arrowhead-sel)' : 'url(#arrowhead)'}
                  />
                  {/* Wide click target */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                    style={{ cursor: 'pointer' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      const svgRect = svgRef.current!.getBoundingClientRect();
                      setSelectedEdge(edge.id);
                      setSelectedCircle(null);
                      setEdgePopover({ edge, x: e.clientX - svgRect.left, y: e.clientY - svgRect.top });
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setEdgeDetailId(edge.id);
                      setEdgePopover(null);
                    }}
                  >
                    <title>Click to select · Double-click to edit properties · Press Delete to remove</title>
                  </path>
                  {/* Label on edge */}
                  {(() => {
                    let displayLabel = edge.label;
                    if (!displayLabel) {
                      const ct = connectorTypes.find((c) => c.id === edge.connectorTypeId);
                      if (ct && edge.attributes) {
                        for (const attr of ct.attributes) {
                          const v = edge.attributes[attr.id];
                          if (v !== undefined && v !== '' && typeof v === 'string') {
                            displayLabel = v;
                            break;
                          }
                        }
                      }
                    }
                    if (!displayLabel) return null;
                    return (
                      <text
                        x={cpx}
                        y={cpy - 6}
                        textAnchor="middle"
                        fontSize={8}
                        fill={isSelectedEdge ? 'var(--primary)' : 'var(--text-faint)'}
                        fontWeight={isSelectedEdge ? 600 : 400}
                      >
                        {displayLabel}
                      </text>
                    );
                  })()}
                  {/* Draggable endpoint handles when edge is selected */}
                  {isSelectedEdge && (
                    <>
                      <circle
                        cx={sp.x} cy={sp.y} r={5}
                        fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5}
                        style={{ cursor: 'crosshair' }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          const svgRect = svgRef.current!.getBoundingClientRect();
                          setDraggingPort({ relId: edge.id, end: 'source', mouseX: e.clientX - svgRect.left, mouseY: e.clientY - svgRect.top });
                        }}
                      >
                        <title>Drag to reposition source attachment</title>
                      </circle>
                      <circle
                        cx={tp.x} cy={tp.y} r={5}
                        fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5}
                        style={{ cursor: 'crosshair' }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          const svgRect = svgRef.current!.getBoundingClientRect();
                          setDraggingPort({ relId: edge.id, end: 'target', mouseX: e.clientX - svgRect.left, mouseY: e.clientY - svgRect.top });
                        }}
                      >
                        <title>Drag to reposition target attachment</title>
                      </circle>
                    </>
                  )}
                </g>
              );
            })}

            {/* Circles (ellipses) */}
            {diagramNodes.map((dn) => {
              const resolved = resolveNode(dn);
              const label = (resolved?.name ?? 'Unknown').substring(0, LABEL_MAX);
              const type = resolved?.type ?? 'link';
              const color = NODE_COLORS[type] ?? 'var(--text-tertiary)';
              const isSelected = selectedCircle === dn.nodeId;
              const isHovered = hoveredNode === dn.nodeId;
              const relCount = relCountFor(dn.nodeId);
              const isApp = type === 'application' || type === 'sub_application';
              const baseR = dn.r ?? (isApp ? 50 : DEFAULT_R);
              const rx = dn.rx ?? (isApp ? baseR * 1.6 : baseR);
              const ry = dn.ry ?? (isApp ? baseR * 0.7 : baseR);
              const avgR = (rx + ry) / 2;
              const fontSize = Math.max(5, Math.min(FONT_SIZE, avgR * 0.17));
              const iconSize = Math.max(8, Math.min(18, avgR * 0.35));
              const maxChars = Math.max(8, Math.floor(rx * 0.6));

              return (
                <g
                  key={dn.nodeId}
                  data-node-id={dn.nodeId}
                  transform={`translate(${dn.x},${dn.y})`}
                  style={{ cursor: connecting || drawingLine ? 'crosshair' : 'move' }}
                  onMouseDown={(e) => handleCircleMouseDown(e, dn.nodeId)}
                  onClick={(e) => handleCircleClick(e, dn.nodeId)}
                  onDoubleClick={() => handleCircleDblClick(dn.nodeId)}
                  onMouseEnter={() => setHoveredNode(dn.nodeId)}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  {/* Outer glow ring for highly-connected nodes */}
                  {relCount > 2 && (
                    <ellipse
                      rx={rx + 4 + Math.min(relCount, 8)}
                      ry={ry + 4 + Math.min(relCount, 8)}
                      fill="none"
                      stroke={color}
                      strokeWidth={1}
                      opacity={0.15}
                    />
                  )}
                  {/* Selection ring */}
                  {isSelected && (
                    <ellipse
                      rx={rx + 4}
                      ry={ry + 4}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth={2.5}
                      strokeDasharray="5,3"
                    />
                  )}
                  {/* Main ellipse */}
                  <ellipse rx={rx} ry={ry} fill="var(--surface)" stroke={color} strokeWidth={2} />
                  {/* Tinted fill proportional to connections */}
                  <ellipse rx={rx} ry={ry} fill={color} opacity={0.06 + Math.min(relCount * 0.03, 0.18)} />
                  {/* Icon */}
                  <text
                    textAnchor="middle"
                    dy={-ry * 0.14}
                    fontSize={iconSize}
                    style={{ pointerEvents: 'none', userSelect: 'none' }}
                  >
                    {nodeIcon(resolved)}
                  </text>
                  {/* Label */}
                  {label.length <= maxChars ? (
                    <text
                      textAnchor="middle" dy={ry * 0.24} fontSize={fontSize}
                      fontWeight={600} fill="var(--body)" fontFamily="'Lato', sans-serif"
                      style={{ pointerEvents: 'none', userSelect: 'none' }}
                    >{label}</text>
                  ) : (
                    <>
                      <text
                        textAnchor="middle" dy={ry * 0.14} fontSize={fontSize}
                        fontWeight={600} fill="var(--body)" fontFamily="'Lato', sans-serif"
                        style={{ pointerEvents: 'none', userSelect: 'none' }}
                      >{label.substring(0, maxChars)}</text>
                      <text
                        textAnchor="middle" dy={ry * 0.36} fontSize={fontSize}
                        fontWeight={600} fill="var(--body)" fontFamily="'Lato', sans-serif"
                        style={{ pointerEvents: 'none', userSelect: 'none' }}
                      >{label.substring(maxChars)}</text>
                    </>
                  )}

                  {/* ── Connector ports (8 ports, visible on hover/selection) ── */}
                  {(isHovered || isSelected) && !dragging && PORT_ANGLES.map((angleDeg) => {
                    const pp = ellipsePoint(0, 0, rx, ry, angleDeg);
                    return (
                      <circle
                        key={angleDeg}
                        cx={pp.x} cy={pp.y} r={PORT_R}
                        fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.5}
                        opacity={0.85}
                        style={{ cursor: 'crosshair' }}
                        onMouseDown={(e) => handlePortMouseDown(e, dn.nodeId, angleDeg)}
                      >
                        <title>Drag to connect</title>
                      </circle>
                    );
                  })}

                  {/* ── Resize handles (on selected only) ── */}
                  {isSelected && !dragging && (
                    <>
                      {/* Bottom handle = resize ry (vertical) */}
                      <g transform={`translate(0,${ry + 10})`}>
                        <rect
                          x={-8} y={-4} width={16} height={8} rx={3}
                          fill="var(--primary)" opacity={0.8}
                          style={{ cursor: 'ns-resize' }}
                          onMouseDown={(e) => handleResizeMouseDown(e, dn.nodeId)}
                        />
                        <line x1={-4} y1={0} x2={4} y2={0} stroke="var(--surface)" strokeWidth={1} style={{ pointerEvents: 'none' }} />
                      </g>
                      {/* Right handle = resize rx (horizontal) */}
                      <g transform={`translate(${rx + 10},0)`}>
                        <rect
                          x={-4} y={-8} width={8} height={16} rx={3}
                          fill="var(--primary)" opacity={0.8}
                          style={{ cursor: 'ew-resize' }}
                          onMouseDown={(e) => handleResizeHMouseDown(e, dn.nodeId)}
                        />
                        <line x1={0} y1={-4} x2={0} y2={4} stroke="var(--surface)" strokeWidth={1} style={{ pointerEvents: 'none' }} />
                      </g>
                    </>
                  )}
                </g>
              );
            })}
          </g>

          {/* Empty state */}
          {diagramNodes.length === 0 && (
            <text
              x="50%"
              y="50%"
              textAnchor="middle"
              dy="0"
              fontSize={14}
              fill="var(--text-muted)"
              fontFamily="'Lato', sans-serif"
            >
              Drag items from the tree onto this canvas to start your brain map
            </text>
          )}

          {/* Rubber-band line while dragging from a port */}
          {drawingLine && (() => {
            const fromPos = posOf(drawingLine.fromId);
            const fromSz = sizeOf(drawingLine.fromId);
            const sp = ellipsePoint(fromPos.x, fromPos.y, fromSz.rx, fromSz.ry, drawingLine.sourceAngle);
            return (
              <line
                x1={sp.x + pan.x}
                y1={sp.y + pan.y}
                x2={drawingLine.mouseX}
                y2={drawingLine.mouseY}
                stroke="var(--primary)"
                strokeWidth={2}
                strokeDasharray="6,4"
                pointerEvents="none"
              />
            );
          })()}
        </svg>

        {/* Edge delete popover — positioned over the SVG container */}
        {edgePopover && (
          <div
            style={{
              position: 'absolute',
              left: edgePopover.x,
              top: edgePopover.y,
              transform: 'translate(-50%, -100%) translateY(-8px)',
              background: 'var(--surface)',
              border: '1px solid var(--stroke)',
              borderRadius: 8,
              boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
              padding: 8,
              zIndex: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              minWidth: 180,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const ct = connectorTypes.find((c) => c.id === edgePopover.edge.connectorTypeId);
              return ct ? (
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--primary)', padding: '0 4px 2px' }}>
                  🔗 {ct.name}
                </div>
              ) : null;
            })()}
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: 0.5, padding: '0 4px 4px' }}>
              Delete Connection
            </div>
            <button
              onClick={() => {
                removeNodeFromDiagram(node.id, edgePopover.edge.sourceId);
                removeNodeFromDiagram(node.id, edgePopover.edge.targetId);
                setEdgePopover(null);
                setSelectedEdge(null);
              }}
              style={{
                background: 'none',
                border: 'none',
                borderRadius: 4,
                padding: '6px 8px',
                fontSize: 11,
                cursor: 'pointer',
                textAlign: 'left',
                fontFamily: "'Lato', sans-serif",
                color: 'var(--body)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface-hover)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
            >
              🗺️ Remove from this diagram
              <div style={{ fontSize: 9, color: 'var(--text-tertiary)', marginTop: 2 }}>
                Hides both nodes from this map only
              </div>
            </button>
            <button
              onClick={() => {
                removeRelationship(edgePopover.edge.id);
                setEdgePopover(null);
                setSelectedEdge(null);
              }}
              style={{
                background: 'none',
                border: 'none',
                borderRadius: 4,
                padding: '6px 8px',
                fontSize: 11,
                cursor: 'pointer',
                textAlign: 'left',
                fontFamily: "'Lato', sans-serif",
                color: 'var(--error)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(211,47,47,0.06)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
            >
              🗑️ Delete from all diagrams
              <div style={{ fontSize: 9, color: 'var(--text-tertiary)', marginTop: 2 }}>
                Permanently removes this relationship everywhere
              </div>
            </button>
            <button
              onClick={() => { setEdgePopover(null); setSelectedEdge(null); }}
              style={{
                background: 'none',
                border: '1px solid var(--stroke)',
                borderRadius: 4,
                padding: '4px 8px',
                fontSize: 10,
                cursor: 'pointer',
                fontFamily: "'Lato', sans-serif",
                color: 'var(--text-tertiary)',
                marginTop: 2,
              }}
            >
              Cancel
            </button>
          </div>
        )}

        {/* Connector type picker — shown after drawing a new edge when types exist */}
        {pendingEdge && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              background: 'var(--surface)',
              border: '1px solid var(--stroke)',
              borderRadius: 10,
              boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
              padding: 16,
              zIndex: 30,
              minWidth: 240,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--heading)', marginBottom: 10 }}>
              Choose Connector Type
            </div>
            <button
              onClick={() => {
                addRelationship(pendingEdge.fromId, pendingEdge.toId);
                setTimeout(() => {
                  const rels = useTreeStore.getState().relationships;
                  const rel = rels.find(
                    (r) => r.sourceId === pendingEdge.fromId && r.targetId === pendingEdge.toId && r.sourceAngle === undefined,
                  );
                  if (rel) setRelationshipPorts(rel.id, pendingEdge.sourceAngle, pendingEdge.targetAngle);
                }, 0);
                setPendingEdge(null);
              }}
              style={{
                display: 'block',
                width: '100%',
                background: 'none',
                border: 'none',
                borderRadius: 4,
                padding: '6px 8px',
                fontSize: 12,
                cursor: 'pointer',
                textAlign: 'left',
                fontFamily: "'Lato', sans-serif",
                color: 'var(--text-secondary)',
                fontStyle: 'italic',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface-hover)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
            >
              (no type)
            </button>
            {connectorTypes.map((ct) => (
              <button
                key={ct.id}
                onClick={() => {
                  addRelationship(pendingEdge.fromId, pendingEdge.toId);
                  // Find the just-created relationship and set its type + ports
                  setTimeout(() => {
                    const rels = useTreeStore.getState().relationships;
                    const rel = rels.find(
                      (r) =>
                        ((r.sourceId === pendingEdge.fromId && r.targetId === pendingEdge.toId) ||
                        (r.sourceId === pendingEdge.toId && r.targetId === pendingEdge.fromId)) &&
                        r.sourceAngle === undefined,
                    );
                    if (rel) {
                      setRelationshipConnectorType(rel.id, ct.id);
                      setRelationshipPorts(rel.id, pendingEdge.sourceAngle, pendingEdge.targetAngle);
                    }
                  }, 0);
                  setPendingEdge(null);
                }}
                style={{
                  display: 'block',
                  width: '100%',
                  background: 'none',
                  border: 'none',
                  borderRadius: 4,
                  padding: '6px 8px',
                  fontSize: 12,
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontFamily: "'Lato', sans-serif",
                  color: 'var(--body)',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface-hover)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
              >
                🔗 {ct.name}
                <span style={{ fontSize: 10, color: 'var(--text-faint)', marginLeft: 6 }}>
                  ({ct.attributes.length} attrs)
                </span>
              </button>
            ))}
            <button
              onClick={() => setPendingEdge(null)}
              style={{
                display: 'block',
                width: '100%',
                background: 'none',
                border: '1px solid var(--stroke)',
                borderRadius: 4,
                padding: '4px 8px',
                fontSize: 10,
                cursor: 'pointer',
                fontFamily: "'Lato', sans-serif",
                color: 'var(--text-tertiary)',
                marginTop: 6,
                textAlign: 'center',
              }}
            >
              Cancel
            </button>
          </div>
        )}

        {/* Edge detail panel — shown when double-clicking a selected edge */}
        {edgeDetailId && (() => {
          const edge = relationships.find((r) => r.id === edgeDetailId);
          if (!edge) return null;
          const ct = connectorTypes.find((c) => c.id === edge.connectorTypeId);
          return (
            <div
              style={{
                position: 'absolute',
                right: 12,
                top: 50,
                background: 'var(--surface)',
                border: '1px solid var(--stroke)',
                borderRadius: 10,
                boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
                padding: 16,
                zIndex: 30,
                width: 280,
                maxHeight: 'calc(100% - 80px)',
                overflow: 'auto',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--heading)' }}>
                  Edge Properties
                </div>
                <button
                  onClick={() => setEdgeDetailId(null)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: 'var(--text-tertiary)' }}
                >
                  ✕
                </button>
              </div>
              {/* Connector type selector */}
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  Connector Type
                </label>
                <select
                  value={edge.connectorTypeId ?? ''}
                  onChange={(e) => setRelationshipConnectorType(edge.id, e.target.value || undefined)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    border: '1.5px solid var(--stroke)',
                    borderRadius: 5,
                    fontSize: 12,
                    fontFamily: "'Lato', sans-serif",
                    background: 'var(--surface)',
                    color: 'var(--body)',
                    outline: 'none',
                  }}
                >
                  <option value="">(none)</option>
                  {connectorTypes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              {/* Label */}
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  Label
                </label>
                <input
                  value={edge.label ?? ''}
                  onChange={(e) => {
                    const rels = useTreeStore.getState().relationships;
                    const updated = rels.map((r) => r.id === edge.id ? { ...r, label: e.target.value } : r);
                    useTreeStore.setState({ relationships: updated });
                  }}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    border: '1.5px solid var(--stroke)',
                    borderRadius: 5,
                    fontSize: 12,
                    fontFamily: "'Lato', sans-serif",
                    background: 'var(--surface)',
                    color: 'var(--body)',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              {/* Connector type attributes */}
              {ct && ct.attributes.length > 0 && (
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid var(--divider)' }}>
                    {ct.name} Attributes
                  </div>
                  {ct.attributes.map((def) => {
                    const val = (edge.attributes ?? {})[def.id];
                    return (
                      <div key={def.id} style={{ marginBottom: 10 }}>
                        <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 3 }}>
                          {def.name || '(unnamed)'}
                          {def.required && <span style={{ color: 'var(--error)', marginLeft: 2 }}>*</span>}
                        </label>
                        {def.type === 'text' && (
                          <input
                            value={(val as string) ?? ''}
                            onChange={(e) => setRelationshipAttribute(edge.id, def.id, e.target.value)}
                            style={edgeInputStyle}
                          />
                        )}
                        {def.type === 'number' && (
                          <input
                            type="number"
                            value={val !== undefined ? String(val) : ''}
                            onChange={(e) => setRelationshipAttribute(edge.id, def.id, e.target.value === '' ? '' : Number(e.target.value))}
                            style={edgeInputStyle}
                          />
                        )}
                        {def.type === 'date' && (
                          <input
                            type="date"
                            value={(val as string) ?? ''}
                            onChange={(e) => setRelationshipAttribute(edge.id, def.id, e.target.value)}
                            style={edgeInputStyle}
                          />
                        )}
                        {def.type === 'boolean' && (
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={!!val}
                              onChange={(e) => setRelationshipAttribute(edge.id, def.id, e.target.checked)}
                            />
                            <span style={{ fontSize: 12, color: 'var(--body)' }}>{val ? 'Yes' : 'No'}</span>
                          </label>
                        )}
                        {def.type === 'select' && (
                          <select
                            value={(val as string) ?? ''}
                            onChange={(e) => setRelationshipAttribute(edge.id, def.id, e.target.value)}
                            style={edgeInputStyle}
                          >
                            <option value="">— select —</option>
                            {(def.options ?? []).map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* ── Connector table below diagram ─────────────────── */}
      {visibleEdges.length > 0 && (() => {
        // Collect all unique attribute definition ids across all connector types used on visible edges
        const usedCtIds = new Set(visibleEdges.map((e) => e.connectorTypeId).filter(Boolean));
        const usedCts = connectorTypes.filter((c) => usedCtIds.has(c.id));
        // Build a merged column list: full AttributeDefinition objects across used connector types
        const allAttrDefs: AttributeDefinition[] = [];
        const seenAttr = new Set<string>();
        for (const ct of usedCts) {
          for (const a of ct.attributes) {
            if (!seenAttr.has(a.id)) {
              seenAttr.add(a.id);
              allAttrDefs.push(a);
            }
          }
        }
        // Build a set of attribute ids per connector type for validation
        const attrIdsByCt = new Map<string, Set<string>>();
        for (const ct of connectorTypes) {
          attrIdsByCt.set(ct.id, new Set(ct.attributes.map((a) => a.id)));
        }

        return (
          <div
            style={{
              flexShrink: 0,
              maxHeight: 200,
              overflow: 'auto',
              borderTop: '1px solid var(--stroke)',
              background: 'var(--surface)',
              fontSize: 12,
              fontFamily: "'Lato', sans-serif",
            }}
          >
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
              }}
            >
              <thead>
                <tr
                  style={{
                    position: 'sticky',
                    top: 0,
                    background: 'var(--surface-raised)',
                    zIndex: 1,
                  }}
                >
                  <th style={thStyle}>Connector Type</th>
                  <th style={thStyle}>From</th>
                  <th style={thStyle}>To</th>
                  <th style={thStyle}>Label</th>
                  {allAttrDefs.map((a) => (
                    <th key={a.id} style={thStyle}>{a.name || '(unnamed)'}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleEdges.map((edge) => {
                  const ct = connectorTypes.find((c) => c.id === edge.connectorTypeId);
                  const fromNode = findNodeById(tree, edge.sourceId);
                  const toNode = findNodeById(tree, edge.targetId);
                  // Attributes that belong to this edge's connector type
                  const ownAttrIds = edge.connectorTypeId ? (attrIdsByCt.get(edge.connectorTypeId) ?? new Set<string>()) : new Set<string>();
                  return (
                    <tr
                      key={edge.id}
                      onClick={() => { setSelectedEdge(edge.id); setSelectedCircle(null); }}
                      style={{
                        cursor: 'pointer',
                        background: selectedEdge === edge.id ? 'rgba(2,81,155,0.06)' : 'transparent',
                      }}
                      onMouseEnter={(e) => {
                        if (selectedEdge !== edge.id) (e.currentTarget.style.background = 'var(--surface-hover)');
                      }}
                      onMouseLeave={(e) => {
                        if (selectedEdge !== edge.id) (e.currentTarget.style.background = 'transparent');
                      }}
                    >
                      {/* Connector Type — dropdown restricted to defined types */}
                      <td style={tdStyle}>
                        <select
                          value={edge.connectorTypeId ?? ''}
                          onChange={(e) => {
                            e.stopPropagation();
                            setRelationshipConnectorType(edge.id, e.target.value || undefined);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            ...tableInputStyle,
                            fontWeight: 600,
                            color: edge.connectorTypeId ? 'var(--primary)' : 'var(--text-faint)',
                          }}
                        >
                          <option value="">(none)</option>
                          {connectorTypes.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </td>
                      <td style={tdStyle}>{fromNode?.name ?? '—'}</td>
                      <td style={tdStyle}>{toNode?.name ?? '—'}</td>
                      {/* Label — inline text input */}
                      <td style={tdStyle}>
                        <input
                          value={edge.label ?? ''}
                          onChange={(e) => {
                            const rels = useTreeStore.getState().relationships;
                            const updated = rels.map((r) => r.id === edge.id ? { ...r, label: e.target.value } : r);
                            useTreeStore.setState({ relationships: updated });
                          }}
                          onClick={(e) => e.stopPropagation()}
                          style={tableInputStyle}
                          placeholder="—"
                        />
                      </td>
                      {/* Attribute columns — editable only when the attr belongs to this edge's connector type */}
                      {allAttrDefs.map((def) => {
                        const editable = ownAttrIds.has(def.id);
                        const val = (edge.attributes ?? {})[def.id];
                        if (!editable) {
                          return <td key={def.id} style={{ ...tdStyle, color: 'var(--text-faint)' }}>—</td>;
                        }
                        return (
                          <td key={def.id} style={tdStyle} onClick={(e) => e.stopPropagation()}>
                            {def.type === 'text' && (
                              <input
                                value={(val as string) ?? ''}
                                onChange={(e) => setRelationshipAttribute(edge.id, def.id, e.target.value)}
                                style={tableInputStyle}
                              />
                            )}
                            {def.type === 'number' && (
                              <input
                                type="number"
                                value={val !== undefined ? String(val) : ''}
                                onChange={(e) => setRelationshipAttribute(edge.id, def.id, e.target.value === '' ? '' : Number(e.target.value))}
                                style={tableInputStyle}
                              />
                            )}
                            {def.type === 'date' && (
                              <input
                                type="date"
                                value={(val as string) ?? ''}
                                onChange={(e) => setRelationshipAttribute(edge.id, def.id, e.target.value)}
                                style={tableInputStyle}
                              />
                            )}
                            {def.type === 'boolean' && (
                              <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                                <input
                                  type="checkbox"
                                  checked={!!val}
                                  onChange={(e) => setRelationshipAttribute(edge.id, def.id, e.target.checked)}
                                />
                                <span style={{ fontSize: 11, color: 'var(--body)' }}>{val ? 'Yes' : 'No'}</span>
                              </label>
                            )}
                            {def.type === 'select' && (
                              <select
                                value={(val as string) ?? ''}
                                onChange={(e) => setRelationshipAttribute(edge.id, def.id, e.target.value)}
                                style={tableInputStyle}
                              >
                                <option value="">— select —</option>
                                {(def.options ?? []).map((opt) => (
                                  <option key={opt} value={opt}>{opt}</option>
                                ))}
                              </select>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })()}
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: '6px 10px',
  textAlign: 'left',
  fontSize: 10,
  fontWeight: 700,
  color: 'var(--text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: 0.5,
  borderBottom: '1px solid var(--divider)',
  whiteSpace: 'nowrap',
};

const tdStyle: React.CSSProperties = {
  padding: '5px 10px',
  fontSize: 12,
  color: 'var(--body)',
  borderBottom: '1px solid var(--divider)',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  maxWidth: 200,
};

const edgeInputStyle: React.CSSProperties = {
  width: '100%',
  padding: '5px 8px',
  border: '1.5px solid var(--stroke)',
  borderRadius: 5,
  fontSize: 12,
  fontFamily: "'Lato', sans-serif",
  background: 'var(--surface)',
  color: 'var(--body)',
  outline: 'none',
  boxSizing: 'border-box',
};

const tableInputStyle: React.CSSProperties = {
  width: '100%',
  padding: '3px 6px',
  border: '1px solid transparent',
  borderRadius: 4,
  fontSize: 12,
  fontFamily: "'Lato', sans-serif",
  background: 'transparent',
  color: 'var(--body)',
  outline: 'none',
  boxSizing: 'border-box',
};
