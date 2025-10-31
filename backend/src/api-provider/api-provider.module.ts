import { Module } from '@nestjs/common';
import { ApiProviderController } from './api-provider.controller';
import { ApiProviderService } from './api-provider.service';
import { LangchainModule } from '../langchain/langchain.module';

@Module({
  imports: [LangchainModule],
  controllers: [ApiProviderController],
  providers: [ApiProviderService],
  exports: [ApiProviderService],
})
export class ApiProviderModule {}

