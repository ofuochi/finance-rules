import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ZodSerializerInterceptor, ZodValidationPipe } from 'nestjs-zod';

import { ResponseTimeInterceptor } from './common/interceptors/response-time.interceptor';
import { FinancingDecisionModule } from './financing-decision/financing-decision.module';
import { RulesConfigModule } from './rules-config/rules-config.module';

@Module({
  imports: [RulesConfigModule, FinancingDecisionModule],
  providers: [
    {
      provide: APP_PIPE,
      useClass: ZodValidationPipe,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ZodSerializerInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseTimeInterceptor,
    },
  ],
})
export class AppModule {}
