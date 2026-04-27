var fs = require('fs');
var t = fs.readFileSync('src/shared/types/linker-data.ts', 'utf8');
if (t.indexOf('shape?') === -1) {
  t = t.replace('/** Horizontal radius for oval shapes', '/** Shape */\n  shape?: "ellipse" | "rectangle" | "diamond" | "triangle" | "hexagon";\n  /** Horizontal radius for oval shapes');
  fs.writeFileSync('src/shared/types/linker-data.ts', t);
  console.log('[1] types done');
} else { console.log('[1] skip'); }
var s = fs.readFileSync('src/renderer/store/tree-store.ts', 'utf8');
if (s.indexOf('updateDiagramNodeShape') === -1) {
  s = s.replace('updateDiagramNodeOval: (diagramId: string, nodeId: string, rx: number, ry: number) => void;', 'updateDiagramNodeOval: (diagramId: string, nodeId: string, rx: number, ry: number) => void;\n  updateDiagramNodeShape: (diagramId: string, nodeId: string, shape: string) => void;');
  var impl = 'updateDiagramNodeShape: (diagramId, nodeId, shape) => {\n    set((state) => {\n      const diagram = findNode(state.tree, diagramId);\n      if (!diagram) return state;\n      return {\n        tree: updateNode(state.tree, diagramId, {\n          diagramNodes: (diagram.diagramNodes ?? []).map((dn) =>\n            dn.nodeId === nodeId ? { ...dn, shape: shape } : dn,\n          ),\n        }),\n      };\n    });\n    debouncedSave(get());\n  },\n\n  setRelationshipPorts: (relId, sourceAngle, targetAngle) => {';
  s = s.replace('setRelationshipPorts: (relId, sourceAngle, targetAngle) => {', impl);
  fs.writeFileSync('src/renderer/store/tree-store.ts', s);
  console.log('[2] store done');
} else { console.log('[2] skip'); }
console.log('Patch complete');
