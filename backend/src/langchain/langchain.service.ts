import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { ApiProvider, ApiEndpoint } from '../api-provider/entities/api-provider.entity';

// LangChain imports - using Chroma as vector DB
let ChatOpenAI: any;
let Chroma: any;
let OpenAIEmbeddings: any;
let Document: any;
let AgentExecutor: any;
let createReactAgent: any;
let pull: any;
let Tool: any;
let StructuredTool: any;
let DynamicStructuredTool: any;
let ChatPromptTemplate: any;

try {
  const langchainOpenAI = require('@langchain/openai');
  const langchainCore = require('@langchain/core/documents');
  const langchainPrompts = require('@langchain/core/prompts');
  
  // Use Chroma as vector database
  try {
    // Try to use ChromaDB via @langchain/community
    const langchainCommunity = require('@langchain/community');
    if (langchainCommunity.Chroma) {
      Chroma = langchainCommunity.Chroma;
    } else if (langchainCommunity.MemoryVectorStore) {
      Chroma = langchainCommunity.MemoryVectorStore;
    }
  } catch (error) {
    console.warn('Chroma vector DB not available, using fallback:', error);
    // Fallback to in-memory
    try {
      const langchainCommunity = require('@langchain/community');
      if (langchainCommunity.MemoryVectorStore) {
        Chroma = langchainCommunity.MemoryVectorStore;
      }
    } catch {}
  }
  
  try {
    const langchainAgents = require('langchain/agents');
    AgentExecutor = langchainAgents.AgentExecutor;
    createReactAgent = langchainAgents.createReactAgent;
    if (langchainAgents.pull) {
      pull = langchainAgents.pull;
    }
  } catch(error) {
    // Agents might not be available
    console.warn('LangChain agents not available:', error);
  }
  
  try {
    const langchainTools = require('@langchain/core/tools');
    Tool = langchainTools.Tool;
    StructuredTool = langchainTools.StructuredTool;
    DynamicStructuredTool = langchainTools.DynamicStructuredTool;
  } catch(error) {
    // Tools might not be available
    console.warn('LangChain tools not available:', error);
  }
  
  ChatOpenAI = langchainOpenAI.ChatOpenAI;
  OpenAIEmbeddings = langchainOpenAI.OpenAIEmbeddings;
  Document = langchainCore.Document;
  ChatPromptTemplate = langchainPrompts.ChatPromptTemplate;
} catch (error) {
  console.warn('LangChain packages not fully available:', error);
}

@Injectable()
export class LangchainService {
  private vectorStore: any = null;
  private llm: any = null;
  private embeddings: any = null;
  private apiTools: any[] = [];
  private chromaClient: any = null;
  
  constructor() {
    // Initialize Chroma client if available
    try {
      const { ChromaClient } = require('chromadb');
      
      // Determine ChromaDB URL - check env vars first, then use defaults
      const chromaUrl = process.env.CHROMA_URL || 
                       (process.env.CHROMA_HOST ? `http://${process.env.CHROMA_HOST}:${process.env.CHROMA_PORT || '8000'}` : null) ||
                       'http://localhost:8000';
      
      console.log(`Initializing ChromaDB client with URL: ${chromaUrl}`);
      this.chromaClient = new ChromaClient({
        path: chromaUrl,
      });
      console.log('✅ ChromaDB client initialized successfully');
      
      // Test connection and list collections to verify it works
      this.chromaClient.heartbeat()
        .then(() => {
          console.log('✅ ChromaDB heartbeat successful');
          // Also try to list collections to verify the connection works
          this.chromaClient.listCollections()
            .then((collections: any) => {
              console.log(`✅ ChromaDB connection verified. Found ${collections?.length || 0} existing collections`);
              if (collections && collections.length > 0) {
                console.log('Collections:', collections.map((c: any) => c.name || c.id || c).join(', '));
              }
            })
            .catch((err: any) => console.warn('Could not list collections (might be empty):', err.message));
        })
        .catch((err: any) => console.warn('⚠️ ChromaDB heartbeat failed:', err.message));
    } catch (error: any) {
      console.error('❌ ChromaDB client initialization failed:', error.message || error);
      console.error('Make sure chromadb package is installed: npm install chromadb');
      this.chromaClient = null;
    }

    // Initialize LLM and embeddings if API key is available and packages are loaded
    if (process.env.OPENAI_API_KEY && ChatOpenAI && OpenAIEmbeddings) {
      try {
        this.llm = new ChatOpenAI({
          openAIApiKey: process.env.OPENAI_API_KEY,
          temperature: 0,
        });
        this.embeddings = new OpenAIEmbeddings({
          openAIApiKey: process.env.OPENAI_API_KEY,
        });
      } catch (error) {
        console.warn('Failed to initialize LangChain services:', error);
      }
    } else if (process.env.OPENAI_API_KEY) {
      console.warn('OpenAI API key set but LangChain packages not available. Install @langchain/openai and langchain packages.');
    }
  }

