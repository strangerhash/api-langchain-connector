import { useEffect, useRef } from 'react';
import './ApiDocumentation.css';

const architectureDiagram = `
graph TB
    subgraph "Frontend"
        A[React UI] --> B[API Providers]
        A --> C[Workflow Builder]
        A --> D[ChromaDB Admin]
    end
    
    subgraph "Backend"
        E[NestJS API] --> F[API Provider Service]
        E --> G[Workflow Service]
        E --> H[LangChain Service]
        E --> I[ChromaDB Service]
    end
    
    subgraph "AI & Vector DB"
        H --> J[OpenAI LLM]
        H --> K[ChromaDB]
        K --> L[Vector Embeddings]
    end
    
    subgraph "External APIs"
        G --> M[Swagger APIs]
    end
    
    B --> E
    C --> E
    D --> E
    E --> K
    H --> J
`;

const workflowDiagram = `
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant LangChain
    participant ChromaDB
    participant ExternalAPI
    
    User->>Frontend: Upload Swagger JSON
    Frontend->>Backend: POST /api-providers
    Backend->>ChromaDB: Index endpoints
    ChromaDB-->>Backend: Success
    
    User->>Frontend: Execute Workflow
    Frontend->>Backend: POST /workflows/:id/execute
    Backend->>LangChain: Build execution chain
    LangChain->>ChromaDB: Find relevant APIs
    ChromaDB-->>LangChain: API endpoints
    LangChain->>ExternalAPI: Execute API calls
    ExternalAPI-->>LangChain: Results
    LangChain-->>Backend: Final result
    Backend-->>Frontend: Execution result
    Frontend-->>User: Display results
`;

const smartWorkflowDiagram = `
flowchart TD
    A[User enters goal] --> B[LangChain Agent]
    B --> C[Query ChromaDB]
    C --> D[Find relevant APIs]
    D --> E{API found?}
    E -->|Yes| F[Create API tools]
    E -->|No| G[Return error]
    F --> H[Agent executes tools]
    H --> I[Chain API calls]
    I --> J[Return results]
    G --> K[End]
    J --> K
`;

