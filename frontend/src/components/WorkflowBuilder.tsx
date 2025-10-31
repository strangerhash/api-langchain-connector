import { useState, useCallback, useEffect } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  MarkerType,
  NodeMouseHandler,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Play, Save, Plus, X, Loader2 } from 'lucide-react';
import { workflowService, apiProviderService } from '../services/api';
import { ApiProvider, WorkflowNode, WorkflowEdge, Workflow } from '../types';
import './WorkflowBuilder.css';
import ApiNode from '../components/ApiNode';
import TransformNode from '../components/TransformNode';
import WorkflowList from './WorkflowList';
import ApiNodeConfigPanel from './ApiNodeConfigPanel';

interface WorkflowBuilderProps {
  selectedProvider?: ApiProvider | null;
}

const nodeTypes = {
  api: ApiNode,
  transform: TransformNode,
};

function WorkflowBuilder({ selectedProvider: _selectedProvider }: WorkflowBuilderProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [workflowName, setWorkflowName] = useState('My Workflow');
  const [providers, setProviders] = useState<ApiProvider[]>([]);
  const [executing, setExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [currentWorkflowId, setCurrentWorkflowId] = useState<string | null>(null);
  const [smartGoal, setSmartGoal] = useState('');
  const [showSmartExecutor, setShowSmartExecutor] = useState(false);
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
  const [configNode, setConfigNode] = useState<Node | null>(null);
  const [showApiSelector, setShowApiSelector] = useState(false);

  useEffect(() => {
    loadProviders();
  }, []);

  useEffect(() => {
    if (selectedWorkflow) {
      // Load workflow nodes and edges
      const workflowNodes: Node[] = selectedWorkflow.nodes.map((node) => ({
        id: node.id,
        type: node.type || 'api',
        position: node.position,
        data: {
          label: `${node.endpointMethod || ''} ${node.endpointPath || node.type}`,
          providerId: node.apiProviderId,
          endpointPath: node.endpointPath,
          endpointMethod: node.endpointMethod,
          config: node.config || {},
        },
      }));

      const workflowEdges: Edge[] = selectedWorkflow.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle,
        targetHandle: edge.targetHandle,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: { strokeWidth: 2 },
        data: edge.data || {},
      }));

      setNodes(workflowNodes);
      setEdges(workflowEdges);
      setWorkflowName(selectedWorkflow.name);
      setCurrentWorkflowId(selectedWorkflow.id);
    }
  }, [selectedWorkflow]);

  const loadProviders = async () => {
    try {
      const data = await apiProviderService.getAll();
      setProviders(data);
    } catch (error) {
      console.error('Failed to load providers:', error);
    }
  };

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            markerEnd: { type: MarkerType.ArrowClosed },
            style: { strokeWidth: 2 },
          },
          eds,
        ),
      );
    },
    [setEdges],
  );

  const handleNodeClick: NodeMouseHandler = useCallback(
    (_event, node) => {
      if (node.type === 'api') {
        setConfigNode(node);
      }
    },
    [],
  );

  const addApiNode = () => {
    setShowApiSelector(true);
  };

  const handleAddApiNode = (provider: ApiProvider, endpoint: any) => {
    const newNode: Node = {
      id: `api-${Date.now()}`,
      type: 'api',
      position: {
        x: Math.random() * 400 + 100,
        y: Math.random() * 400 + 100,
      },
      data: {
        label: `${endpoint.method} ${endpoint.path}`,
        providerId: provider.id,
        providerName: provider.name,
        endpointPath: endpoint.path,
        endpointMethod: endpoint.method,
        endpoint: endpoint,
      },
    };

    setNodes((nds) => [...nds, newNode]);
    setConfigNode(newNode);
    setShowApiSelector(false);
  };

  const addTransformNode = () => {
    const newNode: Node = {
      id: `transform-${Date.now()}`,
      type: 'transform',
      position: {
        x: Math.random() * 400 + 100,
        y: Math.random() * 400 + 100,
      },
      data: {
        label: 'Transform Data',
      },
    };

    setNodes((nds) => [...nds, newNode]);
  };

  // Node deletion is handled by ReactFlow's built-in delete functionality
  // Keeping this function for potential future use
  // const deleteNode = (nodeId: string) => {
  //   setNodes((nds) => nds.filter((node) => node.id !== nodeId));
  //   setEdges((eds) => eds.filter((edge) => edge.source !== nodeId && edge.target !== nodeId));
  // };

  const handleSaveNodeConfig = (nodeId: string, config: any) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === nodeId) {
          return {
            ...node,
            data: {
              ...node.data,
              ...config,
              endpoint: config.endpoint,
            },
          };
        }
        return node;
      }),
    );
    setConfigNode(null);
  };

  const saveWorkflow = async () => {
    if (nodes.length === 0) {
      alert('Please add at least one node to the workflow');
      return;
    }

    const workflowNodes: WorkflowNode[] = nodes.map((node) => ({
      id: node.id,
      type: (node.type || 'api') as 'api' | 'transform' | 'condition',
      apiProviderId: node.data.providerId,
      endpointPath: node.data.endpointPath,
      endpointMethod: node.data.endpointMethod,
      position: node.position,
      config: node.data.config || {},
    }));

    const workflowEdges: WorkflowEdge[] = edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle || undefined,
      targetHandle: edge.targetHandle || undefined,
      data: edge.data || {},
    }));

    try {
      const workflow = await workflowService.create({
        name: workflowName,
        nodes: workflowNodes,
        edges: workflowEdges,
      });
      setCurrentWorkflowId(workflow.id);
      setSelectedWorkflow(workflow);
      alert('Workflow saved successfully!');
    } catch (error) {
      console.error('Failed to save workflow:', error);
      alert('Failed to save workflow');
    }
  };

  const executeSmartWorkflow = async () => {
    if (!smartGoal.trim()) {
      alert('Please enter a goal for the smart workflow');
      return;
    }

    setExecuting(true);
    setExecutionResult(null);

    try {
      const result = await workflowService.smartExecute(smartGoal, {});
      setExecutionResult({
        smart: true,
        goal: smartGoal,
        ...result,
      });
    } catch (error: any) {
      console.error('Smart execution failed:', error);
      setExecutionResult({
        error: error.response?.data?.message || error.message || 'Smart execution failed',
        details: error.response?.data || {},
      });
    } finally {
      setExecuting(false);
    }
  };

  const executeWorkflow = async () => {
    let workflowId = currentWorkflowId;

    if (!workflowId) {
      if (nodes.length === 0) {
        alert('Please add at least one node to the workflow');
        return;
      }

      try {
        await saveWorkflow();
        await new Promise((resolve) => setTimeout(resolve, 500));
        workflowId = currentWorkflowId;

        if (!workflowId) {
          const workflows = await workflowService.getAll();
          if (workflows.length > 0) {
            const latest = workflows[workflows.length - 1];
            if (latest.name === workflowName) {
              workflowId = latest.id;
              setCurrentWorkflowId(workflowId);
            }
          }
        }
      } catch (error) {
        console.error('Failed to save workflow:', error);
        alert('Failed to save workflow');
        return;
      }
    }

    if (!workflowId) {
      alert('Please save the workflow first');
      return;
    }

    setExecuting(true);
    setExecutionResult(null);

    try {
      const result = await workflowService.execute(workflowId, {});
      setExecutionResult(result);
    } catch (error: any) {
      console.error('Execution failed:', error);
      setExecutionResult({
        error: error.response?.data?.message || error.message || 'Execution failed',
        details: error.response?.data || {},
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleWorkflowSelect = (workflow: Workflow | null) => {
    if (!workflow) {
      // Clear workflow
      setNodes([]);
      setEdges([]);
      setWorkflowName('My Workflow');
      setCurrentWorkflowId(null);
      setSelectedWorkflow(null);
    } else {
      setSelectedWorkflow(workflow);
    }
  };

  return (
    <div className="workflow-builder">
      <div className="workflow-toolbar">
        <input
          type="text"
          value={workflowName}
          onChange={(e) => setWorkflowName(e.target.value)}
          className="workflow-name-input"
          placeholder="Workflow name"
        />
        <div className="toolbar-actions">
          <button className="toolbar-button" onClick={addApiNode} title="Add API Node">
            <Plus size={18} />
            Add API
          </button>
          <button className="toolbar-button" onClick={addTransformNode} title="Add Transform Node">
            <Plus size={18} />
            Add Transform
          </button>
          <button className="toolbar-button save" onClick={saveWorkflow} title="Save Workflow">
            <Save size={18} />
            Save
          </button>
          <button
            className="toolbar-button execute"
            onClick={executeWorkflow}
            disabled={executing}
            title="Execute Workflow"
          >
            {executing ? <Loader2 size={18} className="spinning" /> : <Play size={18} />}
            {executing ? 'Executing...' : 'Execute'}
          </button>
          <button
            className="toolbar-button"
            onClick={() => setShowSmartExecutor(!showSmartExecutor)}
            title="Smart AI Workflow"
            style={{ background: '#8b5cf6', color: 'white', borderColor: '#8b5cf6' }}
          >
            🤖 Smart AI
          </button>
        </div>
      </div>

      {showSmartExecutor && (
        <div className="smart-executor-panel">
          <div className="smart-executor-header">
            <h3>🤖 AI-Powered Smart Workflow</h3>
            <button className="close-button" onClick={() => setShowSmartExecutor(false)}>
              <X size={18} />
            </button>
          </div>
          <div className="smart-executor-content">
            <p>Describe what you want to accomplish, and AI will automatically chain the right APIs:</p>
            <textarea
              value={smartGoal}
              onChange={(e) => setSmartGoal(e.target.value)}
              placeholder="e.g., Get all users and then get their posts"
              className="smart-goal-input"
            />
            <button
              className="toolbar-button execute"
              onClick={executeSmartWorkflow}
              disabled={executing || !smartGoal.trim()}
            >
              <Play size={18} />
              {executing ? 'AI Thinking...' : 'Execute Smart Workflow'}
            </button>
          </div>
        </div>
      )}

      <div className="workflow-content">
        <WorkflowList
          onSelectWorkflow={handleWorkflowSelect}
          selectedWorkflowId={currentWorkflowId}
        />

        <div className="react-flow-container">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={handleNodeClick}
            nodeTypes={nodeTypes}
            fitView
          >
            <Background />
            <Controls />
          </ReactFlow>
        </div>

        {configNode && (
          <ApiNodeConfigPanel
            node={configNode}
            providers={providers}
            onClose={() => setConfigNode(null)}
            onSave={handleSaveNodeConfig}
          />
        )}

        {executionResult && (
          <div className="execution-result">
            <div className="result-header">
              <h3>Execution Result</h3>
              <button className="close-button" onClick={() => setExecutionResult(null)}>
                <X size={18} />
              </button>
            </div>
            <pre className="result-content">
              {JSON.stringify(executionResult, null, 2)}
            </pre>
          </div>
        )}
      </div>

      {/* API Selector Modal */}
      {showApiSelector && (
        <div className="api-selector-modal" onClick={() => setShowApiSelector(false)}>
          <div className="api-selector-content" onClick={(e) => e.stopPropagation()}>
            <div className="api-selector-header">
              <h3>Select API Endpoint</h3>
              <button className="close-button" onClick={() => setShowApiSelector(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="api-selector-list">
              {providers.length === 0 ? (
                <p>No API providers available. Please upload Swagger files first.</p>
              ) : (
                providers.map((provider) => (
                  <div key={provider.id} className="api-provider-group">
                    <h4>{provider.name}</h4>
                    <div className="api-endpoints-grid">
                      {provider.endpoints?.map((endpoint, idx) => (
                        <button
                          key={idx}
                          className="api-endpoint-btn"
                          onClick={() => handleAddApiNode(provider, endpoint)}
                        >
                          <span className={`method-badge ${endpoint.method.toLowerCase()}`}>
                            {endpoint.method}
                          </span>
                          <span className="endpoint-path">{endpoint.path}</span>
                          {endpoint.summary && (
                            <span className="endpoint-summary">{endpoint.summary}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WorkflowBuilder;
