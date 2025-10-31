import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class ChromadbService {
  private chromaUrl: string;

  constructor() {
    this.chromaUrl = process.env.CHROMA_URL || `http://${process.env.CHROMA_HOST || 'localhost'}:${process.env.CHROMA_PORT || '8000'}`;
    console.log(`ChromaDB Service initialized with URL: ${this.chromaUrl}`);
  }
  
  async checkConnection(): Promise<boolean> {
    try {
      // Try v2 API first (ChromaDB newer versions)
      try {
        const response = await axios.get(`${this.chromaUrl}/api/v2/heartbeat`, { timeout: 5000 });
        return response.status === 200;
      } catch (v2Error: any) {
        // Fallback to v1
        try {
          const response = await axios.get(`${this.chromaUrl}/api/v1/heartbeat`, { timeout: 5000 });
          return response.status === 200;
        } catch (v1Error: any) {
          console.warn('ChromaDB heartbeat check failed (both v1 and v2):', v1Error.message);
          return false;
        }
      }
    } catch (error: any) {
      console.warn('ChromaDB heartbeat check failed:', error.message);
      return false;
    }
  }

  private async makeRequest(method: 'get' | 'post', v2Path: string, v1Path: string, data?: any): Promise<any> {
    try {
      // Try v2 API first
      if (method === 'get') {
        const response = await axios.get(`${this.chromaUrl}/api/v2${v2Path}`);
        return response.data;
      } else {
        const response = await axios.post(`${this.chromaUrl}/api/v2${v2Path}`, data);
        return response.data;
      }
    } catch (v2Error: any) {
      // Fallback to v1 if v2 fails
      try {
        if (method === 'get') {
          const response = await axios.get(`${this.chromaUrl}/api/v1${v1Path}`);
          return response.data;
        } else {
          const response = await axios.post(`${this.chromaUrl}/api/v1${v1Path}`, data);
          return response.data;
        }
      } catch (v1Error: any) {
        throw v2Error; // Throw the v2 error as it's more informative
      }
    }
  }

  async getCollections(): Promise<any> {
    try {
      // Try v2 API first (newer ChromaDB versions use v2)
      try {
        const response = await axios.get(`${this.chromaUrl}/api/v2/collections`, { timeout: 5000 });
        const data = response.data;
        
        // Handle different response formats
        if (Array.isArray(data)) {
          console.log(`Found ${data.length} collections via v2 API`);
          return data;
        } else if (data && Array.isArray(data.data)) {
          console.log(`Found ${data.data.length} collections via v2 API (nested data)`);
          return data.data;
        } else if (data && Array.isArray(data.collections)) {
          console.log(`Found ${data.collections.length} collections via v2 API (collections key)`);
          return data.collections;
        }
        return data || [];
      } catch (v2Error: any) {
        const v2Status = v2Error.response?.status;
        console.warn('ChromaDB v2 collections endpoint failed:', v2Status || v2Error.message);
        
        // Try v1 as fallback (only if v2 is 404, not if it's 410 Gone)
        if (v2Status !== 410) {
          try {
            const response = await axios.get(`${this.chromaUrl}/api/v1/collections`, { timeout: 5000 });
            const data = response.data;
            if (Array.isArray(data)) {
              console.log(`Found ${data.length} collections via v1 API`);
              return data;
            } else if (data && Array.isArray(data.data)) {
              return data.data;
            } else if (data && Array.isArray(data.collections)) {
              return data.collections;
            }
            return data || [];
          } catch (v1Error: any) {
            const v1Status = v1Error.response?.status;
            // If both fail with 404, it might just mean no collections exist yet
            if (v1Status === 404 || v2Status === 404) {
              console.info('No collections found in ChromaDB (empty database)');
              return [];
            }
            // 410 means Gone - endpoint deprecated
            if (v1Status === 410 || v2Status === 410) {
              console.info('ChromaDB API endpoint deprecated (410), database might be empty');
              return [];
            }
            // Return empty array for other errors too, don't fail
            console.warn('Both v1 and v2 API calls failed, returning empty array');
            return [];
          }
        } else {
          // v2 returned 410, don't try v1
          console.info('ChromaDB v2 endpoint deprecated (410), returning empty array');
          return [];
        }
      }
    } catch (error: any) {
      console.warn('ChromaDB getCollections error, returning empty array:', error.message);
      return [];
    }
  }

  async getCollection(name: string): Promise<any> {
    try {
      return await this.makeRequest('get', `/collections/${name}`, `/collections/${name}`);
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message;
      throw new Error(`Failed to get collection: ${errorMessage}`);
    }
  }

  async queryCollection(
    collectionName: string,
    queryTexts: string[],
    nResults: number = 5,
  ): Promise<any> {
    try {
      // Get collection first to get its ID
      const collection = await this.getCollection(collectionName);
      const collectionId = collection.id || collectionName;
      
      return await this.makeRequest(
        'post',
        `/collections/${collectionId}/query`,
        `/collections/${collectionId}/query`,
        {
          query_texts: queryTexts,
          n_results: nResults,
        }
      );
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message;
      throw new Error(`Failed to query collection: ${errorMessage}`);
    }
  }

  async getCollectionCount(collectionName: string): Promise<number> {
    try {
      const collection = await this.getCollection(collectionName);
      const collectionId = collection.id || collectionName;
      
      const result = await this.makeRequest(
        'post',
        `/collections/${collectionId}/count`,
        `/collections/${collectionId}/count`,
        {}
      );
      return typeof result === 'number' ? result : (result.count || 0);
    } catch (error: any) {
      return 0;
    }
  }

  async searchByEmbedding(
    collectionName: string,
    queryEmbeddings: number[][],
    nResults: number = 5,
  ): Promise<any> {
    try {
      const collection = await this.getCollection(collectionName);
      const collectionId = collection.id || collectionName;
      
      return await this.makeRequest(
        'post',
        `/collections/${collectionId}/query`,
        `/collections/${collectionId}/query`,
        {
          query_embeddings: queryEmbeddings,
          n_results: nResults,
        }
      );
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message;
      throw new Error(`Failed to search: ${errorMessage}`);
    }
  }

  async getCollectionItems(
    collectionName: string,
    limit: number = 100,
    offset: number = 0,
  ): Promise<any> {
    try {
      const collection = await this.getCollection(collectionName);
      const collectionId = collection.id || collectionName;
      
      return await this.makeRequest(
        'post',
        `/collections/${collectionId}/get`,
        `/collections/${collectionId}/get`,
        {
          limit,
          offset,
        }
      );
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message;
      throw new Error(`Failed to get items: ${errorMessage}`);
    }
  }

  async getStats(): Promise<any> {
    try {
      const collections = await this.getCollections();
      
      // Handle different response formats from ChromaDB
      const collectionsList = Array.isArray(collections) 
        ? collections 
        : (collections?.collections || collections?.items || []);
      
      const stats = {
        totalCollections: collectionsList?.length || 0,
        collections: [],
      };

      // If no collections, return empty stats
      if (!collectionsList || collectionsList.length === 0) {
        return stats;
      }

      for (const collection of collectionsList) {
        try {
          const collectionName = collection.name || collection.id || collection;
          if (!collectionName) continue;
          
          const count = await this.getCollectionCount(collectionName);
          stats.collections.push({
            name: collectionName,
            count: count,
            metadata: collection.metadata || {},
          });
        } catch (err: any) {
          const collectionName = collection.name || collection.id || collection;
          if (collectionName) {
            stats.collections.push({
              name: collectionName,
              count: 'unknown',
              metadata: collection.metadata || {},
            });
          }
        }
      }

      return stats;
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message;
      console.error(`ChromaDB getStats error:`, errorMessage);
      
      // Return empty stats instead of failing if collections endpoint fails
      if (error.message?.includes('404') || error.response?.status === 404) {
        return {
          totalCollections: 0,
          collections: [],
        };
      }
      
      throw new Error(`Failed to get stats: ${errorMessage}`);
    }
  }
}

