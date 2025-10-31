import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ApiProviderModule } from './api-provider/api-provider.module';
import { WorkflowModule } from './workflow/workflow.module';
import { LangchainModule } from './langchain/langchain.module';
import { ChromadbModule } from './chromadb/chromadb.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ApiProviderModule,
    WorkflowModule,
    LangchainModule,
    ChromadbModule,
  ],
})
export class AppModule {}