  async indexApiProviders(providers: ApiProvider[]): Promise<void> {
    const documents: any[] = [];

    if (!providers || providers.length === 0) {
      console.log('No providers to index');
      return;
    }

    providers.forEach((provider) => {
      if (!provider.endpoints || provider.endpoints.length === 0) {
        console.warn(`Provider ${provider.name} has no endpoints`);
        return;
      }

      provider.endpoints.forEach((endpoint) => {
        const content = `
          API Provider: ${provider.name}
          Path: ${endpoint.path}
          Method: ${endpoint.method}
          Summary: ${endpoint.summary || ''}
          Description: ${endpoint.description || ''}
          Operation ID: ${endpoint.operationId || ''}
        `.trim();

        if (Document) {
          documents.push(
            new Document({
              pageContent: content,
              metadata: {
                providerId: provider.id,
                providerName: provider.name,
                endpointPath: endpoint.path,
                endpointMethod: endpoint.method,
                operationId: endpoint.operationId,
              },
            }),
          );
        } else {
          // Fallback document structure if Document class not available
          documents.push({
            pageContent: content,
            metadata: {
              providerId: provider.id,
              providerName: provider.name,
              endpointPath: endpoint.path,
              endpointMethod: endpoint.method,
              operationId: endpoint.operationId,
            },
          });
        }
      });
    });

    if (documents.length === 0) {
      console.warn('No documents to index');
      return;
    }

    console.log(`Preparing to index ${documents.length} API endpoint documents`);

    // Try to index directly into ChromaDB using the chromadb client
    if (this.chromaClient) {
      try {
        const collectionName = 'api_endpoints';
        
        // Try to get or create collection with embedding function
        let collection;
        let embeddingFunction = null;
        
        // Try to create custom embedding function using transformers.js
        // This is lightweight and doesn't require system dependencies
        try {
          // Use dynamic import with type assertion to avoid TypeScript errors
          // @ts-ignore - transformers.js may not be installed, but we handle that in catch
          const transformersModule = await import('@xenova/transformers');
          const pipeline = (transformersModule as any).pipeline;
          
          if (!pipeline) {
            throw new Error('pipeline not found in @xenova/transformers');
          }
          
          console.log('Loading embedding model (transformers.js)...');
          
          // Use a small, fast embedding model optimized for Node.js
          // 'Xenova/all-MiniLM-L6-v2' is a good balance of speed and quality (384 dimensions)
          const embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
            quantized: true, // Use quantized model for faster loading and smaller size
          });
          
          embeddingFunction = {
            generate: async (texts: string[]) => {
              const embeddings = [];
              for (const text of texts) {
                try {
                  const output = await embedder(text, { pooling: 'mean', normalize: true });
                  // Convert tensor to array
                  const embeddingArray = output.data ? Array.from(output.data) : Array.from(output);
                  embeddings.push(embeddingArray);
                } catch (textError: any) {
                  console.warn(`Failed to generate embedding for text: ${textError.message}`);
                  // Push zero vector as fallback (not ideal, but better than failing completely)
                  embeddings.push(new Array(384).fill(0));
                }
              }
              return embeddings;
            }
          };
          
          console.log('✅ Successfully loaded transformers.js embedding model (Xenova/all-MiniLM-L6-v2)');
        } catch (transformersError: any) {
          console.warn('transformers.js not available, trying chromadb-default-embed:', transformersError.message);
          
          // Fallback to chromadb-default-embed if transformers.js fails
          try {
            // @ts-ignore - chromadb-default-embed may not be installed, but we handle that in catch
            await import('chromadb-default-embed');
            console.log('✅ chromadb-default-embed package is available (fallback)');
            // ChromaDB will use it automatically
            embeddingFunction = null; // Let ChromaDB handle it
          } catch (embedError: any) {
            console.warn('Both transformers.js and chromadb-default-embed unavailable:', embedError.message);
            console.warn('💡 Install @xenova/transformers for local embeddings, or set OPENAI_API_KEY');
            embeddingFunction = null;
          }
        }
        
        try {
          // Check if collection exists
          try {
            // Try to get existing collection without embedding function first
            collection = await this.chromaClient.getCollection({ name: collectionName });
            console.log(`Found existing collection: ${collectionName}`);
            // Clear existing data to avoid duplicates on re-indexing
            try {
              const existingCount = await collection.count();
              if (existingCount > 0) {
                console.log(`Found ${existingCount} existing documents in collection, clearing for fresh index...`);
                // Get all existing IDs and delete them
                try {
                  const allData = await collection.get({ limit: 10000 }); // Get all documents
                  if (allData && allData.ids && Array.isArray(allData.ids) && allData.ids.length > 0) {
                    await collection.delete({ ids: allData.ids });
                    console.log(`✅ Cleared ${allData.ids.length} existing documents`);
                  }
                } catch (deleteError) {
                  console.warn('Could not clear existing documents (might be empty or different structure):', deleteError);
                }
              }
            } catch (clearError) {
              console.warn('Failed to check/clear existing collection, continuing with add:', clearError);
            }
          } catch (getError: any) {
            // Collection doesn't exist, create it
            console.log(`Collection '${collectionName}' does not exist. Creating new collection...`);
            try {
              // Create collection with our custom embedding function if available
              const createOptions: any = { name: collectionName };
              if (embeddingFunction) {
                createOptions.embeddingFunction = embeddingFunction;
                console.log('Creating collection with transformers.js embedding function');
              }
              
              collection = await this.chromaClient.createCollection(createOptions);
              console.log(`✅ Successfully created collection: ${collectionName}`);
            } catch (createErr: any) {
              // If createCollection fails, try getOrCreateCollection
              console.log('createCollection failed, trying getOrCreateCollection...', createErr.message);
              try {
                const getOrCreateOptions: any = { name: collectionName };
                if (embeddingFunction) {
                  getOrCreateOptions.embeddingFunction = embeddingFunction;
                }
                collection = await this.chromaClient.getOrCreateCollection(getOrCreateOptions);
                console.log(`✅ Successfully got/created collection: ${collectionName}`);
              } catch (createErr2: any) {
                throw new Error(`Failed to create collection: ${createErr2.message}`);
              }
            }
          }
        } catch (createError: any) {
          console.error('Failed to get/create collection:', createError);
          throw createError;
        }

        // Prepare documents for ChromaDB
        const ids: string[] = [];
        const metadatas: any[] = [];
        const documents_text: string[] = [];

        documents.forEach((doc, idx) => {
          const uniqueId = `doc_${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 9)}`;
          ids.push(uniqueId);
          metadatas.push(doc.metadata || {});
          documents_text.push(doc.pageContent || doc);
        });

        console.log(`Prepared ${ids.length} documents to add to ChromaDB. First document preview:`, documents_text[0]?.substring(0, 100));

        // Generate embeddings - prioritize OpenAI, then transformers.js, then collection's embedding function
        if (this.embeddings && documents_text.length > 0) {
          try {
            console.log('Generating embeddings using OpenAI...');
            // Generate embeddings
            const embeddings = await this.embeddings.embedDocuments(documents_text);
            console.log(`Generated ${embeddings.length} embeddings, adding to collection...`);
            await collection.add({
              ids,
              embeddings,
              metadatas,
              documents: documents_text,
            });
            console.log(`✅ Successfully indexed ${documents.length} documents with OpenAI embeddings into ChromaDB collection '${collectionName}'`);
          } catch (embedError: any) {
            console.warn('Failed to use OpenAI embeddings (quota exceeded or error):', embedError?.message);
            // Fallback to transformers.js or collection's embedding function
            await this.addDocumentsToCollection(collection, ids, metadatas, documents_text, embeddingFunction, collectionName, documents.length);
          }
        } else {
          // No OpenAI embeddings, use transformers.js or collection's embedding function
          await this.addDocumentsToCollection(collection, ids, metadatas, documents_text, embeddingFunction, collectionName, documents.length);
        }

        // Verify the data was added
        try {
          const finalCount = await collection.count();
          console.log(`✅ Verification: Collection '${collectionName}' now contains ${finalCount} documents`);
          
          // Also verify via listCollections
          try {
            const allCollections = await this.chromaClient.listCollections();
            console.log(`✅ Total collections in ChromaDB: ${allCollections?.length || 0}`);
            if (allCollections && allCollections.length > 0) {
              const collectionNames = allCollections.map((c: any) => c.name || c.id || c).join(', ');
              console.log(`✅ Collection names: ${collectionNames}`);
              
              // Also verify via REST API (try both v2 and v1)
              try {
                const axios = require('axios');
                const chromaUrl = process.env.CHROMA_URL || `http://${process.env.CHROMA_HOST || 'localhost'}:${process.env.CHROMA_PORT || '8000'}`;
                // Try v2 first
                try {
                  const v2Response = await axios.get(`${chromaUrl}/api/v2/collections`, { timeout: 5000 });
                  const v2Collections = Array.isArray(v2Response.data) ? v2Response.data : (v2Response.data?.data || v2Response.data?.collections || []);
                  console.log(`✅ REST API v2 shows ${v2Collections.length} collections: ${v2Collections.map((c: any) => c.name || c.id || c).join(', ')}`);
                } catch (v2Error: any) {
                  // Try v1
                  try {
                    const v1Response = await axios.get(`${chromaUrl}/api/v1/collections`, { timeout: 5000 });
                    const v1Collections = Array.isArray(v1Response.data) ? v1Response.data : (v1Response.data?.data || []);
                    console.log(`✅ REST API v1 shows ${v1Collections.length} collections: ${v1Collections.map((c: any) => c.name || c.id || c).join(', ')}`);
                  } catch (v1Error: any) {
                    console.warn('Could not verify via REST API (endpoints may be deprecated):', v1Error.message);
                  }
                }
              } catch (restError: any) {
                console.warn('Could not verify via REST API:', restError.message);
              }
            }
          } catch (listError: any) {
            console.warn('Could not list collections (this is okay):', listError.message);
          }
        } catch (verifyError: any) {
          console.warn('Could not verify collection count:', verifyError?.message || verifyError);
        }

        // Update vectorStore reference for search
        this.vectorStore = collection;
        console.log(`✅✅✅ Indexing completed successfully! Collection '${collectionName}' is ready.`);
        return; // Successfully indexed in ChromaDB
      } catch (chromaClientError: any) {
        console.error('❌ ChromaDB client indexing failed:', chromaClientError?.message || chromaClientError);
        console.error('Full error:', chromaClientError);
        if (chromaClientError.stack) {
          console.error('Stack trace:', chromaClientError.stack);
        }
        // Continue to LangChain Chroma fallback
      }
    }

    // Try to use ChromaDB via LangChain if embeddings are available
    if (documents.length > 0 && this.embeddings) {
      try {
        // Try to use Chroma vector store first
        if (Chroma && typeof Chroma.fromDocuments === 'function') {
          const chromaUrl = process.env.CHROMA_URL || `http://${process.env.CHROMA_HOST || 'localhost'}:${process.env.CHROMA_PORT || '8000'}`;
          
          try {
            // Try to use existing collection or create new one
            this.vectorStore = await Chroma.fromDocuments(
              documents,
              this.embeddings,
              {
                collectionName: 'api_endpoints',
                url: chromaUrl,
              },
            );
            console.log(`✅ Successfully indexed ${documents.length} API endpoints in ChromaDB collection 'api_endpoints' at ${chromaUrl}`);
          } catch (chromaError: any) {
            console.error('ChromaDB indexing error:', chromaError?.message || chromaError);
            console.warn('Falling back to in-memory store');
            // Fallback to in-memory
            try {
              const langchainCommunity = require('@langchain/community');
              if (langchainCommunity.MemoryVectorStore) {
                this.vectorStore = await langchainCommunity.MemoryVectorStore.fromDocuments(
                  documents,
                  this.embeddings,
                );
                console.log(`Indexed ${documents.length} API endpoints in memory vector store (ChromaDB unavailable)`);
              }
            } catch (fallbackError) {
              console.error('Fallback also failed:', fallbackError);
            }
          }
        } else {
          // Fallback to in-memory
          const langchainCommunity = require('@langchain/community');
          if (langchainCommunity.MemoryVectorStore) {
            this.vectorStore = await langchainCommunity.MemoryVectorStore.fromDocuments(
              documents,
              this.embeddings,
            );
            console.log(`Indexed ${documents.length} API endpoints in memory vector store`);
          } else {
            throw new Error('No vector store available');
          }
        }
      } catch (error) {
        console.warn('Failed to create vector store, using fallback:', error);
        // Fallback storage
        this.vectorStore = {
          documents: documents,
          similaritySearch: (query: string, k: number) => {
            const queryLower = query.toLowerCase();
            return documents
              .filter((doc: any) => doc.pageContent && doc.pageContent.toLowerCase().includes(queryLower))
              .slice(0, k);
          },
        };
      }
    } else if (documents.length > 0) {
      // No embeddings - use simple text-based storage
      this.vectorStore = {
        documents: documents,
        similaritySearch: (query: string, k: number) => {
          const queryLower = query.toLowerCase();
          return documents
            .filter((doc: any) => doc.pageContent && doc.pageContent.toLowerCase().includes(queryLower))
            .slice(0, k);
        },
      };
    }
  }

  /**
   * Helper method to add documents to ChromaDB collection with appropriate embedding handling
   */
  private async addDocumentsToCollection(
    collection: any,
    ids: string[],
    metadatas: any[],
    documents_text: string[],
    embeddingFunction: any,
    collectionName: string,
    documentCount: number,
  ): Promise<void> {
    // If we have a custom embedding function (transformers.js), generate embeddings manually
    if (embeddingFunction && typeof embeddingFunction.generate === 'function') {
      try {
        console.log(`Generating embeddings using transformers.js for ${documents_text.length} documents...`);
        const embeddings = await embeddingFunction.generate(documents_text);
        console.log(`Generated ${embeddings.length} embeddings using transformers.js`);
        
        await collection.add({
          ids,
          embeddings,
          metadatas,
          documents: documents_text,
        });
        console.log(`✅ Successfully indexed ${documentCount} documents into ChromaDB collection '${collectionName}' (using transformers.js embeddings)`);
        return;
      } catch (embedError: any) {
        console.warn('transformers.js embedding generation failed, trying without embeddings:', embedError.message);
        // Fall through to try without embeddings
      }
    }
    
    // Try adding without embeddings - collection should have its own embedding function
    try {
      console.log(`Adding ${documents_text.length} documents to ChromaDB (collection will use its embedding function)...`);
      await collection.add({
        ids,
        metadatas,
        documents: documents_text,
      });
      console.log(`✅ Successfully indexed ${documentCount} documents into ChromaDB collection '${collectionName}' (using collection's embedding function)`);
    } catch (addError: any) {
      if (addError.message && (addError.message.includes('embedding') || addError.message.includes('generate'))) {
        console.error('❌ Embedding function error:', addError.message);
        console.error('💡 Solutions:');
        console.error('   1. Install transformers.js: npm install @xenova/transformers');
        console.error('   2. Set OPENAI_API_KEY for OpenAI embeddings');
        throw new Error(`No embedding function available. ${addError.message}. Install @xenova/transformers or set OPENAI_API_KEY.`);
      }
      throw addError;
    }
  }

  async findSimilarEndpoints(query: string, limit: number = 5): Promise<any[]> {
    if (!this.vectorStore) {
      return [];
    }

    try {
      const results = await this.vectorStore.similaritySearch(query, limit);
      // Handle both Document objects and plain objects
      return results.map((result: any) => {
        if (result.metadata) {
          return result.metadata;
        }
        return result;
      });
    } catch (error) {
      console.warn('Similarity search failed:', error);
      return [];
    }
  }

  async executeApiCall(
    provider: ApiProvider,
    endpointPath: string,
    endpointMethod: string,
    context: Record<string, any>,
    config: Record<string, any> = {},
  ): Promise<any> {
    const endpoint = provider.endpoints.find(
      (e) =>
        e.path === endpointPath && e.method.toUpperCase() === endpointMethod.toUpperCase(),
    );

    if (!endpoint) {
      throw new Error(
        `Endpoint ${endpointMethod} ${endpointPath} not found in provider ${provider.name}`,
      );
    }

    // Get base URL from swagger or use config
    const baseUrl =
      provider.swaggerJson.servers?.[0]?.url ||
      config.baseUrl ||
      'https://api.example.com';

    // Build request parameters using LLM if available
    const requestParams = await this.buildRequestParams(
      endpoint,
      context,
      config,
    );

    // Execute API call
    try {
      const url = `${baseUrl}${this.replacePathParams(endpointPath, requestParams.pathParams || {})}`;
      
      const axiosConfig: any = {
        method: endpointMethod.toLowerCase(),
        url,
        headers: {
          'Content-Type': 'application/json',
          ...(requestParams.headers || {}),
        },
      };

      if (['POST', 'PUT', 'PATCH'].includes(endpointMethod.toUpperCase())) {
        axiosConfig.data = requestParams.body || {};
      }

      if (requestParams.queryParams) {
        axiosConfig.params = requestParams.queryParams;
      }

      const response = await axios(axiosConfig);
      return response.data;
    } catch (error: any) {
      throw new Error(
        `API call failed: ${error.message || 'Unknown error'}`,
      );
    }
  }

  private async buildRequestParams(
    endpoint: ApiEndpoint,
    context: Record<string, any>,
    config: Record<string, any>,
  ): Promise<{
    pathParams?: Record<string, any>;
    queryParams?: Record<string, any>;
    headers?: Record<string, any>;
    body?: any;
  }> {
    const params: any = {
      pathParams: {},
      queryParams: {},
      headers: {},
      body: {},
    };

    // Extract parameters from endpoint definition
    if (endpoint.parameters) {
      endpoint.parameters.forEach((param: any) => {
        const paramName = param.name;
        const paramIn = param.in; // 'path', 'query', 'header'

        // Try to get value from context or config
        const value =
          context[paramName] ||
          config[paramName] ||
          config.params?.[paramName];

        if (value !== undefined) {
          if (paramIn === 'path') {
            params.pathParams[paramName] = value;
          } else if (paramIn === 'query') {
            params.queryParams[paramName] = value;
          } else if (paramIn === 'header') {
            params.headers[paramName] = value;
          }
        }
      });
    }

    // Handle request body
    if (endpoint.requestBody) {
      if (this.llm) {
        // Use LLM to intelligently build request body from context
        try {
          const bodySchema = JSON.stringify(
            endpoint.requestBody.content?.['application/json']?.schema || {},
          );
          const contextStr = JSON.stringify(context);

          const prompt = `Given the following API endpoint request body schema and available context, build the request body JSON.
          
Schema: ${bodySchema}
Context: ${contextStr}

Return only valid JSON, no explanations.`;

          const response = await this.llm.invoke(prompt);
          params.body = JSON.parse(response.content as string);
        } catch {
          // Fallback to config body or empty object
          params.body = config.body || {};
        }
      } else {
        params.body = config.body || {};
      }
    }

    return params;
  }

  private replacePathParams(
    path: string,
    params: Record<string, any>,
  ): string {
    let result = path;
    Object.keys(params).forEach((key) => {
      result = result.replace(`{${key}}`, params[key]);
    });
    return result;
  }

  async suggestApiChain(
    goal: string,
    providers: ApiProvider[],
  ): Promise<any[]> {
    if (!this.vectorStore) {
      await this.indexApiProviders(providers);
    }

    if (!this.llm || !this.vectorStore) {
      return [];
    }

    // Find relevant endpoints
    const relevantEndpoints = await this.findSimilarEndpoints(goal, 10);

    // Use LLM to suggest a chain
    try {
      const endpointsStr = JSON.stringify(relevantEndpoints);
      const prompt = `Given the user's goal: "${goal}", and these available API endpoints:
${endpointsStr}

Suggest a sequence of API calls (chain) that would accomplish this goal. Return a JSON array of endpoint objects with providerId, endpointPath, and endpointMethod.`;

      const response = await this.llm.invoke(prompt);
      return JSON.parse(response.content as string);
    } catch {
      return relevantEndpoints.slice(0, 3);
    }
  }

  /**
   * Create LangChain tools from API providers for agent-based execution
   */
  async createApiTools(providers: ApiProvider[]): Promise<any[]> {
    if (!DynamicStructuredTool) {
      console.warn('LangChain tools not available');
      return [];
    }

    const tools: any[] = [];

    providers.forEach((provider) => {
      provider.endpoints.forEach((endpoint) => {
        const toolName = `${provider.name}_${endpoint.method.toLowerCase()}_${endpoint.path.replace(/\//g, '_').replace(/{|}/g, '')}`;
        
        const tool = new DynamicStructuredTool({
          name: toolName,
          description: `${endpoint.summary || endpoint.description || `Call ${endpoint.method} ${endpoint.path}`}. Provider: ${provider.name}`,
          schema: this.buildToolSchema(endpoint),
          func: async (input: any) => {
            try {
              const result = await this.executeApiCall(
                provider,
                endpoint.path,
                endpoint.method,
                {},
                input,
              );
              return JSON.stringify(result);
            } catch (error: any) {
              return `Error: ${error.message}`;
            }
          },
        });

        tools.push(tool);
      });
    });

    this.apiTools = tools;
    return tools;
  }

  /**
   * Build Zod schema for tool input from endpoint definition
   */
  private buildToolSchema(endpoint: ApiEndpoint): any {
    // Simplified schema - in production, convert OpenAPI schema to Zod
    const fields: any = {};
    
    if (endpoint.parameters) {
      endpoint.parameters.forEach((param: any) => {
        if (param.in === 'query' || param.in === 'path') {
          fields[param.name] = {
            type: param.schema?.type || 'string',
            description: param.description || '',
          };
        }
      });
    }

    if (endpoint.requestBody) {
      const schema = endpoint.requestBody.content?.['application/json']?.schema;
      if (schema && schema.properties) {
        Object.keys(schema.properties).forEach((key) => {
          fields[key] = {
            type: schema.properties[key].type || 'string',
            description: schema.properties[key].description || '',
          };
        });
      }
    }

    // Return a simple object schema (in production, use Zod)
    return {
      type: 'object',
      properties: fields,
      required: endpoint.parameters?.filter((p: any) => p.required).map((p: any) => p.name) || [],
    };
  }

  /**
   * Execute workflow using LangChain agent with tools
   */
  async executeWorkflowWithAgent(
    goal: string,
    providers: ApiProvider[],
    context: Record<string, any> = {},
  ): Promise<any> {
    if (!this.llm || !createReactAgent || !AgentExecutor) {
      throw new Error('LangChain agents not available. Set OPENAI_API_KEY and install langchain packages.');
    }

    // Create tools from API providers
    const tools = await this.createApiTools(providers);
    
    if (tools.length === 0) {
      throw new Error('No API tools available');
    }

    try {
      // Create simple ReAct prompt template
      const reactPrompt = `
You are a helpful assistant that can use available API tools to accomplish tasks.

Use the following format:

Question: the input question you must answer
Thought: you should always think about what to do
Action: the action to take, should be one of [${tools.map((t) => t.name).join(', ')}]
Action Input: the input to the action
Observation: the result of the action
... (this Thought/Action/Action Input/Observation can repeat N times)
Thought: I now know the final answer
Final Answer: the final answer to the original input question

Available tools:
${tools.map((tool) => `- ${tool.name}: ${tool.description}`).join('\n')}

Question: ${goal}
${context && Object.keys(context).length > 0 ? `Context: ${JSON.stringify(context)}\n` : ''}Thought:`;

      // Try to use createReactAgent if available, otherwise use a simpler approach
      let agentExecutor: any;
      
      try {
        // Try to pull the prompt from langchain hub or use a local one
        let promptTemplate: any;
        try {
          if (pull) {
            promptTemplate = await pull('hwchase17/react');
          }
        } catch {
          // Fallback to creating a simple prompt
          const { ChatPromptTemplate } = require('@langchain/core/prompts');
          promptTemplate = ChatPromptTemplate.fromTemplate(reactPrompt);
        }

        const agent = await createReactAgent({
          llm: this.llm,
          tools,
          prompt: promptTemplate,
        });

        agentExecutor = new AgentExecutor({
          agent,
          tools,
          verbose: true,
          maxIterations: 10,
        });
      } catch (agentError) {
        // Fallback: use LLM directly with tool descriptions
        const toolsDescription = tools.map((t) => `${t.name}: ${t.description}`).join('\n');
        const prompt = `${goal}\n\nAvailable API tools:\n${toolsDescription}\n\nUse these tools to accomplish the goal. Return the results as JSON.`;

        const response = await this.llm.invoke(prompt);
        
        // Try to execute tools mentioned in the response
        const toolResults: any[] = [];
        for (const tool of tools.slice(0, 3)) {
          try {
            // Simple heuristic: try the first relevant tools
            if (goal.toLowerCase().includes(tool.name.split('_')[0].toLowerCase())) {
              const result = await tool.func({});
              toolResults.push({
                tool: tool.name,
                result,
              });
            }
          } catch {
            // Skip tool if it fails
          }
        }

        return {
          goal,
          result: response.content,
          toolsUsed: toolResults.map((tr) => tr.tool),
          method: 'llm-direct',
        };
      }

      // Add context to the goal
      const contextualizedGoal = context && Object.keys(context).length > 0
        ? `${goal}\n\nAvailable context: ${JSON.stringify(context)}`
        : goal;

      // Execute agent
      const result = await agentExecutor.invoke({
        input: contextualizedGoal,
      });

      return {
        goal,
        result: result.output,
        intermediateSteps: result.intermediateSteps || [],
        toolsUsed: tools.map((t) => t.name),
        method: 'agent',
      };
    } catch (error: any) {
      throw new Error(`Agent execution failed: ${error.message}`);
    }
  }

  /**
   * Smart API chain execution using agent
   */
  async executeSmartChain(
    goal: string,
    providers: ApiProvider[],
    initialContext: Record<string, any> = {},
  ): Promise<any> {
    // First, try to find similar endpoints
    await this.indexApiProviders(providers);
    const relevantEndpoints = await this.findSimilarEndpoints(goal, 5);

    if (relevantEndpoints.length === 0) {
      throw new Error('No relevant API endpoints found for the given goal');
    }

    // Use agent if available, otherwise fall back to sequential execution
    if (this.llm && createReactAgent && AgentExecutor) {
      return await this.executeWorkflowWithAgent(goal, providers, initialContext);
    } else {
      // Fallback: execute endpoints sequentially
      const results: any[] = [];
      let currentContext = { ...initialContext };

      for (const endpointMeta of relevantEndpoints.slice(0, 3)) {
        const provider = providers.find((p) => p.id === endpointMeta.providerId);
        if (!provider) continue;

        try {
          const result = await this.executeApiCall(
            provider,
            endpointMeta.endpointPath,
            endpointMeta.endpointMethod,
            currentContext,
            {},
          );
          results.push({
            provider: provider.name,
            endpoint: `${endpointMeta.endpointMethod} ${endpointMeta.endpointPath}`,
            result,
          });
          // Merge result into context for next calls
          currentContext = { ...currentContext, ...result };
        } catch (error: any) {
          results.push({
            provider: provider.name,
            endpoint: `${endpointMeta.endpointMethod} ${endpointMeta.endpointPath}`,
            error: error.message,
          });
        }
      }

      return {
        goal,
        results,
        method: 'sequential',
      };
    }
  }
}

