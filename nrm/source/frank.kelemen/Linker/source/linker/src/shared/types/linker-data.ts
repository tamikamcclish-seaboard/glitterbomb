export interface TreeNode {
  id: string;
  type: 'group' | 'link' | 'wiki' | 'diagram' | 'application' | 'sub_application';
  name: string;
  expanded?: boolean;
  children?: TreeNode[];
  linkType?: 'web' | 'local' | 'onedrive';
  url?: string;
  tags?: string;
  notes?: string;
  content?: string;
  pinned?: boolean;
  deletedAt?: string;
  template?: boolean;
  /** Diagram-only: positioned nodes visible in the diagram */
  diagramNodes?: DiagramNode[];
  /** Custom attribute values keyed by attribute definition id */
  attributes?: Record<string, string | number | boolean>;
  createdAt: string;
  updatedAt: string;
}

/** A positioned node inside a diagram visualization */
export interface DiagramNode {
  nodeId: string;
  x: number;
  y: number;
  /** Radius of the circle — defaults to 42 if not set */
  r?: number;
  /** Horizontal radius for oval shapes — defaults to r */
  rx?: number;
  /** Vertical radius for oval shapes — defaults to r */
  ry?: number;
}

/** Definition of a single custom attribute field */
export interface AttributeDefinition {
  id: string;
  name: string;
  type: 'text' | 'number' | 'date' | 'boolean' | 'select';
  options?: string[];
  required?: boolean;
}

/** Schema defining which custom attributes exist for a given node type */
export interface NodeTypeSchema {
  nodeType: string;
  attributes: AttributeDefinition[];
}

/** A connector type with its own custom attribute definitions */
export interface ConnectorType {
  id: string;
  name: string;
  attributes: AttributeDefinition[];
}

/** A relationship (edge) between two tree nodes */
export interface Relationship {
  id: string;
  sourceId: string;
  targetId: string;
  label?: string;
  connectorTypeId?: string;
  /** Custom attribute values keyed by attribute definition id */
  attributes?: Record<string, string | number | boolean>;
  /** Angle in degrees where the line attaches to the source node (0 = right) */
  sourceAngle?: number;
  /** Angle in degrees where the line attaches to the target node (0 = right) */
  targetAngle?: number;
  createdAt: string;
}

export interface LinkerData {
  version: number;
  lastModified: string;
  tree: TreeNode[];
  trash?: TreeNode[];
  recentIds?: string[];
  darkMode?: boolean;
  /** Centralized list of relationships used by all diagrams */
  relationships?: Relationship[];
  /** Attribute schemas per node type */
  nodeTypeSchemas?: NodeTypeSchema[];
  /** Connector type definitions */
  connectorTypes?: ConnectorType[];
  /** Shared attribute definitions for all applications */
  applicationAttributes?: AttributeDefinition[];
}
