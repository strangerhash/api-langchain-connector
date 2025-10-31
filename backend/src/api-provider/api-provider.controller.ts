import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { ApiProviderService } from './api-provider.service';
import { CreateApiProviderDto } from './dto/create-api-provider.dto';
import { LangchainService } from '../langchain/langchain.service';

@ApiTags('API Providers')
@Controller('api-providers')
export class ApiProviderController {
  constructor(
    private readonly apiProviderService: ApiProviderService,
    private readonly langchainService: LangchainService,
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload Swagger JSON file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        name: {
          type: 'string',
        },
      },
    },
  })
  async create(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB
          // Remove strict file type validator - we'll validate manually
        ],
        fileIsRequired: false,
      }),
    )
    file: Express.Multer.File | undefined,
    @Req() request: Request,
  ) {
    console.log('File upload received:', {
      hasFile: !!file,
      fileName: file?.originalname,
      fileSize: file?.size,
      mimetype: file?.mimetype,
      hasBuffer: !!file?.buffer,
      bufferLength: file?.buffer?.length,
      body: request.body,
    });

    if (!file) {
      console.error('No file received in request');
      throw new Error('No file uploaded. Please select a JSON file.');
    }

    // Validate file extension manually (more reliable than mimetype)
    const fileName = file.originalname?.toLowerCase() || '';
    const isValidExtension = fileName.endsWith('.json') || fileName.endsWith('.yaml') || fileName.endsWith('.yml');
    
    if (!isValidExtension) {
      throw new Error('Invalid file type. Please upload a JSON, YAML, or YML file.');
    }

    if (!file.buffer || file.buffer.length === 0) {
      console.error('File buffer is empty');
      throw new Error('File buffer is empty. The file may be corrupted.');
    }

    let swaggerJson: any;
    try {
      const fileContent = file.buffer.toString('utf-8');
      console.log('File content length:', fileContent.length);
      console.log('File content preview (first 200 chars):', fileContent.substring(0, 200));
      
      swaggerJson = JSON.parse(fileContent);
      console.log('JSON parsed successfully');
    } catch (error: any) {
      console.error('JSON parse error:', error);
      throw new Error(`Invalid JSON file: ${error?.message || 'Failed to parse JSON. Please ensure the file is valid JSON.'}`);
    }

    // Extract name from request body (multipart form data fields are in request.body)
    let name = 'Untitled API';
    if (request.body && request.body.name) {
      name = request.body.name;
      console.log('Name from form data:', name);
    }

    // Fallback to filename if name not provided
    if ((!name || name === 'Untitled API') && file.originalname) {
      name = file.originalname.replace(/\.(json|yaml|yml)$/i, '') || 'Untitled API';
      console.log('Using filename as name:', name);
    }

    const createDto: CreateApiProviderDto = {
      name: name.trim() || 'Untitled API',
      swaggerJson,
    };
    
    console.log('Creating API provider with name:', createDto.name);
    const provider = this.apiProviderService.create(createDto);
    console.log(`✅ Created API provider "${provider.name}" with ${provider.endpoints?.length || 0} endpoints`);
    
    // Index the provider in ChromaDB after creation
    try {
      console.log('Starting ChromaDB indexing...');
      const allProviders = this.apiProviderService.findAll();
      console.log(`Indexing ${allProviders.length} total providers into ChromaDB...`);
      await this.langchainService.indexApiProviders(allProviders);
      console.log(`✅ Successfully indexed API provider "${provider.name}" and all other providers in ChromaDB`);
    } catch (error: any) {
      console.error('❌ Failed to index API provider in ChromaDB:', error?.message || error);
      if (error.stack) {
        console.error('Stack trace:', error.stack);
      }
      // Don't fail the request if indexing fails
    }
    
    return provider;
  }

  @Get()
  @ApiOperation({ summary: 'Get all API providers' })
  findAll() {
    return this.apiProviderService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get API provider by ID' })
  findOne(@Param('id') id: string) {
    return this.apiProviderService.findOne(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete API provider' })
  async remove(@Param('id') id: string) {
    this.apiProviderService.delete(id);
    
    // Re-index remaining providers
    try {
      const allProviders = this.apiProviderService.findAll();
      await this.langchainService.indexApiProviders(allProviders);
    } catch (error: any) {
      console.error('Failed to re-index after delete:', error);
    }
    
    return { message: 'API provider deleted successfully' };
  }

  @Post('reindex')
  @ApiOperation({ summary: 'Re-index all API providers into ChromaDB' })
  async reindex() {
    try {
      const allProviders = this.apiProviderService.findAll();
      await this.langchainService.indexApiProviders(allProviders);
      return { 
        message: 'Successfully re-indexed all API providers',
        count: allProviders.length 
      };
    } catch (error: any) {
      throw new Error(`Failed to re-index: ${error.message}`);
    }
  }
}

