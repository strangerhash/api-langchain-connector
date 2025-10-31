import { Module } from '@nestjs/common';
import { WorkflowController } from './workflow.controller';
import { WorkflowService } from './workflow.service';
import { LangchainModule } from '../langchain/langchain.module';
import { ApiProviderModule } from '../api-provider/api-provider.module';

@Module({
  imports: [LangchainModule, ApiProviderModule],
  controllers: [WorkflowController],
  providers: [WorkflowService],
  exports: [WorkflowService],
})
export class WorkflowModule {}

