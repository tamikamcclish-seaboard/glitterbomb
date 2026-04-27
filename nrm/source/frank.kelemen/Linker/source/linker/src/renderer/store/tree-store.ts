import { create } from 'zustand';
import type { TreeNode, LinkerData, Relationship, DiagramNode, NodeTypeSchema, ConnectorType, AttributeDefinition } from '../../shared/types';
import { removeNode, updateNode, moveNode, insertNode, findNodeById, deepCloneNode } from './tree-utils';

interface TreeState {
  tree: TreeNode[];
  trash: TreeNode[];
  recentIds: string[];
  relationships: Relationship[];
  nodeTypeSchemas: NodeTypeSchema[];
  connectorTypes: ConnectorType[];
  applicationAttributes: AttributeDefinition[];
  selectedId: string | null;
  searchQuery: string;
  dataVersion: number;
  lastModified: string;
  loaded: boolean;
  darkMode: boolean;
  tagFilter: string | null;
  viewMode: 'tree' | 'tags' | 'recent' | 'trash' | 'templates' | 'timeline' | 'schemas' | 'connectors' | 'appattrs';

  // Actions
  loadTree: (data: LinkerData) => void;
  replaceTree: (data: LinkerData) => void;
  mergeTree: (data: LinkerData) => void;
  addLink: (parentId: string | null, link: TreeNode) => void;
  addGroup: (parentId: string | null, group: TreeNode) => void;
  updateNode: (id: string, updates: Partial<TreeNode>) => void;
  deleteNode: (id: string) => void;
  moveNode: (nodeId: string, targetParentId: string | null, targetIndex: number) => void;
  setSelectedId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  toggleExpanded: (id: string) => void;
  // New actions
  togglePin: (id: string) => void;
  duplicateNode: (id: string) => void;
  softDelete: (id: string) => void;
  restoreFromTrash: (id: string) => void;
  emptyTrash: () => void;
  sortChildren: (parentId: string | null, by: 'name' | 'date' | 'type') => void;
  trackRecent: (id: string) => void;
  setDarkMode: (dark: boolean) => void;
  setTagFilter: (tag: string | null) => void;
  setViewMode: (mode: TreeState['viewMode']) => void;
  // Diagram / relationship actions
  addRelationship: (sourceId: string, targetId: string, label?: string) => void;
  removeRelationship: (relationshipId: string) => void;
  getRelationshipsFor: (nodeId: string) => Relationship[];
  addNodeToDiagram: (diagramId: string, nodeId: string, x: number, y: number) => void;
  removeNodeFromDiagram: (diagramId: string, nodeId: string) => void;
  updateDiagramNodePosition: (diagramId: string, nodeId: string, x: number, y: number) => void;
  updateDiagramNodeSize: (diagramId: string, nodeId: string, r: number) => void;
  updateDiagramNodeOval: (diagramId: string, nodeId: string, rx: number, ry: number) => void;
  setRelationshipPorts: (relId: string, sourceAngle?: number, targetAngle?: number) => void;
  // Schema & connector type actions
  setNodeTypeSchemas: (schemas: NodeTypeSchema[]) => void;
  upsertNodeTypeSchema: (schema: NodeTypeSchema) => void;
  setConnectorTypes: (types: ConnectorType[]) => void;
  addConnectorType: (ct: ConnectorType) => void;
  updateConnectorType: (id: string, updates: Partial<Omit<ConnectorType, 'id'>>) => void;
  removeConnectorType: (id: string) => void;
  // Application attribute actions
  setApplicationAttributes: (attrs: AttributeDefinition[]) => void;
  addApplicationAttribute: (attr: AttributeDefinition) => void;
  updateApplicationAttribute: (id: string, updates: Partial<AttributeDefinition>) => void;
  removeApplicationAttribute: (id: string) => void;
  // Attribute value actions
  setNodeAttribute: (nodeId: string, attrId: string, value: string | number | boolean) => void;
  removeNodeAttribute: (nodeId: string, attrId: string) => void;
  setRelationshipAttribute: (relId: string, attrId: string, value: string | number | boolean) => void;
  setRelationshipConnectorType: (relId: string, connectorTypeId: string | undefined) => void;
}

let saveTimeout: ReturnType<typeof setTimeout> | null = null;

