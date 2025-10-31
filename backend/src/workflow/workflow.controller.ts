import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { WorkflowService } from './workflow.service';
import { CreateWorkflowDto } from './dto/create-workflow.dto';

@ApiTags('Workflows')
@Controller('workflows')
export class WorkflowController {
  constructor(private readonly workflowService: WorkflowService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new workflow' })
  create(@Body() createWorkflowDto: CreateWorkflowDto) {
    return this.workflowService.create(createWorkflowDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all workflows' })
  findAll() {
    return this.workflowService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get workflow by ID' })
  findOne(@Param('id') id: string) {
    return this.workflowService.findOne(id);
  }

  @Post(':id/execute')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Execute a workflow' })
  execute(
    @Param('id') id: string,
    @Body() inputs: Record<string, any>,
  ) {
    return this.workflowService.execute(id, inputs);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete workflow' })
  remove(@Param('id') id: string) {
    this.workflowService.delete(id);
    return { message: 'Workflow deleted successfully' };
  }

  @Post('smart-execute')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Execute a smart workflow using LangChain agent' })
  async smartExecute(
    @Body() body: { goal: string; context?: Record<string, any> },
  ) {
    return this.workflowService.smartExecute(body.goal, body.context || {});
  }
}

