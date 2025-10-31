# Quick Start Guide

## Installation

1. **Install dependencies for all projects:**
```bash
npm run install:all
```

## Running the Application

### Backend (Terminal 1)
```bash
cd backend
npm run start:dev
```
The backend will start on `http://localhost:3000`

### Frontend (Terminal 2)
```bash
cd frontend
npm run dev
```
The frontend will start on `http://localhost:5173`

## Using Demo Swagger Files

Two demo Swagger JSON files are included:
- `demo-swagger/user-api.json` - User management API
- `demo-swagger/todo-api.json` - Todo management API

To use them:
1. Open the application at http://localhost:5173
2. Click "Upload Swagger JSON"
3. Select one of the demo files from the `demo-swagger/` folder
4. Enter a name (e.g., "User API" or "Todo API")
5. The API will be added to your provider list

## Creating Your First Workflow

1. **Select an API Provider**
   - Go to "API Providers" view
   - Click on an API provider card to select it

2. **Switch to Workflow Builder**
   - Click the "Workflow Builder" tab
   - You'll see an empty canvas

3. **Add API Nodes**
   - Click "Add API" button
   - An API node will be added for the selected provider's first endpoint

4. **Connect Nodes**
   - Drag from the bottom handle (output) of one node
   - Connect to the top handle (input) of another node
   - This creates a workflow relationship

5. **Save Workflow**
   - Enter a workflow name
   - Click "Save" button

6. **Execute Workflow**
   - Click "Execute" button
   - View results in the execution panel

## Optional: Enable LangChain Features

To enable intelligent API chaining with LLM:

1. **Get OpenAI API Key**
   - Sign up at https://platform.openai.com
   - Create an API key

2. **Set Environment Variable**
   ```bash
   cd backend
   echo "OPENAI_API_KEY=your_key_here" > .env
   ```

3. **Restart Backend**
   - The system will automatically use LangChain features if the API key is set

**Note:** The system works perfectly fine without OpenAI API key. LangChain features are optional enhancements for:
- Intelligent parameter mapping
- API chain suggestions
- Semantic API search

## Troubleshooting

### Backend won't start
- Make sure port 3000 is not in use
- Check that all dependencies are installed: `cd backend && npm install`

### Frontend won't start
- Make sure port 5173 is not in use
- Check that all dependencies are installed: `cd frontend && npm install`

### API calls fail
- Check that the base URL in Swagger JSON is correct
- For demo APIs, they use JSONPlaceholder which is a public API
- Real APIs may require authentication (not yet implemented)

### Workflow execution fails
- Make sure all nodes are properly connected
- Check that API endpoints exist in the provider
- Verify the Swagger JSON has valid endpoint definitions

## Next Steps

- Upload your own Swagger/OpenAPI JSON files
- Create complex workflows with multiple API calls
- Use transform nodes to manipulate data between API calls
- Explore the Swagger JSON viewer to understand API structure