function debouncedSave(state: TreeState) {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    const data: LinkerData = {
      version: state.dataVersion,
      lastModified: new Date().toISOString(),
      tree: state.tree,
      trash: state.trash,
      recentIds: state.recentIds,
      darkMode: state.darkMode,
      relationships: state.relationships,
      nodeTypeSchemas: state.nodeTypeSchemas,
      connectorTypes: state.connectorTypes,
    };
    window.linkerAPI?.saveData(data);
  }, 300);
}

export const useTreeStore = create<TreeState>((set, get) => ({
  tree: [],
  trash: [],
  recentIds: [],
  relationships: [],
  nodeTypeSchemas: [],
  connectorTypes: [],
  selectedId: null,
  searchQuery: '',
  dataVersion: 1,
  lastModified: '',
  loaded: false,
  darkMode: false,
  tagFilter: null,
  viewMode: 'tree',

  loadTree: (data) =>
    set({
      tree: data.tree,
      trash: data.trash ?? [],
      recentIds: data.recentIds ?? [],
      relationships: data.relationships ?? [],
      nodeTypeSchemas: data.nodeTypeSchemas ?? [],
      connectorTypes: data.connectorTypes ?? [],
      darkMode: data.darkMode ?? false,
      dataVersion: data.version,
      lastModified: data.lastModified,
      loaded: true,
    }),

  replaceTree: (data) => {
    set({
      tree: data.tree,
      trash: data.trash ?? [],
      recentIds: data.recentIds ?? [],
      relationships: data.relationships ?? [],
      nodeTypeSchemas: data.nodeTypeSchemas ?? [],
      connectorTypes: data.connectorTypes ?? [],
      dataVersion: data.version,
      lastModified: data.lastModified,
      selectedId: null,
      searchQuery: '',
    });
    debouncedSave(get());
  },

  mergeTree: (data) => {
    set((state) => ({
      tree: [...state.tree, ...data.tree],
      lastModified: new Date().toISOString(),
    }));
    debouncedSave(get());
  },

  addLink: (parentId, link) => {
    set((state) => ({
      tree: insertNode(state.tree, parentId, link),
      selectedId: link.id,
    }));
    debouncedSave(get());
  },

  addGroup: (parentId, group) => {
    set((state) => ({
      tree: insertNode(state.tree, parentId, group),
    }));
    debouncedSave(get());
  },

  updateNode: (id, updates) => {
    set((state) => ({
      tree: updateNode(state.tree, id, updates),
    }));
    debouncedSave(get());
  },

  deleteNode: (id) => {
    set((state) => ({
      tree: removeNode(state.tree, id),
      selectedId: state.selectedId === id ? null : state.selectedId,
    }));
    debouncedSave(get());
  },

  moveNode: (nodeId, targetParentId, targetIndex) => {
    set((state) => ({
      tree: moveNode(state.tree, nodeId, targetParentId, targetIndex),
    }));
    debouncedSave(get());
  },

  setSelectedId: (id) => set({ selectedId: id }),

  setSearchQuery: (query) => set({ searchQuery: query }),

  toggleExpanded: (id) => {
    set((state) => ({
      tree: updateNode(state.tree, id, {
        expanded: !(findNode(state.tree, id)?.expanded ?? false),
      }),
    }));
    debouncedSave(get());
  },

  togglePin: (id) => {
    const node = findNode(get().tree, id);
    if (!node) return;
    set((state) => ({
      tree: updateNode(state.tree, id, { pinned: !node.pinned }),
    }));
    debouncedSave(get());
  },

  duplicateNode: (id) => {
    const node = findNodeById(get().tree, id);
    if (!node) return;
    const { parent } = findParentHelper(get().tree, id);
    const parentId = parent?.id ?? null;
    const cloned = deepCloneNode(node);
    cloned.name = `${cloned.name} (copy)`;
    set((state) => ({
      tree: insertNode(state.tree, parentId, cloned),
      selectedId: cloned.id,
    }));
    debouncedSave(get());
  },

  softDelete: (id) => {
    const node = findNodeById(get().tree, id);
    if (!node) return;
    const deleted = { ...node, deletedAt: new Date().toISOString() };
    set((state) => ({
      tree: removeNode(state.tree, id),
      trash: [...state.trash, deleted],
      selectedId: state.selectedId === id ? null : state.selectedId,
    }));
    debouncedSave(get());
  },

  restoreFromTrash: (id) => {
    const node = get().trash.find((n) => n.id === id);
    if (!node) return;
    const restored = { ...node };
    delete restored.deletedAt;
    set((state) => ({
      trash: state.trash.filter((n) => n.id !== id),
      tree: [...state.tree, restored],
    }));
    debouncedSave(get());
  },

  emptyTrash: () => {
    set({ trash: [] });
    debouncedSave(get());
  },

  sortChildren: (parentId, by) => {
    const sortFn = (a: TreeNode, b: TreeNode) => {
      if (by === 'name') return a.name.localeCompare(b.name);
      if (by === 'date') return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      // by type: groups first, then apps, then wiki, then links
      const order: Record<string, number> = { group: 0, application: 1, sub_application: 2, wiki: 3, link: 4, diagram: 5 };
      return (order[a.type] ?? 2) - (order[b.type] ?? 2);
    };
    set((state) => {
      if (parentId === null) {
        return { tree: [...state.tree].sort(sortFn) };
      }
      return {
        tree: updateNode(state.tree, parentId, {
          children: [...(findNode(state.tree, parentId)?.children ?? [])].sort(sortFn),
        }),
      };
    });
    debouncedSave(get());
  },

  trackRecent: (id) => {
    set((state) => {
      const filtered = state.recentIds.filter((rid) => rid !== id);
      return { recentIds: [id, ...filtered].slice(0, 15) };
    });
    debouncedSave(get());
  },

  setDarkMode: (dark) => {
    set({ darkMode: dark });
    debouncedSave(get());
  },

  setTagFilter: (tag) => set({ tagFilter: tag }),

  setViewMode: (mode) => set({ viewMode: mode }),

  // --- Diagram / relationship actions ---

  addRelationship: (sourceId, targetId, label) => {
    if (sourceId === targetId) return;
    const rel: Relationship = {
      id: crypto.randomUUID(),
      sourceId,
      targetId,
      label,
      createdAt: new Date().toISOString(),
    };
    set((state) => ({ relationships: [...state.relationships, rel] }));
    debouncedSave(get());
  },

  removeRelationship: (relationshipId) => {
    set((state) => ({
      relationships: state.relationships.filter((r) => r.id !== relationshipId),
    }));
    debouncedSave(get());
  },

  getRelationshipsFor: (nodeId) => {
    return get().relationships.filter(
      (r) => r.sourceId === nodeId || r.targetId === nodeId,
    );
  },

  addNodeToDiagram: (diagramId, nodeId, x, y) => {
    set((state) => {
      return {
        tree: updateNode(state.tree, diagramId, {
          diagramNodes: [
            ...(findNode(state.tree, diagramId)?.diagramNodes ?? []).filter((dn) => dn.nodeId !== nodeId),
            { nodeId, x, y },
          ],
        }),
      };
    });
    debouncedSave(get());
  },

  removeNodeFromDiagram: (diagramId, nodeId) => {
    set((state) => {
      return {
        tree: updateNode(state.tree, diagramId, {
          diagramNodes: (findNode(state.tree, diagramId)?.diagramNodes ?? []).filter(
            (dn) => dn.nodeId !== nodeId,
          ),
        }),
      };
    });
    debouncedSave(get());
  },

  updateDiagramNodePosition: (diagramId, nodeId, x, y) => {
    set((state) => {
      const diagram = findNode(state.tree, diagramId);
      if (!diagram) return state;
      return {
        tree: updateNode(state.tree, diagramId, {
          diagramNodes: (diagram.diagramNodes ?? []).map((dn) =>
            dn.nodeId === nodeId ? { ...dn, x, y } : dn,
          ),
        }),
      };
    });
    debouncedSave(get());
  },

  updateDiagramNodeSize: (diagramId, nodeId, r) => {
    set((state) => {
      const diagram = findNode(state.tree, diagramId);
      if (!diagram) return state;
      return {
        tree: updateNode(state.tree, diagramId, {
          diagramNodes: (diagram.diagramNodes ?? []).map((dn) =>
            dn.nodeId === nodeId ? { ...dn, r } : dn,
          ),
        }),
      };
    });
    debouncedSave(get());
  },

  updateDiagramNodeOval: (diagramId, nodeId, rx, ry) => {
    set((state) => {
      const diagram = findNode(state.tree, diagramId);
      if (!diagram) return state;
      return {
        tree: updateNode(state.tree, diagramId, {
          diagramNodes: (diagram.diagramNodes ?? []).map((dn) =>
            dn.nodeId === nodeId ? { ...dn, rx, ry } : dn,
          ),
        }),
      };
    });
    debouncedSave(get());
  },

  setRelationshipPorts: (relId, sourceAngle, targetAngle) => {
    set((state) => ({
      relationships: state.relationships.map((r) =>
        r.id === relId ? { ...r, sourceAngle, targetAngle } : r,
      ),
    }));
    debouncedSave(get());
  },

  // --- Schema & connector type actions ---

  setNodeTypeSchemas: (schemas) => {
    set({ nodeTypeSchemas: schemas });
    debouncedSave(get());
  },

  upsertNodeTypeSchema: (schema) => {
    set((state) => {
      const idx = state.nodeTypeSchemas.findIndex((s) => s.nodeType === schema.nodeType);
      const next = [...state.nodeTypeSchemas];
      if (idx >= 0) next[idx] = schema;
      else next.push(schema);
      return { nodeTypeSchemas: next };
    });
    debouncedSave(get());
  },

  setConnectorTypes: (types) => {
    set({ connectorTypes: types });
    debouncedSave(get());
  },

  addConnectorType: (ct) => {
    set((state) => ({ connectorTypes: [...state.connectorTypes, ct] }));
    debouncedSave(get());
  },

  updateConnectorType: (id, updates) => {
    set((state) => ({
      connectorTypes: state.connectorTypes.map((ct) =>
        ct.id === id ? { ...ct, ...updates } : ct,
      ),
    }));
    debouncedSave(get());
  },

  removeConnectorType: (id) => {
    set((state) => ({
      connectorTypes: state.connectorTypes.filter((ct) => ct.id !== id),
    }));
    debouncedSave(get());
  },

  

  // --- Application attribute actions ---

  setApplicationAttributes: (attrs) => {
    set({ applicationAttributes: attrs });
    debouncedSave(get());
  },

  addApplicationAttribute: (attr) => {
    set((state) => ({ applicationAttributes: [...state.applicationAttributes, attr] }));
    debouncedSave(get());
  },

  updateApplicationAttribute: (id, updates) => {
    set((state) => ({
      applicationAttributes: state.applicationAttributes.map((a) =>
        a.id === id ? { ...a, ...updates } : a,
      ),
    }));
    debouncedSave(get());
  },

  removeApplicationAttribute: (id) => {
    set((state) => ({
      applicationAttributes: state.applicationAttributes.filter((a) => a.id !== id),
    }));
    debouncedSave(get());
  },
  // --- Attribute value actions ---

  setNodeAttribute: (nodeId, attrId, value) => {
    const node = findNode(get().tree, nodeId);
    if (!node) return;
    const attrs = { ...(node.attributes ?? {}), [attrId]: value };
    set((state) => ({ tree: updateNode(state.tree, nodeId, { attributes: attrs }) }));
    debouncedSave(get());
  },

  removeNodeAttribute: (nodeId, attrId) => {
    const node = findNode(get().tree, nodeId);
    if (!node) return;
    const attrs = { ...(node.attributes ?? {}) };
    delete attrs[attrId];
    set((state) => ({ tree: updateNode(state.tree, nodeId, { attributes: attrs }) }));
    debouncedSave(get());
  },

  setRelationshipAttribute: (relId, attrId, value) => {
    set((state) => ({
      relationships: state.relationships.map((r) =>
        r.id === relId ? { ...r, attributes: { ...(r.attributes ?? {}), [attrId]: value } } : r,
      ),
    }));
    debouncedSave(get());
  },

  setRelationshipConnectorType: (relId, connectorTypeId) => {
    set((state) => ({
      relationships: state.relationships.map((r) =>
        r.id === relId ? { ...r, connectorTypeId } : r,
      ),
    }));
    debouncedSave(get());
  },
}));

function findNode(tree: TreeNode[], id: string): TreeNode | undefined {
  for (const node of tree) {
    if (node.id === id) return node;
    if (node.children) {
      const found = findNode(node.children, id);
      if (found) return found;
    }
  }
  return undefined;
}

function findParentHelper(tree: TreeNode[], id: string): { parent: TreeNode | null } {
  for (const node of tree) {
    if (node.children) {
      if (node.children.some((c) => c.id === id)) return { parent: node };
      const result = findParentHelper(node.children, id);
      if (result.parent) return result;
    }
  }
  return { parent: null };
}
