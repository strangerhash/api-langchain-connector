import { Injectable, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { Workflow } from './entities/workflow.entity';
import { CreateWorkflowDto } from './dto/create-workflow.dto';
import { LangchainService } from '../langchain/langchain.service';
import { ApiProviderService } from '../api-provider/api-provider.service';

@Injectable()
export class WorkflowService {
  private workflows: Map<string, Workflow> = new Map();

  constructor(
    private readonly langchainService: LangchainService,
    private readonly apiProviderService: ApiProviderService,
  ) {}

  create(createDto: CreateWorkflowDto): Workflow {
    const id = uuidv4();
    const workflow: Workflow = {
      id,
      name: createDto.name,
      nodes: createDto.nodes,
      edges: createDto.edges,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.workflows.set(id, workflow);
    return workflow;
  }

  findAll(): Workflow[] {
    return Array.from(this.workflows.values());
  }

  findOne(id: string): Workflow | undefined {
    return this.workflows.get(id);
  }

  async execute(id: string, inputs: Record<string, any> = {}): Promise<any> {
    const workflow = this.workflows.get(id);
    if (!workflow) {
      throw new NotFoundException(`Workflow with ID ${id} not found`);
    }

    // Build execution graph from nodes and edges
    const executionOrder = this.buildExecutionOrder(workflow);
    const context: Record<string, any> = { ...inputs };

    // Execute nodes in order
    for (const nodeId of executionOrder) {
      const node = workflow.nodes.find((n) => n.id === nodeId);
      if (!node) continue;

      if (node.type === 'api') {
        const result = await this.executeApiNode(node, context);
        context[node.id] = result;
      } else if (node.type === 'transform') {
        const result = await this.executeTransformNode(node, context);
        context[node.id] = result;
      } else if (node.type === 'condition') {
        const result = await this.executeConditionNode(node, context);
        context[node.id] = result;
      }
    }

    return {
      workflowId: id,
      workflowName: workflow.name,
      results: context,
      executionTime: new Date().toISOString(),
    };
  }

  private buildExecutionOrder(workflow: Workflow): string[] {
    // Topological sort to determine execution order
    const inDegree: Map<string, number> = new Map();
    const graph: Map<string, string[]> = new Map();

    workflow.nodes.forEach((node) => {
      inDegree.set(node.id, 0);
      graph.set(node.id, []);
    });

    workflow.edges.forEach((edge) => {
      const current = inDegree.get(edge.target) || 0;
      inDegree.set(edge.target, current + 1);
      
      const neighbors = graph.get(edge.source) || [];
      neighbors.push(edge.target);
      graph.set(edge.source, neighbors);
    });

    const queue: string[] = [];
    inDegree.forEach((degree, nodeId) => {
      if (degree === 0) {
        queue.push(nodeId);
      }
    });

    const order: string[] = [];
    while (queue.length > 0) {
      const nodeId = queue.shift()!;
      order.push(nodeId);

      const neighbors = graph.get(nodeId) || [];
      neighbors.forEach((neighbor) => {
        const degree = inDegree.get(neighbor)! - 1;
        inDegree.set(neighbor, degree);
        if (degree === 0) {
          queue.push(neighbor);
        }
      });
    }

    return order;
  }

  private async executeApiNode(
    node: any,
    context: Record<string, any>,
  ): Promise<any> {
    if (!node.apiProviderId || !node.endpointPath || !node.endpointMethod) {
      throw new Error(`Invalid API node configuration: ${node.id}`);
    }

    const provider = this.apiProviderService.findOne(node.apiProviderId);
    if (!provider) {
      throw new NotFoundException(`API provider ${node.apiProviderId} not found`);
    }

    // Use LangChain to execute the API call intelligently
    return await this.langchainService.executeApiCall(
      provider,
      node.endpointPath,
      node.endpointMethod,
      context,
      node.config || {},
    );
  }

  private executeTransformNode(
    node: any,
    context: Record<string, any>,
  ): any {
    // Simple transform: use LLM to transform data
    // For now, just pass through
    return node.config?.transform
      ? this.applyTransform(node.config.transform, context)
      : context;
  }

  private executeConditionNode(
    node: any,
    context: Record<string, any>,
  ): boolean {
    // Evaluate condition based on context
    const condition = node.config?.condition;
    if (!condition) return true;

    // Simple condition evaluation
    try {
      return this.evaluateCondition(condition, context);
    } catch {
      return false;
    }
  }

  private applyTransform(transform: string, context: Record<string, any>): any {
    // Simple transform logic - in production, use LLM
    return context;
  }

  private evaluateCondition(
    condition: string,
    context: Record<string, any>,
  ): boolean {
    // Simple condition evaluation - in production, use LLM
    return true;
  }

  delete(id: string): boolean {
    return this.workflows.delete(id);
  }

  /**
   * Smart execution using LangChain agent
   */
  async smartExecute(
    goal: string,
    context: Record<string, any> = {},
  ): Promise<any> {
    const providers = this.apiProviderService.findAll();
    
    if (providers.length === 0) {
      throw new NotFoundException('No API providers available');
    }

    return await this.langchainService.executeSmartChain(
      goal,
      providers,
      context,
    );
  }
}

