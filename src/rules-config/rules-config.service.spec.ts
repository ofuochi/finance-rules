import { NotFoundException } from '@nestjs/common';

import { RulesConfigService } from './rules-config.service';

describe('RulesConfigService', () => {
  let service: RulesConfigService;

  beforeEach(() => {
    service = new RulesConfigService();
  });

  it('returns the seeded demo partner config', () => {
    const config = service.getRulesConfig('demo_agency');

    expect(config.partnerId).toBe('demo_agency');
    expect(config.fields.paymentMethod.required).toBe(true);
    expect(config.rules).toHaveLength(2);
  });

  it('throws NotFoundException for unknown partner', () => {
    expect(() => service.getRulesConfig('missing')).toThrow(NotFoundException);
  });

  it('upserts and returns partner config', () => {
    const updated = service.upsertRulesConfig('partner_a', {
      fields: {
        country: {
          type: 'string',
          required: true,
        },
      },
      rules: [
        {
          id: 'deny_big_amount',
          effect: 'deny',
          match: 'all',
          conditions: [
            { field: 'amount', operator: 'gt', value: 1000 },
          ],
          message: 'Too large',
        },
      ],
      financing: {
        defaultTermMonths: 12,
        defaultPaymentFrequency: 'monthly',
        allowedTermMonths: [12],
        allowedPaymentFrequencies: ['monthly'],
      },
    });

    expect(updated.partnerId).toBe('partner_a');
    expect(updated.fields.country.required).toBe(true);
    expect(service.getRulesConfig('partner_a')).toEqual(updated);
  });

  it('validates config constraints via zod', () => {
    expect(() =>
      service.upsertRulesConfig('partner_bad', {
        fields: {},
        rules: [],
        financing: {
          defaultTermMonths: 24,
          defaultPaymentFrequency: 'monthly',
          allowedTermMonths: [12],
          allowedPaymentFrequencies: ['monthly'],
        },
      }),
    ).toThrow();
  });
});
