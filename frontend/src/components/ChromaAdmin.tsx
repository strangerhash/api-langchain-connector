import { useState, useEffect } from 'react';
import { 
  Database, 
  Search, 
  RefreshCw, 
  BarChart3, 
  List, 
  FileText, 
  Activity,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Info,
  ExternalLink,
  Upload
} from 'lucide-react';
import { chromadbService, apiProviderService } from '../services/api';
import './ChromaAdmin.css';

function ChromaAdmin() {
  const [collections, setCollections] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [selectedCollection, setSelectedCollection] = useState<string>('');
  const [collectionItems, setCollectionItems] = useState<any>(null);
  const [queryText, setQueryText] = useState('');
  const [queryResults, setQueryResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [reindexing, setReindexing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [collectionsData, statsData] = await Promise.all([
        chromadbService.getCollections(),
        chromadbService.getStats(),
      ]);
      setCollections(Array.isArray(collectionsData) ? collectionsData : []);
      setStats(statsData || { totalCollections: 0, collections: [] });
      setLastUpdate(new Date());
    } catch (error: any) {
      console.error('Failed to load ChromaDB data:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Failed to connect to ChromaDB';
      setError(errorMsg);
      // Set empty defaults on error
      setCollections([]);
      setStats({ totalCollections: 0, collections: [] });
    } finally {
      setLoading(false);
    }
  };

  const loadCollectionItems = async (collectionName: string) => {
    if (!collectionName) return;
    
    setLoading(true);
    setError(null);
    try {
      const items = await chromadbService.getCollectionItems(collectionName, 100);
      setCollectionItems(items);
      setSelectedCollection(collectionName);
    } catch (error: any) {
      console.error('Failed to load collection items:', error);
      setError(error.response?.data?.message || error.message || 'Failed to load collection items');
      setCollectionItems(null);
    } finally {
      setLoading(false);
    }
  };

  const handleQuery = async () => {
    if (!queryText.trim() || !selectedCollection) {
      setError('Please enter a query and select a collection');
      return;
    }

    setLoading(true);
    setError(null);
    setQueryResults(null);
    
    try {
      const results = await chromadbService.queryCollection(
        selectedCollection,
        [queryText],
        5,
      );
      setQueryResults(results);
    } catch (error: any) {
      console.error('Query failed:', error);
      setError(error.response?.data?.message || error.message || 'Query failed');
      setQueryResults(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCollectionSelect = (collectionName: string) => {
    setSelectedCollection(collectionName);
    setCollectionItems(null);
    setQueryResults(null);
    if (collectionName) {
      loadCollectionItems(collectionName);
    }
  };

  const handleReindex = async () => {
    if (!confirm('This will re-index all API providers into ChromaDB. Continue?')) {
      return;
    }

    setReindexing(true);
    setError(null);
    try {
      const result = await apiProviderService.reindex();
      alert(`Successfully re-indexed ${result.count || 0} API providers!`);
      await loadData();
    } catch (error: any) {
      console.error('Reindex failed:', error);
      setError(error.response?.data?.message || error.message || 'Failed to re-index');
    } finally {
      setReindexing(false);
    }
  };

  return (
    <div className="chroma-admin">
      {/* Header */}
      <div className="admin-header">
        <div className="header-content">
          <div className="header-title">
            <div className="title-icon">
              <Database size={28} />
            </div>
            <div>
              <h1>ChromaDB Admin</h1>
              <p className="subtitle">Vector Database Management Dashboard</p>
            </div>
          </div>
          <div className="header-actions">
            <button 
              className="refresh-btn reindex-btn" 
              onClick={handleReindex} 
              disabled={loading || reindexing}
              title="Re-index all API providers"
            >
              <Upload size={18} className={reindexing ? 'spinning' : ''} />
              {reindexing ? 'Re-indexing...' : 'Re-index APIs'}
            </button>
            <button 
              className="refresh-btn" 
              onClick={loadData} 
              disabled={loading}
              title="Refresh data"
            >
              <RefreshCw size={18} className={loading ? 'spinning' : ''} />
              Refresh
            </button>
          </div>
        </div>
        
        {lastUpdate && (
          <div className="last-update">
            <Activity size={14} />
            Last updated: {lastUpdate.toLocaleTimeString()}
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="error-banner">
          <AlertCircle size={20} />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="close-error">×</button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-icon">
            <Database size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats?.totalCollections || 0}</div>
            <div className="stat-label">Total Collections</div>
          </div>
        </div>

        <div className="stat-card success">
          <div className="stat-icon">
            <BarChart3 size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-value">
              {stats?.collections?.reduce((sum: number, col: any) => {
                const count = typeof col.count === 'number' ? col.count : 0;
                return sum + count;
              }, 0) || 0}
            </div>
            <div className="stat-label">Total Items</div>
          </div>
        </div>

        <div className="stat-card info">
          <div className="stat-icon">
            <CheckCircle2 size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-value">
              {collections.length > 0 ? (
                <CheckCircle2 size={20} className="status-icon" />
              ) : (
                <AlertCircle size={20} className="status-icon warning" />
              )}
            </div>
            <div className="stat-label">Connection Status</div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="admin-grid">
        {/* Collections Panel */}
        <div className="admin-panel">
          <div className="panel-header">
            <List size={20} />
            <h2>Collections</h2>
          </div>
          <div className="panel-content">
            {loading && collections.length === 0 ? (
              <div className="empty-state">
                <Loader2 size={24} className="spinning" />
                <p>Loading collections...</p>
              </div>
            ) : collections.length === 0 ? (
              <div className="empty-state">
                <Database size={48} />
                <p>No collections found</p>
                <span className="empty-hint">Collections will appear here when you upload API providers</span>
              </div>
            ) : (
              <div className="collections-list">
                {collections.map((col: any, idx: number) => {
                  const collectionName = col.name || col.id || col;
                  const isSelected = selectedCollection === collectionName;
                  const collectionStats = stats?.collections?.find(
                    (s: any) => s.name === collectionName
                  );
                  
                  return (
                    <div
                      key={idx}
                      className={`collection-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleCollectionSelect(collectionName)}
                    >
                      <div className="collection-info">
                        <div className="collection-icon">
                          <Database size={18} />
                        </div>
                        <div className="collection-details">
                          <div className="collection-name">{collectionName}</div>
                          <div className="collection-meta">
                            {collectionStats?.count !== undefined && collectionStats.count !== 'unknown' ? (
                              <span>{collectionStats.count} items</span>
                            ) : (
                              <span className="unknown">Count unknown</span>
                            )}
                          </div>
                        </div>
                      </div>
                      {isSelected && <CheckCircle2 size={16} className="selected-icon" />}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Query Panel */}
        <div className="admin-panel">
          <div className="panel-header">
            <Search size={20} />
            <h2>Search & Query</h2>
          </div>
          <div className="panel-content">
            <div className="query-form">
              <div className="form-group">
                <label>Collection</label>
                <select
                  value={selectedCollection}
                  onChange={(e) => handleCollectionSelect(e.target.value)}
                  className="form-select"
                  disabled={collections.length === 0 || loading}
                >
                  <option value="">Select a collection</option>
                  {collections.map((col: any, idx: number) => {
                    const collectionName = col.name || col.id || col;
                    return (
                      <option key={idx} value={collectionName}>
                        {collectionName}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="form-group">
                <label>Query Text</label>
                <div className="input-with-button">
                  <input
                    type="text"
                    value={queryText}
                    onChange={(e) => setQueryText(e.target.value)}
                    placeholder="Enter search query..."
                    className="form-input"
                    onKeyPress={(e) => e.key === 'Enter' && handleQuery()}
                    disabled={!selectedCollection || loading}
                  />
                  <button
                    className="query-btn"
                    onClick={handleQuery}
                    disabled={!selectedCollection || !queryText.trim() || loading}
                  >
                    {loading ? (
                      <Loader2 size={18} className="spinning" />
                    ) : (
                      <Search size={18} />
                    )}
                    Search
                  </button>
                </div>
              </div>
            </div>

            {queryResults && (
              <div className="results-panel">
                <div className="results-header">
                  <FileText size={18} />
                  <span>Query Results</span>
                </div>
                <div className="results-content">
                  <pre>{JSON.stringify(queryResults, null, 2)}</pre>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Items Panel */}
        <div className="admin-panel full-width">
          <div className="panel-header">
            <FileText size={20} />
            <h2>Collection Items</h2>
            {selectedCollection && (
              <span className="panel-badge">{selectedCollection}</span>
            )}
          </div>
          <div className="panel-content">
            {!selectedCollection ? (
              <div className="empty-state">
                <Info size={48} />
                <p>Select a collection to view items</p>
              </div>
            ) : loading && !collectionItems ? (
              <div className="empty-state">
                <Loader2 size={24} className="spinning" />
                <p>Loading items...</p>
              </div>
            ) : collectionItems ? (
              <div className="items-display">
                <pre>{JSON.stringify(collectionItems, null, 2)}</pre>
              </div>
            ) : (
              <div className="empty-state">
                <FileText size={48} />
                <p>No items found in this collection</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="admin-footer">
        <div className="footer-item">
          <Info size={16} />
          <span>
            <strong>ChromaDB URL:</strong>{' '}
            {typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_CHROMA_URL 
              ? (import.meta as any).env.VITE_CHROMA_URL 
              : 'http://localhost:8000'}
          </span>
        </div>
        <div className="footer-item">
          <ExternalLink size={16} />
          <a 
            href="http://localhost:8000/api/v1" 
            target="_blank" 
            rel="noopener noreferrer"
          >
            Direct API Access
          </a>
        </div>
      </div>
    </div>
  );
}

export default ChromaAdmin;
