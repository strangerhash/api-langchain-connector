# ChromaDB Access Guide

## Ways to Access ChromaDB

### 1. Through the Web UI (Easiest)

1. Start the application: `docker-compose up -d`
2. Open the frontend: http://localhost:5173
3. Click on "ChromaDB Admin" tab in the navigation
4. You can now:
   - View all collections
   - See statistics (total collections, item counts)
   - Query collections with text search
   - Browse collection items

### 2. Through Backend API Endpoints

All endpoints are available at `http://localhost:3000/chromadb/`:

#### Get All Collections
```bash
GET http://localhost:3000/chromadb/collections
```

#### Get Collection Details
```bash
GET http://localhost:3000/chromadb/collections/{collectionName}
```

#### Get Statistics
```bash
GET http://localhost:3000/chromadb/stats
```

#### Query a Collection
```bash
POST http://localhost:3000/chromadb/collections/{collectionName}/query
Content-Type: application/json

{
  "queryTexts": ["get user information"],
  "nResults": 5
}
```

#### Get Collection Items
```bash
GET http://localhost:3000/chromadb/collections/{collectionName}/items?limit=100&offset=0
```

### 3. Direct ChromaDB REST API

ChromaDB exposes its own REST API at `http://localhost:8000/api/v1/`:

#### Health Check
```bash
GET http://localhost:8000/api/v1/heartbeat
```

#### List Collections
```bash
GET http://localhost:8000/api/v1/collections
```

#### Get Collection
```bash
GET http://localhost:8000/api/v1/collections/{collection_name}
```

#### Query Collection
```bash
POST http://localhost:8000/api/v1/collections/{collection_id}/query
Content-Type: application/json

{
  "query_texts": ["search query"],
  "n_results": 5
}
```

#### Get Collection Count
```bash
POST http://localhost:8000/api/v1/collections/{collection_id}/count
```

#### Get Items from Collection
```bash
POST http://localhost:8000/api/v1/collections/{collection_id}/get
Content-Type: application/json

{
  "limit": 100,
  "offset": 0
}
```

### 4. Using cURL Examples

```bash
# Get all collections
curl http://localhost:8000/api/v1/collections

# Get collection details
curl http://localhost:8000/api/v1/collections/api_endpoints

# Query collection
curl -X POST http://localhost:8000/api/v1/collections/{collection_id}/query \
  -H "Content-Type: application/json" \
  -d '{
    "query_texts": ["user management"],
    "n_results": 5
  }'
```

### 5. Using Python Client

```python
import chromadb

client = chromadb.Client()

# Or for remote
client = chromadb.HttpClient(host="localhost", port=8000)

# List collections
collections = client.list_collections()

# Get a collection
collection = client.get_collection("api_endpoints")

# Query
results = collection.query(
    query_texts=["get user information"],
    n_results=5
)

print(results)
```

### 6. Using JavaScript/TypeScript

```javascript
import { ChromaClient } from 'chromadb';

const client = new ChromaClient({
  path: 'http://localhost:8000'
});

// List collections
const collections = await client.listCollections();

// Get a collection
const collection = await client.getCollection({ name: 'api_endpoints' });

// Query
const results = await collection.query({
  queryTexts: ['get user information'],
  nResults: 5
});

console.log(results);
```

## Default Collection

When you upload Swagger files, the system automatically creates/updates a collection named `api_endpoints` in ChromaDB with all API endpoint information.

## Troubleshooting

### Can't access ChromaDB?
1. Check if ChromaDB is running: `docker ps | grep chromadb`
2. Check ChromaDB logs: `docker-compose logs chromadb`
3. Verify port 8000 is accessible: `curl http://localhost:8000/api/v1/heartbeat`

### Connection refused?
- Make sure ChromaDB is running before starting the backend
- Check Docker network connectivity
- Verify environment variables are set correctly

### No collections found?
- Upload some Swagger files first through the API Providers interface
- The collections are created automatically when APIs are indexed

