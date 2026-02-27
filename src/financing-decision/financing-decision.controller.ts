import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';

import {
  FinancingDecisionRequestDto,
  FinancingDecisionResponseDto,
  PartnerIdParamDto,
  type FinancingDecisionResponse,
} from './dto/financing-decision.dto';
import { FinancingDecisionService } from './financing-decision.service';

@ApiTags('financing-decisions')
@Controller('partners/:partnerId/financing-decisions')
export class FinancingDecisionController {
  constructor(
    private readonly financingDecisionService: FinancingDecisionService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Evaluate whether a policy payment is financeable',
    description:
      'Applies partner-configured rule definitions and returns financing terms or decision errors.',
  })
  @ZodResponse({ status: 200, type: FinancingDecisionResponseDto })
  async createDecision(
    @Param() params: PartnerIdParamDto,
    @Body() body: FinancingDecisionRequestDto,
  ): Promise<FinancingDecisionResponse> {
    return this.financingDecisionService.evaluate(params.partnerId, body);
  }
}
