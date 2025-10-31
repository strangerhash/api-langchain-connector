import { useState, useEffect } from 'react';
import { FolderOpen, Play, Trash2, ExternalLink, Clock, Loader2 } from 'lucide-react';
import { workflowService } from '../services/api';
import { Workflow } from '../types';
import './WorkflowList.css';

interface WorkflowListProps {
  onSelectWorkflow: (workflow: Workflow | null) => void;
  selectedWorkflowId: string | null;
}

function WorkflowList({ onSelectWorkflow, selectedWorkflowId }: WorkflowListProps) {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    setLoading(true);
    try {
      const data = await workflowService.getAll();
      setWorkflows(data);
    } catch (error) {
      console.error('Failed to load workflows:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this workflow?')) return;

    try {
      await workflowService.delete(id);
      await loadWorkflows();
      if (selectedWorkflowId === id) {
        onSelectWorkflow(null);
      }
    } catch (error) {
      console.error('Failed to delete workflow:', error);
      alert('Failed to delete workflow');
    }
  };

  const handleExecute = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    // This will trigger execution from parent
    alert(`Workflow execution triggered for ${id}`);
  };

  if (loading) {
    return (
      <div className="workflow-list-loading">
        <Loader2 size={24} className="spinning" />
        <p>Loading workflows...</p>
      </div>
    );
  }

  return (
    <div className="workflow-list">
      <div className="workflow-list-header">
        <FolderOpen size={20} />
        <h3>Saved Workflows</h3>
        <button onClick={loadWorkflows} className="refresh-btn" title="Refresh">
          ↻
        </button>
      </div>

      <div className="workflow-list-content">
        {workflows.length === 0 ? (
          <div className="workflow-list-empty">
            <FolderOpen size={48} />
            <p>No workflows saved yet</p>
            <span>Create and save workflows to see them here</span>
          </div>
        ) : (
          workflows.map((workflow) => (
            <div
              key={workflow.id}
              className={`workflow-item ${selectedWorkflowId === workflow.id ? 'selected' : ''}`}
              onClick={() => onSelectWorkflow(workflow)}
            >
              <div className="workflow-item-header">
                <div className="workflow-item-title">
                  <FolderOpen size={16} />
                  <span>{workflow.name}</span>
                </div>
                <div className="workflow-item-actions">
                  <button
                    className="action-btn execute-btn"
                    onClick={(e) => handleExecute(workflow.id, e)}
                    title="Execute"
                  >
                    <Play size={14} />
                  </button>
                  <button
                    className="action-btn delete-btn"
                    onClick={(e) => handleDelete(workflow.id, e)}
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="workflow-item-info">
                <div className="workflow-meta">
                  <Clock size={12} />
                  <span>{new Date(workflow.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="workflow-stats">
                  <span>{workflow.nodes?.length || 0} nodes</span>
                  <span>•</span>
                  <span>{workflow.edges?.length || 0} connections</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default WorkflowList;

