import { Handle, Position } from 'reactflow';
import './CustomNode.css';

interface TransformNodeData {
  label: string;
}

interface TransformNodeProps {
  data: TransformNodeData;
}

function TransformNode({ data }: TransformNodeProps) {
  return (
    <div className="custom-node transform-node">
      <Handle type="target" position={Position.Top} />
      <div className="node-header" style={{ background: '#8b5cf6' }}>
        <span className="node-label">{data.label || 'Transform Data'}</span>
      </div>
      <div className="node-body">
        <div className="node-info">Transforms input data</div>
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

export default TransformNode;

