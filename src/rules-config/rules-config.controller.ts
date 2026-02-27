import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';

import {
  PartnerIdParamDto,
  RulesConfigResponseDto,
  UpsertRulesConfigDto,
  type RulesConfigResponse,
} from './dto/rules-config.dto';
import { RulesConfigService } from './rules-config.service';

const UPSERT_RULES_CONFIG_REQUEST_EXAMPLE = {
  fields: {
    paymentMethod: {
      type: 'string',
      required: true,
      enumValues: ['google_wallet', 'credit_card', 'ach'],
      description: 'How the insured plans to pay',
    },
    businessType: {
      type: 'string',
      required: true,
      description: 'Business category',
    },
    state: {
      type: 'string',
      required: false,
      description: 'US state where policy is written',
    },
  },
  rules: [
    {
      id: 'deny_google_wallet_hotel_over_100k',
      effect: 'deny',
      match: 'all',
      conditions: [
        {
          field: 'attributes.paymentMethod',
          operator: 'eq',
          value: 'google_wallet',
        },
        {
          field: 'attributes.businessType',
          operator: 'eq',
          value: 'hotel',
        },
        {
          field: 'amount',
          operator: 'gt',
          value: 100000,
        },
      ],
      message:
        'Google Wallet payments above $100,000 are not financeable for hotel policies.',
    },
  ],
  financing: {
    defaultTermMonths: 12,
    defaultPaymentFrequency: 'monthly',
    allowedTermMonths: [6, 12],
    allowedPaymentFrequencies: ['monthly', 'quarterly'],
  },
};

const RULES_CONFIG_RESPONSE_EXAMPLE = {
  partnerId: 'demo_agency',
  ...UPSERT_RULES_CONFIG_REQUEST_EXAMPLE,
};

@ApiTags('rules-config')
@Controller('partners/:partnerId/rules-config')
export class RulesConfigController {
  constructor(private readonly rulesConfigService: RulesConfigService) {}

  @Get()
  @ApiOperation({
    summary: 'Fetch a partner rules config',
    description:
      'Returns the configurable fields, business rules, and financing defaults for a partner.',
  })
  @ApiOkResponse({
    description: 'Partner rules config',
    content: {
      'application/json': {
        example: RULES_CONFIG_RESPONSE_EXAMPLE,
      },
    },
  })
  @ZodResponse({ type: RulesConfigResponseDto })
  getRulesConfig(
    @Param() params: PartnerIdParamDto,
  ): RulesConfigResponse {
    return this.rulesConfigService.getRulesConfig(params.partnerId);
  }

  @Put()
  @ApiOperation({
    summary: 'Create or replace a partner rules config',
    description:
      'Stores rules in memory only (no persistence across application restart).',
  })
  @ApiBody({
    type: UpsertRulesConfigDto,
    required: true,
    examples: {
      default: {
        summary: 'Partner rules config',
        value: UPSERT_RULES_CONFIG_REQUEST_EXAMPLE,
      },
    },
  })
  @ApiOkResponse({
    description: 'Persisted partner rules config (in-memory)',
    content: {
      'application/json': {
        example: RULES_CONFIG_RESPONSE_EXAMPLE,
      },
    },
  })
  @ZodResponse({ type: RulesConfigResponseDto })
  putRulesConfig(
    @Param() params: PartnerIdParamDto,
    @Body() body: UpsertRulesConfigDto,
  ): RulesConfigResponse {
    return this.rulesConfigService.upsertRulesConfig(params.partnerId, body);
  }
}
