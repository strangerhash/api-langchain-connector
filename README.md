# API Connector with LangChain

A powerful platform for managing API providers (Swagger/OpenAPI), creating automated workflows through drag-and-drop, and executing API chains with intelligent assistance from LangChain and ChromaDB vector database.

## Features

- ✅ **Multiple Swagger JSON Upload**: Upload and manage multiple Swagger/OpenAPI JSON files
- ✅ **API Provider List**: View all uploaded APIs with endpoint details
- ✅ **JSON Viewer**: Click to view the complete Swagger JSON for any provider
- ✅ **Drag-and-Drop Workflow Builder**: Create automated API workflows visually
- ✅ **Workflow Execution**: Execute workflows and see results
- ✅ **LangChain Integration**: Intelligent API chaining with LLM assistance
- ✅ **ChromaDB Vector Database**: Semantic search for finding relevant APIs
- ✅ **Docker Support**: Full Docker Compose setup for easy deployment

## Tech Stack

### Backend
- **NestJS** - Progressive Node.js framework
- **TypeScript** - Type-safe development
- **LangChain** - LLM integration for intelligent API chaining
- **ChromaDB** - Vector database for semantic API search
- **OpenAI** (optional) - For advanced LLM features

### Frontend
- **React** - UI library
- **Vite** - Build tool
- **React Flow** - Drag-and-drop workflow builder
- **TypeScript** - Type safety
- **Axios** - HTTP client

## Quick Start with Docker

### Prerequisites
- Docker and Docker Compose installed
- (Optional) OpenAI API key for advanced features

### 1. Clone and Setup

```bash
git clone <repository>
cd api-connector-langchain
```

### 2. Configure Environment (Optional)

Create a `.env` file in the root directory:

```env
OPENAI_API_KEY=your_openai_api_key_here
```

### 3. Start All Services

```bash
docker-compose up -d
```

This will start:
- **ChromaDB** on port 8000
- **Backend** on port 3000
- **Frontend** on port 5173

### 4. Access the Application

- Frontend: http://localhost:5173
- Backend API: http://localhost:3000
- API Docs: http://localhost:3000/api
- ChromaDB: http://localhost:8000

## Development Setup (Without Docker)

### Prerequisites
- Node.js 18+ and npm
- ChromaDB (or use Docker for ChromaDB only)

### Installation

1. **Install all dependencies**:
```bash
npm run install:all
```

2. **Start ChromaDB** (using Docker):
```bash
docker run -d -p 8000:8000 chromadb/chroma:latest
```

3. **Set up environment variables**:
```bash
cd backend
cp ../.env.example .env
# Edit .env and add your OPENAI_API_KEY (optional)
```

4. **Start the backend**:
```bash
npm run backend:dev
```
Backend will run on http://localhost:3000

5. **Start the frontend** (in a new terminal):
```bash
npm run frontend:dev
```
Frontend will run on http://localhost:5173

## Usage

### 1. Upload Swagger Files
- Go to the "API Providers" view
- Click "Upload Swagger JSON"
- Select a JSON file (or use the demo files in `demo-swagger/`)
- Enter a name for the API provider

### 2. View API Details
- Click on any API provider card to select it
- Click the eye icon to view the full Swagger JSON
- See endpoint count and creation date

### 3. Create Workflows
- Switch to "Workflow Builder" view
- Select an API provider first
- Click "Add API" to add API nodes
- Click "Add Transform" to add transform nodes
- Drag and drop nodes to position them
- Connect nodes by dragging from output to input handles
- Name your workflow and click "Save"

### 4. Execute Workflows
- Click "Execute" to run the workflow
- View results in the execution panel
- Results include all intermediate API call results

### 5. Smart AI Workflows
- Click "🤖 Smart AI" button
- Describe your goal in natural language
- AI will automatically chain the right APIs
- Execute and see intelligent results

## Docker Commands

### Development
```bash
# Start all services
docker-compose up

# Start in background
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down

# Rebuild and restart
docker-compose up --build
```

### Production
```bash
# Start production build
docker-compose -f docker-compose.prod.yml up -d

# View production logs
docker-compose -f docker-compose.prod.yml logs -f
```

### Individual Services
```bash
# Start only ChromaDB
docker-compose up chromadb

# Restart backend
docker-compose restart backend

# View backend logs
docker-compose logs -f backend
```

## Demo Swagger Files

Two demo Swagger JSON files are included:
- `demo-swagger/user-api.json` - User management API
- `demo-swagger/todo-api.json` - Todo management API

These use the JSONPlaceholder API (https://jsonplaceholder.typicode.com) as a demo backend.

## API Endpoints

### API Providers
- `POST /api-providers` - Upload Swagger JSON
- `GET /api-providers` - Get all providers
- `GET /api-providers/:id` - Get provider by ID
- `DELETE /api-providers/:id` - Delete provider

### Workflows
- `POST /workflows` - Create workflow
- `GET /workflows` - Get all workflows
- `GET /workflows/:id` - Get workflow by ID
- `POST /workflows/:id/execute` - Execute workflow
- `POST /workflows/smart-execute` - Execute smart workflow with AI
- `DELETE /workflows/:id` - Delete workflow

## Architecture

### Backend Structure
```
backend/
├── src/
│   ├── api-provider/    # API provider management
│   ├── workflow/        # Workflow creation and execution
│   ├── langchain/       # LangChain integration with ChromaDB
│   └── main.ts          # Application entry point
```

### Frontend Structure
```
frontend/
├── src/
│   ├── components/      # React components
│   │   ├── ApiProviderList.tsx
│   │   ├── WorkflowBuilder.tsx
│   │   ├── ApiNode.tsx
│   │   └── TransformNode.tsx
│   ├── services/        # API services
│   └── types.ts         # TypeScript types
```

## LangChain & ChromaDB Integration

The system uses:
- **ChromaDB**: Persistent vector database for storing API endpoint embeddings
- **Semantic API Search**: Vector embeddings of API endpoints for intelligent discovery
- **Intelligent Request Building**: LLM-assisted parameter mapping from context
- **Workflow Suggestions**: AI-powered API chain recommendations based on goals

### Vector Database
- Uses ChromaDB with OpenAI embeddings
- Indexes all API endpoints with metadata
- Enables semantic similarity search for finding relevant APIs
- Persistent storage across restarts

## Troubleshooting

### Docker Issues
- **Ports already in use**: Change ports in `docker-compose.yml`
- **ChromaDB not starting**: Check logs with `docker-compose logs chromadb`
- **Backend can't connect to ChromaDB**: Ensure ChromaDB is healthy before backend starts

### Upload Issues
- **File upload fails**: Check file size (max 10MB) and format (must be JSON)
- **Invalid JSON**: Ensure Swagger file is valid JSON

### Vector Store Issues
- **No embeddings**: Set `OPENAI_API_KEY` for full vector search
- **ChromaDB connection failed**: Falls back to in-memory storage

## License

MIT
# api-langchain-connector
