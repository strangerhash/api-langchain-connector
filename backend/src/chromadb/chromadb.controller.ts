import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ChromadbService } from './chromadb.service';

@ApiTags('ChromaDB Admin')
@Controller('chromadb')
export class ChromadbController {
  constructor(private readonly chromadbService: ChromadbService) {}

  @Get('collections')
  @ApiOperation({ summary: 'Get all ChromaDB collections' })
  async getCollections() {
    try {
      const collections = await this.chromadbService.getCollections();
      console.log('ChromaDB collections retrieved:', collections.length);
      return collections;
    } catch (error: any) {
      console.error('Error getting collections:', error);
      throw new HttpException(
        {
          message: error.message || 'Failed to get collections',
          error: 'Internal Server Error',
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('collections/:name')
  @ApiOperation({ summary: 'Get a specific collection details' })
  async getCollection(@Param('name') name: string) {
    return this.chromadbService.getCollection(name);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get ChromaDB statistics' })
  async getStats() {
    try {
      // Check connection first
      const isConnected = await this.chromadbService.checkConnection();
      if (!isConnected) {
        console.warn('ChromaDB connection check failed, but continuing with stats request');
      }
      return await this.chromadbService.getStats();
    } catch (error: any) {
      throw new HttpException(
        {
          message: error.message || 'Failed to get stats',
          error: 'Internal Server Error',
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('collections/:name/query')
  @ApiOperation({ summary: 'Query a collection with text' })
  async queryCollection(
    @Param('name') name: string,
    @Body() body: { queryTexts: string[]; nResults?: number },
  ) {
    return this.chromadbService.queryCollection(
      name,
      body.queryTexts,
      body.nResults || 5,
    );
  }

  @Get('collections/:name/items')
  @ApiOperation({ summary: 'Get items from a collection' })
  async getCollectionItems(
    @Param('name') name: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.chromadbService.getCollectionItems(
      name,
      limit || 100,
      offset || 0,
    );
  }

  @Get('debug')
  @ApiOperation({ summary: 'Debug ChromaDB connection and status' })
  async debug() {
    try {
      const isConnected = await this.chromadbService.checkConnection();
      let collections = [];
      let stats = null;
      
      try {
        collections = await this.chromadbService.getCollections();
        stats = await this.chromadbService.getStats();
      } catch (statsError: any) {
        console.warn('Could not get stats/collections:', statsError.message);
      }
      
      // Also try direct ChromaDB API call
      let directCollections = null;
      try {
        const axios = require('axios');
        const chromaUrl = process.env.CHROMA_URL || `http://${process.env.CHROMA_HOST || 'localhost'}:${process.env.CHROMA_PORT || '8000'}`;
        const response = await axios.get(`${chromaUrl}/api/v2/collections`, { timeout: 5000 });
        directCollections = response.data;
      } catch (directError: any) {
        console.warn('Direct ChromaDB API call failed:', directError.message);
      }
      
      return {
        connected: isConnected,
        collectionsCount: Array.isArray(collections) ? collections.length : 0,
        collections: collections,
        directCollections: directCollections,
        stats: stats,
        chromaUrl: process.env.CHROMA_URL || `http://${process.env.CHROMA_HOST || 'localhost'}:${process.env.CHROMA_PORT || '8000'}`,
        env: {
          CHROMA_URL: process.env.CHROMA_URL,
          CHROMA_HOST: process.env.CHROMA_HOST,
          CHROMA_PORT: process.env.CHROMA_PORT,
        },
      };
    } catch (error: any) {
      return {
        connected: false,
        error: error.message || error,
        chromaUrl: process.env.CHROMA_URL || `http://${process.env.CHROMA_HOST || 'localhost'}:${process.env.CHROMA_PORT || '8000'}`,
      };
    }
  }
}

