# API Connector - Complete Documentation

## System Architecture

```mermaid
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
    
    style A fill:#667eea
    style E fill:#10b981
    style K fill:#8b5cf6
    style J fill:#f59e0b
```

## Workflow Execution Flow

```mermaid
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
    
    User->>Frontend: Create Workflow
    Frontend->>Backend: POST /workflows
    Backend-->>Frontend: Workflow Created
    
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
```

## Smart AI Workflow

```mermaid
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
    
    style A fill:#667eea
    style B fill:#10b981
    style C fill:#8b5cf6
    style H fill:#f59e0b
```

## API Endpoints

### API Providers

#### Upload Swagger JSON
```http
POST /api-providers
Content-Type: multipart/form-data

Body:
- file: Swagger JSON file
- name: Provider name (optional)
```

**Response:**
```json
{
  "id": "uuid",
  "name": "User Management API",
  "swaggerJson": {...},
  "createdAt": "2024-01-01T00:00:00Z",
  "endpoints": [
    {
      "path": "/users",
      "method": "GET",
      "summary": "Get all users",
      "operationId": "getUsers"
    }
  ]
}
```

#### Get All Providers
```http
GET /api-providers
```

#### Get Provider by ID
```http
GET /api-providers/:id
```

#### Delete Provider
```http
DELETE /api-providers/:id
```

### Workflows

#### Create Workflow
```http
POST /workflows
Content-Type: application/json

{
  "name": "User Workflow",
  "nodes": [
    {
      "id": "node-1",
      "type": "api",
      "apiProviderId": "provider-id",
      "endpointPath": "/users",
      "endpointMethod": "GET",
      "position": {"x": 0, "y": 0}
    }
  ],
  "edges": [
    {
      "id": "edge-1",
      "source": "node-1",
      "target": "node-2"
    }
  ]
}
```

#### Execute Workflow
```http
POST /workflows/:id/execute
Content-Type: application/json

{
  "userId": 1
}
```

**Response:**
```json
{
  "workflowId": "uuid",
  "workflowName": "User Workflow",
  "results": {
    "node-1": {...},
    "node-2": {...}
  },
  "executionTime": "2024-01-01T00:00:00Z"
}
```

#### Smart Execute (AI-Powered)
```http
POST /workflows/smart-execute
Content-Type: application/json

{
  "goal": "Get all users and then get their posts",
  "context": {}
}
```

### ChromaDB Admin

#### Get Collections
```http
GET /chromadb/collections
```

#### Get Collection Details
```http
GET /chromadb/collections/:name
```

#### Query Collection
```http
POST /chromadb/collections/:name/query
Content-Type: application/json

{
  "queryTexts": ["user management"],
  "nResults": 5
}
```

#### Get Statistics
```http
GET /chromadb/stats
```

## Data Models

### ApiProvider
```typescript
interface ApiProvider {
  id: string;
  name: string;
  swaggerJson: OpenAPISpec;
  createdAt: Date;
  endpoints: ApiEndpoint[];
}
```

### ApiEndpoint
```typescript
interface ApiEndpoint {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  operationId?: string;
  summary?: string;
  description?: string;
  parameters?: Parameter[];
  requestBody?: RequestBody;
  responses?: Responses;
}
```

### Workflow
```typescript
interface Workflow {
  id: string;
  name: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  createdAt: Date;
  updatedAt: Date;
}
```

### WorkflowNode
```typescript
interface WorkflowNode {
  id: string;
  type: 'api' | 'condition' | 'transform';
  apiProviderId?: string;
  endpointPath?: string;
  endpointMethod?: string;
  position: { x: number; y: number };
  config?: any;
}
```

## Technology Stack

```mermaid
graph LR
    A[Frontend] --> B[React + TypeScript]
    A --> C[Vite]
    A --> D[React Flow]
    
    E[Backend] --> F[NestJS]
    E --> G[TypeScript]
    E --> H[Express]
    
    I[AI/ML] --> J[LangChain]
    I --> K[OpenAI]
    I --> L[ChromaDB]
    
    M[Infrastructure] --> N[Docker]
    M --> O[Docker Compose]
    
    style A fill:#667eea
    style E fill:#10b981
    style I fill:#8b5cf6
    style M fill:#f59e0b
```

