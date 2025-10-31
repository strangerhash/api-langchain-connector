import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { ApiProvider, ApiEndpoint } from './entities/api-provider.entity';
import { CreateApiProviderDto } from './dto/create-api-provider.dto';

@Injectable()
export class ApiProviderService {
  private providers: Map<string, ApiProvider> = new Map();

  create(createDto: CreateApiProviderDto): ApiProvider {
    const id = uuidv4();
    const endpoints = this.extractEndpoints(createDto.swaggerJson);
    
    const provider: ApiProvider = {
      id,
      name: createDto.name,
      swaggerJson: createDto.swaggerJson,
      createdAt: new Date(),
      endpoints,
    };

    this.providers.set(id, provider);
    return provider;
  }

  findAll(): ApiProvider[] {
    return Array.from(this.providers.values());
  }

  findOne(id: string): ApiProvider | undefined {
    return this.providers.get(id);
  }

  delete(id: string): boolean {
    return this.providers.delete(id);
  }

  private extractEndpoints(swaggerJson: any): ApiEndpoint[] {
    const endpoints: ApiEndpoint[] = [];
    
    if (!swaggerJson.paths) {
      return endpoints;
    }

    for (const [path, methods] of Object.entries(swaggerJson.paths)) {
      for (const [method, details] of Object.entries(methods as any)) {
        if (['get', 'post', 'put', 'delete', 'patch'].includes(method.toLowerCase())) {
          endpoints.push({
            path,
            method: method.toUpperCase(),
            operationId: (details as any).operationId,
            summary: (details as any).summary,
            description: (details as any).description,
            parameters: (details as any).parameters || [],
            requestBody: (details as any).requestBody,
            responses: (details as any).responses,
          });
        }
      }
    }

    return endpoints;
  }
}

