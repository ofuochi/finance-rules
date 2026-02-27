import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';

import {
  PartnerIdParamDto,
  RulesConfigResponseDto,
  UpsertRulesConfigDto,
  type RulesConfigResponse,
} from './dto/rules-config.dto';
import { RulesConfigService } from './rules-config.service';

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
  @ZodResponse({ type: RulesConfigResponseDto })
  putRulesConfig(
    @Param() params: PartnerIdParamDto,
    @Body() body: UpsertRulesConfigDto,
  ): RulesConfigResponse {
    return this.rulesConfigService.upsertRulesConfig(params.partnerId, body);
  }
}
