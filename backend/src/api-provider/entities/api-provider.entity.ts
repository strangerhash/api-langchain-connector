export interface ApiProvider {
  id: string;
  name: string;
  swaggerJson: any;
  createdAt: Date;
  endpoints: ApiEndpoint[];
}

export interface ApiEndpoint {
  path: string;
  method: string;
  operationId?: string;
  summary?: string;
  description?: string;
  parameters?: any[];
  requestBody?: any;
  responses?: any;
}

