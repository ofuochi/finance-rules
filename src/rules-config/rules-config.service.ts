import { Injectable, NotFoundException } from '@nestjs/common';

import { DEFAULT_PARTNER_CONFIGS } from './default-config';
import {
  RulesConfigBodySchema,
  RulesConfigResponse,
} from './dto/rules-config.dto';

@Injectable()
export class RulesConfigService {
  private readonly configs = new Map<string, RulesConfigResponse>();

  constructor() {
    Object.entries(DEFAULT_PARTNER_CONFIGS).forEach(([partnerId, config]) => {
      const parsed = RulesConfigBodySchema.parse(config);
      this.configs.set(partnerId, { partnerId, ...parsed });
    });
  }

  getRulesConfig(partnerId: string): RulesConfigResponse {
    const config = this.configs.get(partnerId);
    if (!config) {
      throw new NotFoundException(`No rules config found for partner '${partnerId}'`);
    }

    return config;
  }

  upsertRulesConfig(
    partnerId: string,
    rawConfig: unknown,
  ): RulesConfigResponse {
    const parsed = RulesConfigBodySchema.parse(rawConfig);
    const config = {
      partnerId,
      ...parsed,
    };

    this.configs.set(partnerId, config);
    return config;
  }
}
