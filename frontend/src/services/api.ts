import axios from 'axios';
import { ApiProvider, Workflow, CreateWorkflowDto } from '../types';

// Get API URL from environment or use default
const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

// Add request interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ERR_NETWORK' || error.code === 'ERR_SOCKET_NOT_CONNECTED') {
      error.message = `Cannot connect to backend server at ${API_BASE_URL}. Please make sure the backend is running.`;
    }
    return Promise.reject(error);
  }
);

export const apiProviderService = {
  async uploadSwagger(file: File, name: string): Promise<ApiProvider> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', name);
    
    // Use a separate axios instance without default headers for file upload
    const uploadApi = axios.create({
      baseURL: API_BASE_URL,
      timeout: 60000, // 60 second timeout for file uploads
      // Don't set Content-Type - axios will automatically set multipart/form-data with boundary
    });
    
    // Add error handling interceptor
    uploadApi.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.code === 'ERR_NETWORK' || error.code === 'ERR_SOCKET_NOT_CONNECTED') {
          error.message = `Cannot connect to backend server at ${API_BASE_URL}. Please make sure the backend is running on port 3000.`;
        } else if (error.code === 'ECONNREFUSED') {
          error.message = `Connection refused. Is the backend server running at ${API_BASE_URL}?`;
        }
        return Promise.reject(error);
      }
    );
    
    try {
      const response = await uploadApi.post('/api-providers', formData, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            console.log(`Upload progress: ${percentCompleted}%`);
          }
        },
      });
      return response.data;
    } catch (error: any) {
      // Enhance error message
      if (error.code === 'ERR_SOCKET_NOT_CONNECTED' || error.code === 'ERR_NETWORK') {
        throw new Error(`Cannot connect to backend. Please ensure the NestJS backend is running on ${API_BASE_URL}`);
      }
      throw error;
    }
  },

  async getAll(): Promise<ApiProvider[]> {
    const response = await api.get('/api-providers');
    return response.data;
  },

  async getById(id: string): Promise<ApiProvider> {
    const response = await api.get(`/api-providers/${id}`);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/api-providers/${id}`);
  },

  async reindex(): Promise<any> {
    const response = await api.post('/api-providers/reindex');
    return response.data;
  },
};

export const workflowService = {
  async create(workflow: CreateWorkflowDto): Promise<Workflow> {
    const response = await api.post('/workflows', workflow);
    return response.data;
  },

  async getAll(): Promise<Workflow[]> {
    const response = await api.get('/workflows');
    return response.data;
  },

  async getById(id: string): Promise<Workflow> {
    const response = await api.get(`/workflows/${id}`);
    return response.data;
  },

  async execute(id: string, inputs: Record<string, any> = {}): Promise<any> {
    const response = await api.post(`/workflows/${id}/execute`, inputs);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/workflows/${id}`);
  },

  async smartExecute(goal: string, context: Record<string, any> = {}): Promise<any> {
    const response = await api.post('/workflows/smart-execute', { goal, context });
    return response.data;
  },
};

export const chromadbService = {
  async getCollections(): Promise<any> {
    const response = await api.get('/chromadb/collections');
    return response.data;
  },

  async getCollection(name: string): Promise<any> {
    const response = await api.get(`/chromadb/collections/${name}`);
    return response.data;
  },

  async getStats(): Promise<any> {
    const response = await api.get('/chromadb/stats');
    return response.data;
  },

  async queryCollection(name: string, queryTexts: string[], nResults: number = 5): Promise<any> {
    const response = await api.post(`/chromadb/collections/${name}/query`, {
      queryTexts,
      nResults,
    });
    return response.data;
  },

  async getCollectionItems(name: string, limit: number = 100, offset: number = 0): Promise<any> {
    const response = await api.get(`/chromadb/collections/${name}/items`, {
      params: { limit, offset },
    });
    return response.data;
  },
};
