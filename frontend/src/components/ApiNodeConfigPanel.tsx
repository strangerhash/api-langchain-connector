import { useState, useEffect } from 'react';
import { X, Save, FileText, Code, Key } from 'lucide-react';
import { ApiProvider } from '../types';
import './ApiNodeConfigPanel.css';

interface ApiNodeConfigPanelProps {
  node: any;
  providers: ApiProvider[];
  onClose: () => void;
  onSave: (nodeId: string, config: any) => void;
}

function ApiNodeConfigPanel({ node, providers, onClose, onSave }: ApiNodeConfigPanelProps) {
  const [selectedProviderId, setSelectedProviderId] = useState(node?.data?.providerId || '');
  const [selectedEndpoint, setSelectedEndpoint] = useState<any>(node?.data?.endpoint || null);
  const [availableEndpoints, setAvailableEndpoints] = useState<any[]>([]);
  const [parameters, setParameters] = useState<Record<string, any>>({});
  const [requestBody, setRequestBody] = useState<string>('');

  useEffect(() => {
    if (selectedProviderId) {
      const provider = providers.find(p => p.id === selectedProviderId);
      if (provider) {
        setAvailableEndpoints(provider.endpoints || []);
        const endpoint = provider.endpoints.find(
          (e: any) => e.path === node?.data?.endpointPath && e.method === node?.data?.endpointMethod
        ) || provider.endpoints[0];
        setSelectedEndpoint(endpoint);
      }
    }
  }, [selectedProviderId, providers, node]);

  useEffect(() => {
    if (selectedEndpoint) {
      // Initialize parameters from endpoint definition
      const params: Record<string, any> = {};
      if (selectedEndpoint.parameters) {
        selectedEndpoint.parameters.forEach((param: any) => {
          params[param.name] = param.schema?.default || '';
        });
      }
      setParameters(params);

      // Initialize request body
      if (selectedEndpoint.requestBody) {
        setRequestBody(JSON.stringify(selectedEndpoint.requestBody, null, 2));
      }
    }
  }, [selectedEndpoint]);

  const handleSave = () => {
    const config = {
      providerId: selectedProviderId,
      endpoint: selectedEndpoint,
      endpointPath: selectedEndpoint?.path,
      endpointMethod: selectedEndpoint?.method,
      parameters,
      requestBody: requestBody ? (() => {
        try {
          return JSON.parse(requestBody);
        } catch {
          return requestBody;
        }
      })() : null,
    };

    onSave(node.id, config);
    onClose();
  };

  if (!node) return null;

  const selectedProvider = providers.find(p => p.id === selectedProviderId);

  return (
    <div className="api-node-config-panel">
      <div className="panel-header">
        <div className="panel-title">
          <Code size={20} />
          <span>Configure API Node</span>
        </div>
        <button className="close-btn" onClick={onClose}>
          <X size={18} />
        </button>
      </div>

      <div className="panel-content">
        {/* Provider Selection */}
        <div className="config-section">
          <label className="config-label">
            <FileText size={16} />
            API Provider
          </label>
          <select
            value={selectedProviderId}
            onChange={(e) => setSelectedProviderId(e.target.value)}
            className="config-select"
          >
            <option value="">Select a provider</option>
            {providers.map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.name}
              </option>
            ))}
          </select>
        </div>

        {/* Endpoint Selection */}
        {selectedProvider && availableEndpoints.length > 0 && (
          <div className="config-section">
            <label className="config-label">
              <Key size={16} />
              API Endpoint
            </label>
            <select
              value={selectedEndpoint ? `${selectedEndpoint.method} ${selectedEndpoint.path}` : ''}
              onChange={(e) => {
                const endpoint = availableEndpoints.find(
                  (ep) => `${ep.method} ${ep.path}` === e.target.value
                );
                setSelectedEndpoint(endpoint);
              }}
              className="config-select"
            >
              {availableEndpoints.map((endpoint, idx) => (
                <option key={idx} value={`${endpoint.method} ${endpoint.path}`}>
                  {endpoint.method} {endpoint.path}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Endpoint Info */}
        {selectedEndpoint && (
          <>
            {selectedEndpoint.summary && (
              <div className="endpoint-info">
                <strong>Description:</strong>
                <p>{selectedEndpoint.summary}</p>
              </div>
            )}

            {/* Parameters */}
            {selectedEndpoint.parameters && selectedEndpoint.parameters.length > 0 && (
              <div className="config-section">
                <label className="config-label">Parameters</label>
                <div className="parameters-list">
                  {selectedEndpoint.parameters.map((param: any, idx: number) => (
                    <div key={idx} className="parameter-item">
                      <div className="parameter-header">
                        <span className="parameter-name">{param.name}</span>
                        <span className="parameter-type">{param.schema?.type || 'string'}</span>
                        {param.required && <span className="parameter-required">Required</span>}
                      </div>
                      {param.description && (
                        <div className="parameter-desc">{param.description}</div>
                      )}
                      <input
                        type="text"
                        value={parameters[param.name] || ''}
                        onChange={(e) =>
                          setParameters({ ...parameters, [param.name]: e.target.value })
                        }
                        placeholder={`Enter ${param.name}...`}
                        className="parameter-input"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Request Body */}
            {(selectedEndpoint.method === 'POST' ||
              selectedEndpoint.method === 'PUT' ||
              selectedEndpoint.method === 'PATCH') && (
              <div className="config-section">
                <label className="config-label">Request Body (JSON)</label>
                <textarea
                  value={requestBody}
                  onChange={(e) => setRequestBody(e.target.value)}
                  placeholder='{"key": "value"}'
                  className="request-body-input"
                  rows={8}
                />
              </div>
            )}
          </>
        )}

        {/* Save Button */}
        <div className="panel-actions">
          <button className="save-btn" onClick={handleSave} disabled={!selectedProviderId || !selectedEndpoint}>
            <Save size={18} />
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
}

export default ApiNodeConfigPanel;