## Features Overview

### 1. Swagger File Management
- ✅ Upload multiple Swagger/OpenAPI JSON files
- ✅ View API provider details
- ✅ Browse endpoints
- ✅ View complete Swagger JSON

### 2. Visual Workflow Builder
- ✅ Drag-and-drop interface
- ✅ Connect API nodes
- ✅ Transform nodes
- ✅ Conditional logic (future)
- ✅ Save and execute workflows

### 3. Intelligent AI Execution
- ✅ Natural language goal description
- ✅ Automatic API discovery via ChromaDB
- ✅ Intelligent API chaining
- ✅ LangChain agent execution
- ✅ Context-aware parameter mapping

### 4. Vector Database Integration
- ✅ ChromaDB for persistent storage
- ✅ Semantic search for APIs
- ✅ Embedding-based similarity
- ✅ Admin interface for database management

## Getting Started

### Quick Start with Docker

```bash
# 1. Clone repository
git clone <repo-url>
cd api-connector-langchain

# 2. Start all services
docker-compose up -d

# 3. Access application
# Frontend: http://localhost:5173
# Backend: http://localhost:3000
# API Docs: http://localhost:3000/api
# ChromaDB: http://localhost:8000
```

### Environment Variables

```env
# Optional: OpenAI API Key for AI features
OPENAI_API_KEY=your_key_here

# ChromaDB (auto-configured in Docker)
CHROMA_HOST=chromadb
CHROMA_PORT=8000
CHROMA_URL=http://chromadb:8000
```

## Use Cases

### Use Case 1: Multi-Step API Chain
```mermaid
graph LR
    A[Get Users] --> B[Get User Posts]
    B --> C[Get Post Comments]
    C --> D[Transform Data]
    D --> E[Result]
    
    style A fill:#10b981
    style B fill:#10b981
    style C fill:#10b981
    style D fill:#667eea
    style E fill:#8b5cf6
```

### Use Case 2: Conditional Workflow
```mermaid
flowchart TD
    A[Check User Status] --> B{Active?}
    B -->|Yes| C[Send Welcome Email]
    B -->|No| D[Send Activation Email]
    C --> E[Update Profile]
    D --> E
    E --> F[End]
```

### Use Case 3: AI-Powered Automation
```mermaid
sequenceDiagram
    User->>AI Agent: "Get user data and create report"
    AI Agent->>ChromaDB: Find relevant APIs
    ChromaDB-->>AI Agent: User API, Report API
    AI Agent->>User API: Get user data
    User API-->>AI Agent: User information
    AI Agent->>Report API: Create report with data
    Report API-->>AI Agent: Report created
    AI Agent-->>User: Complete report
```

## Performance & Scalability

```mermaid
graph TB
    A[Single Request] --> B[Load Balancer]
    B --> C[Backend Instance 1]
    B --> D[Backend Instance 2]
    B --> E[Backend Instance N]
    
    C --> F[ChromaDB Cluster]
    D --> F
    E --> F
    
    F --> G[Vector Search]
    F --> H[Embedding Storage]
    
    style B fill:#667eea
    style F fill:#8b5cf6
```

## Security Considerations

- ✅ File upload size limits (10MB)
- ✅ JSON validation
- ✅ CORS configuration
- ✅ Environment-based API keys
- ⚠️ Add authentication (recommended for production)

## Future Enhancements

- [ ] Authentication & Authorization
- [ ] Workflow templates
- [ ] API authentication (API keys, OAuth)
- [ ] Real-time execution monitoring
- [ ] Workflow versioning
- [ ] Export/Import workflows
- [ ] Advanced transform nodes with LLM
- [ ] Conditional branching UI
- [ ] Webhook support
- [ ] Scheduled workflows

## License

MIT

