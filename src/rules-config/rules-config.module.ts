import { Module } from '@nestjs/common';

import { RulesConfigController } from './rules-config.controller';
import { RulesConfigService } from './rules-config.service';

@Module({
  controllers: [RulesConfigController],
  providers: [RulesConfigService],
  exports: [RulesConfigService],
})
export class RulesConfigModule {}
