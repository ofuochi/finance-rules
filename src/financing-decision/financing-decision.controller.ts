import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';

import {
  FinancingDecisionRequestDto,
  FinancingDecisionResponseDto,
  PartnerIdParamDto,
  type FinancingDecisionResponse,
} from './dto/financing-decision.dto';
import { FinancingDecisionService } from './financing-decision.service';

const FINANCING_DECISION_REQUEST_EXAMPLE = {
  amount: 150000,
  attributes: {
    paymentMethod: 'google_wallet',
    businessType: 'hotel',
    state: 'CA',
  },
  termMonths: 12,
  paymentFrequency: 'monthly',
};

const FINANCING_DECISION_FINANCEABLE_RESPONSE_EXAMPLE = {
  partnerId: 'demo_agency',
  financeable: true,
  evaluatedInput: {
    amount: 1200,
    termMonths: 12,
    paymentFrequency: 'monthly',
    attributes: {
      paymentMethod: 'ach',
      businessType: 'retail',
      state: 'CA',
    },
  },
  appliedDefaults: {
    termMonths: true,
    paymentFrequency: true,
  },
  errors: [],
  requiredActions: [],
  summary: {
    totalAmount: 1200,
    termMonths: 12,
    paymentFrequency: 'monthly',
    installmentCount: 12,
    standardInstallmentAmount: 100,
    installments: [
      { installmentNumber: 1, dueInMonths: 0, amount: 100 },
      { installmentNumber: 2, dueInMonths: 1, amount: 100 },
    ],
  },
};

const FINANCING_DECISION_NON_FINANCEABLE_RESPONSE_EXAMPLE = {
  partnerId: 'demo_agency',
  financeable: false,
  evaluatedInput: {
    amount: 150000,
    termMonths: 12,
    paymentFrequency: 'monthly',
    attributes: {
      paymentMethod: 'google_wallet',
      businessType: 'hotel',
    },
  },
  appliedDefaults: {
    termMonths: true,
    paymentFrequency: true,
  },
  errors: [
    {
      ruleId: 'deny_google_wallet_hotel_over_100k',
      code: 'RULE_DENIED',
      message:
        'Google Wallet payments above $100,000 are not financeable for hotel policies.',
    },
  ],
  requiredActions: [],
  summary: null,
};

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
  @ApiBody({
    type: FinancingDecisionRequestDto,
    required: true,
    examples: {
      default: {
        summary: 'Financing decision request',
        value: FINANCING_DECISION_REQUEST_EXAMPLE,
      },
    },
  })
  @ApiOkResponse({
    description: 'Financing eligibility decision result',
    content: {
      'application/json': {
        examples: {
          financeable: {
            summary: 'Financeable decision',
            value: FINANCING_DECISION_FINANCEABLE_RESPONSE_EXAMPLE,
          },
          nonFinanceable: {
            summary: 'Non-financeable decision',
            value: FINANCING_DECISION_NON_FINANCEABLE_RESPONSE_EXAMPLE,
          },
        },
      },
    },
  })
  @ZodResponse({ status: 200, type: FinancingDecisionResponseDto })
  async createDecision(
    @Param() params: PartnerIdParamDto,
    @Body() body: FinancingDecisionRequestDto,
  ): Promise<FinancingDecisionResponse> {
    return this.financingDecisionService.evaluate(params.partnerId, body);
  }
}
