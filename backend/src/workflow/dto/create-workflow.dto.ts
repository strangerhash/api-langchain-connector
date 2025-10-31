export class CreateWorkflowDto {
  name: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface WorkflowNode {
  id: string;
  type: 'api' | 'condition' | 'transform';
  apiProviderId?: string;
  endpointPath?: string;
  endpointMethod?: string;
  position: { x: number; y: number };
  config?: any;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  data?: any;
}

