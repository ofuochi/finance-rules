import { RulesConfigController } from './rules-config.controller';
import { RulesConfigService } from './rules-config.service';

describe('RulesConfigController', () => {
  it('returns partner rules config', () => {
    const expected = {
      partnerId: 'demo_agency',
      fields: {},
      rules: [],
      financing: {
        defaultTermMonths: 12,
        defaultPaymentFrequency: 'monthly' as const,
        allowedTermMonths: [12],
        allowedPaymentFrequencies: ['monthly' as const],
      },
    };

    const service: Pick<RulesConfigService, 'getRulesConfig' | 'upsertRulesConfig'> = {
      getRulesConfig: jest.fn().mockReturnValue(expected),
      upsertRulesConfig: jest.fn(),
    };

    const controller = new RulesConfigController(service as RulesConfigService);
    const result = controller.getRulesConfig({ partnerId: 'demo_agency' });

    expect(result).toEqual(expected);
    expect(service.getRulesConfig).toHaveBeenCalledWith('demo_agency');
  });

  it('upserts and returns partner rules config', () => {
    const body = {
      fields: {
        country: { type: 'string' as const, required: true },
      },
      rules: [],
      financing: {
        defaultTermMonths: 12,
        defaultPaymentFrequency: 'monthly' as const,
        allowedTermMonths: [12],
        allowedPaymentFrequencies: ['monthly' as const],
      },
    };

    const expected = {
      partnerId: 'partner_x',
      ...body,
    };

    const service: Pick<RulesConfigService, 'getRulesConfig' | 'upsertRulesConfig'> = {
      getRulesConfig: jest.fn(),
      upsertRulesConfig: jest.fn().mockReturnValue(expected),
    };

    const controller = new RulesConfigController(service as RulesConfigService);
    const result = controller.putRulesConfig({ partnerId: 'partner_x' }, body);

    expect(result).toEqual(expected);
    expect(service.upsertRulesConfig).toHaveBeenCalledWith('partner_x', body);
  });
});
