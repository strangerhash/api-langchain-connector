export interface ApiProvider {
  id: string;
  name: string;
  swaggerJson: any;
  createdAt: string;
  endpoints: ApiEndpoint[];
}

export interface ApiEndpoint {
  path: string;
  method: string;
  operationId?: string;
  summary?: string;
  description?: string;
  parameters?: any[];
  requestBody?: any;
  responses?: any;
}

export interface Workflow {
  id: string;
  name: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  createdAt: string;
  updatedAt: string;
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

export interface CreateWorkflowDto {
  name: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

