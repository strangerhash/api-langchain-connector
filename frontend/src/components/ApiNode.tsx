import { Handle, Position } from 'reactflow';
import './CustomNode.css';

interface ApiNodeData {
  label: string;
  providerId?: string;
  providerName?: string;
  endpointPath?: string;
  endpointMethod?: string;
  endpoint?: any;
}

interface ApiNodeProps {
  data: ApiNodeData;
}

function ApiNode({ data }: ApiNodeProps) {
  const methodColor: Record<string, string> = {
    GET: '#10b981',
    POST: '#3b82f6',
    PUT: '#f59e0b',
    DELETE: '#ef4444',
    PATCH: '#8b5cf6',
  };

  const method = data.endpointMethod || 'GET';
  const color = methodColor[method] || '#666';

  return (
    <div className="custom-node api-node">
      <Handle type="target" position={Position.Top} />
      <div className="node-header" style={{ background: color }}>
        <span className="method-badge">{method}</span>
        <span className="node-label">{data.label || 'API Call'}</span>
      </div>
      <div className="node-body">
        {data.providerName && (
          <div className="node-info">
            <strong>Provider:</strong> {data.providerName}
          </div>
        )}
        {data.endpointPath && (
          <div className="node-info">
            <strong>Path:</strong> {data.endpointPath}
          </div>
        )}
        {data.endpoint?.summary && (
          <div className="node-info summary">{data.endpoint.summary}</div>
        )}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

export default ApiNode;

