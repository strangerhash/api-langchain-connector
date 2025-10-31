import { useState, useEffect } from 'react';
import { Upload, X, Eye, EyeOff } from 'lucide-react';
import { apiProviderService } from '../services/api';
import { ApiProvider } from '../types';
import './ApiProviderList.css';

interface ApiProviderListProps {
  onSelectProvider: (provider: ApiProvider | null) => void;
  selectedProvider: ApiProvider | null;
}

function ApiProviderList({ onSelectProvider, selectedProvider }: ApiProviderListProps) {
  const [providers, setProviders] = useState<ApiProvider[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [viewingJson, setViewingJson] = useState<string | null>(null);

  useEffect(() => {
    loadProviders();
  }, []);

  const loadProviders = async () => {
    setLoading(true);
    try {
      const data = await apiProviderService.getAll();
      setProviders(data);
    } catch (error) {
      console.error('Failed to load providers:', error);
      alert('Failed to load API providers');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      console.warn('No file selected');
      return;
    }

    // Validate file type
    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
      alert('Please select a valid JSON file');
      event.target.value = '';
      return;
    }

    setUploading(true);
    try {
      console.log('Uploading file:', {
        name: file.name,
        size: file.size,
        type: file.type,
      });

      const name = prompt('Enter a name for this API provider:') || file.name.replace(/\.json$/i, '');
      if (!name || !name.trim()) {
        alert('Please provide a valid name for the API provider');
        setUploading(false);
        event.target.value = '';
        return;
      }

      console.log('Uploading with name:', name);
      await apiProviderService.uploadSwagger(file, name.trim());
      await loadProviders();
      alert('Swagger file uploaded successfully!');
    } catch (error: any) {
      console.error('Upload failed:', error);
      let errorMessage = error.response?.data?.message || error.message || 'Failed to upload Swagger file';
      
      // Provide helpful error messages for connection issues
      if (error.code === 'ERR_SOCKET_NOT_CONNECTED' || error.code === 'ERR_NETWORK' || error.code === 'ECONNREFUSED') {
        errorMessage = `Cannot connect to backend server. Please ensure:\n1. Backend is running on http://localhost:3000\n2. No firewall is blocking the connection\n3. Docker containers are running (if using Docker)`;
      }
      
      alert(`Upload failed: ${errorMessage}`);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this API provider?')) return;

    try {
      await apiProviderService.delete(id);
      await loadProviders();
      if (selectedProvider?.id === id) {
        onSelectProvider(null);
      }
    } catch (error) {
      console.error('Delete failed:', error);
      alert('Failed to delete API provider');
    }
  };

  const toggleJsonView = (providerId: string) => {
    setViewingJson(viewingJson === providerId ? null : providerId);
  };

  if (loading) {
    return <div className="loading">Loading API providers...</div>;
  }

  return (
    <div className="api-provider-list">
      <div className="upload-section">
        <label className="upload-button">
          <Upload size={20} />
          {uploading ? 'Uploading...' : 'Upload Swagger JSON'}
          <input
            type="file"
            accept="application/json"
            onChange={handleFileUpload}
            disabled={uploading}
            style={{ display: 'none' }}
          />
        </label>
      </div>

      <div className="providers-grid">
        {providers.length === 0 ? (
          <div className="empty-state">
            <p>No API providers yet. Upload a Swagger JSON file to get started!</p>
          </div>
        ) : (
          providers.map((provider) => (
            <div
              key={provider.id}
              className={`provider-card ${selectedProvider?.id === provider.id ? 'selected' : ''}`}
              onClick={() => onSelectProvider(provider)}
            >
              <div className="provider-header">
                <h3>{provider.name}</h3>
                <div className="provider-actions">
                  <button
                    className="icon-button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleJsonView(provider.id);
                    }}
                    title="View JSON"
                  >
                    {viewingJson === provider.id ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                  <button
                    className="icon-button delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(provider.id);
                    }}
                    title="Delete"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              <div className="provider-info">
                <p className="endpoint-count">
                  {provider.endpoints?.length || 0} endpoints
                </p>
                <p className="created-date">
                  Created: {new Date(provider.createdAt).toLocaleDateString()}
                </p>
              </div>

              {viewingJson === provider.id && (
                <div className="json-viewer">
                  <pre>{JSON.stringify(provider.swaggerJson, null, 2)}</pre>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default ApiProviderList;

