import { useState } from 'react';
import { Database, Workflow, FileText, BookOpen, Zap } from 'lucide-react';
import ApiProviderList from './components/ApiProviderList';
import WorkflowBuilder from './components/WorkflowBuilder';
import ChromaAdmin from './components/ChromaAdmin';
import ApiDocumentation from './components/ApiDocumentation';
import { ApiProvider } from './types';
import './App.css';

function App() {
  const [view, setView] = useState<'providers' | 'workflow' | 'chromadb' | 'docs'>('providers');
  const [selectedProvider, setSelectedProvider] = useState<ApiProvider | null>(null);

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          <Zap size={24} />
          API Connector
        </h1>
        <nav>
          <button
            className={view === 'providers' ? 'active' : ''}
            onClick={() => setView('providers')}
            title="API Providers"
          >
            <FileText size={18} />
            <span>Providers</span>
          </button>
          <button
            className={view === 'workflow' ? 'active' : ''}
            onClick={() => setView('workflow')}
            title="Workflow Builder"
          >
            <Workflow size={18} />
            <span>Workflows</span>
          </button>
          <button
            className={view === 'chromadb' ? 'active' : ''}
            onClick={() => setView('chromadb')}
            title="ChromaDB Admin"
          >
            <Database size={18} />
            <span>Database</span>
          </button>
          <button
            className={view === 'docs' ? 'active' : ''}
            onClick={() => setView('docs')}
            title="Documentation"
          >
            <BookOpen size={18} />
            <span>Docs</span>
          </button>
        </nav>
      </header>

      <main className="app-main">
        {view === 'providers' && (
          <ApiProviderList
            onSelectProvider={setSelectedProvider}
            selectedProvider={selectedProvider}
          />
        )}
        {view === 'workflow' && (
          <WorkflowBuilder selectedProvider={selectedProvider} />
        )}
        {view === 'chromadb' && (
          <ChromaAdmin />
        )}
        {view === 'docs' && (
          <ApiDocumentation />
        )}
      </main>
    </div>
  );
}

export default App;

