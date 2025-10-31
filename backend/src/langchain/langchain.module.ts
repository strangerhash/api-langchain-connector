import { Module, forwardRef } from '@nestjs/common';
import { LangchainService } from './langchain.service';

@Module({
  providers: [LangchainService],
  exports: [LangchainService],
})
export class LangchainModule {}

