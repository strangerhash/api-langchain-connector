import { WorkflowNode, WorkflowEdge } from '../dto/create-workflow.dto';

export interface Workflow {
  id: string;
  name: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  createdAt: Date;
  updatedAt: Date;
}