function ApiDocumentation() {
  const architectureRef = useRef<HTMLDivElement>(null);
  const workflowRef = useRef<HTMLDivElement>(null);
  const smartWorkflowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initAndRender = async () => {
      try {
        let m: any = null;
        
        // Try to get mermaid from window first (CDN)
        if ((window as any).mermaid) {
          m = (window as any).mermaid;
        } else {
          // Fallback to dynamic import
          const mermaidModule = await import('mermaid');
          m = mermaidModule.default;
        }

        // Initialize mermaid
        m.initialize({ 
          startOnLoad: false, 
          theme: 'default',
          securityLevel: 'loose',
          flowchart: { useMaxWidth: true },
        });

        // Render all diagrams
        await renderDiagrams(m);
      } catch (error: any) {
        console.error('Failed to load mermaid:', error);
        showErrorMessages();
      }
    };

    const renderDiagrams = async (mermaidInstance: any) => {
      const diagrams = [
        { ref: architectureRef, diagram: architectureDiagram, name: 'Architecture' },
        { ref: workflowRef, diagram: workflowDiagram, name: 'Workflow' },
        { ref: smartWorkflowRef, diagram: smartWorkflowDiagram, name: 'Smart Workflow' },
      ];

      for (const { ref, diagram, name } of diagrams) {
        const element = ref.current;
        if (!element) {
          console.warn(`${name} diagram element not found`);
          continue;
        }

        // Show loading state
        element.innerHTML = '<div style="padding: 2rem; text-align: center; color: #666;">Rendering diagram...</div>';

        try {
          const id = `mermaid-${name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          
          console.log(`Rendering ${name} diagram with id: ${id}`);
          
          // Render the diagram
          const result = await mermaidInstance.render(id, diagram.trim());
          
          console.log(`${name} diagram result:`, result);
          
          if (result && result.svg) {
            element.innerHTML = result.svg;
          } else {
            throw new Error('No SVG returned from mermaid render');
          }
        } catch (err: any) {
          console.error(`Error rendering ${name}:`, err);
          element.innerHTML = `<div style="padding: 1.5rem; background: #fee2e2; border: 1px solid #ef4444; border-radius: 6px;">
            <p style="color: #991b1b; margin: 0 0 0.5rem 0;"><strong>⚠ ${name} Diagram Error:</strong></p>
            <p style="color: #991b1b; margin: 0; font-size: 0.9rem;">${err.message || 'Rendering failed'}</p>
            <details style="margin-top: 0.5rem;">
              <summary style="cursor: pointer; color: #991b1b; font-size: 0.85rem;">Show diagram code</summary>
              <pre style="margin-top: 0.5rem; padding: 0.5rem; background: #fca5a5; border-radius: 4px; font-size: 0.75rem; overflow-x: auto;">${diagram.substring(0, 500)}...</pre>
            </details>
          </div>`;
        }
      }
    };

    const showErrorMessages = () => {
      [architectureRef, workflowRef, smartWorkflowRef].forEach((ref) => {
        if (ref.current) {
          ref.current.innerHTML = '<div style="padding: 2rem; text-align: center; color: #666;">Loading diagrams...</div>';
        }
      });
    };

    // Show initial loading state
    [architectureRef, workflowRef, smartWorkflowRef].forEach((ref) => {
      if (ref.current) {
        ref.current.innerHTML = '<div style="padding: 2rem; text-align: center; color: #666;">Loading diagram...</div>';
      }
    });

    // Wait for DOM and mermaid to be ready
    const timer = setTimeout(() => {
      console.log('Initializing mermaid diagrams...');
      initAndRender();
    }, 800);
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="api-documentation">
      <div className="doc-header">
        <h1>📚 API Connector Documentation</h1>
        <p>Complete guide to using the API Connector platform</p>
      </div>

      <section className="doc-section">
        <h2>System Architecture</h2>
        <div
          ref={architectureRef}
          className="mermaid-diagram"
        />
      </section>

      <section className="doc-section">
        <h2>Workflow Execution Flow</h2>
        <div
          ref={workflowRef}
          className="mermaid-diagram"
        />
      </section>

      <section className="doc-section">
        <h2>Smart AI Workflow</h2>
        <div
          ref={smartWorkflowRef}
          className="mermaid-diagram"
        />
      </section>

      <section className="doc-section">
        <h2>API Endpoints</h2>
        <div className="endpoint-grid">
          <div className="endpoint-card">
            <h3>API Providers</h3>
            <ul>
              <li><code>POST /api-providers</code> - Upload Swagger JSON</li>
              <li><code>GET /api-providers</code> - Get all providers</li>
              <li><code>GET /api-providers/:id</code> - Get provider by ID</li>
              <li><code>DELETE /api-providers/:id</code> - Delete provider</li>
            </ul>
          </div>

          <div className="endpoint-card">
            <h3>Workflows</h3>
            <ul>
              <li><code>POST /workflows</code> - Create workflow</li>
              <li><code>GET /workflows</code> - Get all workflows</li>
              <li><code>POST /workflows/:id/execute</code> - Execute workflow</li>
              <li><code>POST /workflows/smart-execute</code> - AI-powered execution</li>
            </ul>
          </div>

          <div className="endpoint-card">
            <h3>ChromaDB Admin</h3>
            <ul>
              <li><code>GET /chromadb/collections</code> - List collections</li>
              <li><code>GET /chromadb/stats</code> - Get statistics</li>
              <li><code>POST /chromadb/collections/:name/query</code> - Query collection</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="doc-section">
        <h2>Quick Start</h2>
        <div className="code-block">
          <pre>{`# Start all services
docker-compose up -d

# Access application
Frontend: http://localhost:5173
Backend: http://localhost:3000
API Docs: http://localhost:3000/api
ChromaDB: http://localhost:8000`}</pre>
        </div>
      </section>
    </div>
  );
}

export default ApiDocumentation;

