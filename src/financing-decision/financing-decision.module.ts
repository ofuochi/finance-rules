import { Module } from '@nestjs/common';

import { FinancingDecisionController } from './financing-decision.controller';
import { FinancingDecisionService } from './financing-decision.service';
import { InstallmentService } from './installment.service';
import { RuleEvaluatorService } from './rule-evaluator.service';
import { RulesConfigModule } from '../rules-config/rules-config.module';

@Module({
  imports: [RulesConfigModule],
  controllers: [FinancingDecisionController],
  providers: [RuleEvaluatorService, InstallmentService, FinancingDecisionService],
})
export class FinancingDecisionModule {}
