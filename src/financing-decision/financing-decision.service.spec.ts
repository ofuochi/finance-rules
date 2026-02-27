import { FinancingDecisionService } from './financing-decision.service';
import { InstallmentService } from './installment.service';
import { RuleEvaluatorService } from './rule-evaluator.service';
import { RulesConfigService } from '../rules-config/rules-config.service';

describe('FinancingDecisionService', () => {
  let service: FinancingDecisionService;
  let rulesConfigService: RulesConfigService;

  beforeEach(() => {
    rulesConfigService = new RulesConfigService();
    service = new FinancingDecisionService(
      rulesConfigService,
      new RuleEvaluatorService(),
      new InstallmentService(),
    );
  });

  it('returns financeable decision with defaults and installment summary', async () => {
    const result = await service.evaluate('demo_agency', {
      amount: 1200,
      attributes: {
        paymentMethod: 'ach',
        businessType: 'retail',
        state: 'CA',
      },
    });

    expect(result.financeable).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.appliedDefaults).toEqual({
      termMonths: true,
      paymentFrequency: true,
    });
    expect(result.evaluatedInput.termMonths).toBe(12);
    expect(result.evaluatedInput.paymentFrequency).toBe('monthly');
    expect(result.summary).not.toBeNull();
    expect(result.summary?.installmentCount).toBe(12);
    expect(result.requiredActions).toEqual([]);
  });

  it('uses partner-configured defaults when term and payment frequency are omitted', async () => {
    rulesConfigService.upsertRulesConfig('defaults_partner', {
      fields: {
        paymentMethod: {
          type: 'string',
          required: true,
        },
      },
      rules: [],
      financing: {
        defaultTermMonths: 6,
        defaultPaymentFrequency: 'quarterly',
        allowedTermMonths: [6, 12],
        allowedPaymentFrequencies: ['monthly', 'quarterly'],
      },
    });

    const result = await service.evaluate('defaults_partner', {
      amount: 600,
      attributes: {
        paymentMethod: 'ach',
      },
    });

    expect(result.financeable).toBe(true);
    expect(result.appliedDefaults).toEqual({
      termMonths: true,
      paymentFrequency: true,
    });
    expect(result.evaluatedInput.termMonths).toBe(6);
    expect(result.evaluatedInput.paymentFrequency).toBe('quarterly');
    expect(result.summary?.installmentCount).toBe(2);
  });

  it('prioritizes explicit term and payment frequency over partner defaults', async () => {
    rulesConfigService.upsertRulesConfig('defaults_partner', {
      fields: {
        paymentMethod: {
          type: 'string',
          required: true,
        },
      },
      rules: [],
      financing: {
        defaultTermMonths: 6,
        defaultPaymentFrequency: 'quarterly',
        allowedTermMonths: [6, 12],
        allowedPaymentFrequencies: ['monthly', 'quarterly'],
      },
    });

    const result = await service.evaluate('defaults_partner', {
      amount: 1200,
      termMonths: 12,
      paymentFrequency: 'monthly',
      attributes: {
        paymentMethod: 'ach',
      },
    });

    expect(result.financeable).toBe(true);
    expect(result.appliedDefaults).toEqual({
      termMonths: false,
      paymentFrequency: false,
    });
    expect(result.evaluatedInput.termMonths).toBe(12);
    expect(result.evaluatedInput.paymentFrequency).toBe('monthly');
    expect(result.summary?.installmentCount).toBe(12);
  });

  it('prioritizes explicit term and payment frequency', async () => {
    const result = await service.evaluate('demo_agency', {
      amount: 600,
      termMonths: 12,
      paymentFrequency: 'quarterly',
      attributes: {
        paymentMethod: 'ach',
        businessType: 'retail',
      },
    });

    expect(result.financeable).toBe(true);
    expect(result.appliedDefaults).toEqual({
      termMonths: false,
      paymentFrequency: false,
    });
    expect(result.evaluatedInput.paymentFrequency).toBe('quarterly');
    expect(result.summary?.installmentCount).toBe(4);
  });

  it('returns non-financeable with business-rule and config errors', async () => {
    const result = await service.evaluate('demo_agency', {
      amount: 150000,
      termMonths: 10,
      paymentFrequency: 'quarterly',
      attributes: {
        paymentMethod: 'google_wallet',
        businessType: 'hotel',
        extra: 'unexpected',
      },
    });

    expect(result.financeable).toBe(false);
    expect(result.summary).toBeNull();

    const codes = result.errors.map((error) => error.code);
    expect(codes).toContain('TERM_NOT_ALLOWED');
    expect(codes).toContain('PAYMENT_FREQUENCY_INCOMPATIBLE_WITH_TERM');
    expect(codes).toContain('ATTRIBUTE_VALIDATION_FAILED');
    expect(codes).toContain('RULE_DENIED');
    expect(codes).toContain('CONDITION_REQUIRED');
    expect(result.requiredActions).toEqual([
      'Provide policy state in attributes.state',
    ]);
  });

  it('validates configured number and boolean field constraints', async () => {
    rulesConfigService.upsertRulesConfig('typed_partner', {
      fields: {
        score: {
          type: 'number',
          required: true,
          min: 10,
          max: 20,
          enumValues: [10, 15, 20],
        },
        approved: {
          type: 'boolean',
          required: true,
          enumValues: [true],
        },
      },
      rules: [],
      financing: {
        defaultTermMonths: 12,
        defaultPaymentFrequency: 'monthly',
        allowedTermMonths: [12],
        allowedPaymentFrequencies: ['monthly'],
      },
    });

    const invalid = await service.evaluate('typed_partner', {
      amount: 100,
      attributes: {
        score: 9,
        approved: false,
      },
    });

    expect(invalid.financeable).toBe(false);
    expect(
      invalid.errors.filter((error) => error.code === 'ATTRIBUTE_VALIDATION_FAILED')
        .length,
    ).toBeGreaterThanOrEqual(2);

    const valid = await service.evaluate('typed_partner', {
      amount: 100,
      attributes: {
        score: 15,
        approved: true,
      },
    });

    expect(valid.financeable).toBe(true);
    expect(valid.errors).toEqual([]);
  });

  it('returns payment frequency not allowed when explicit frequency is outside config', async () => {
    rulesConfigService.upsertRulesConfig('frequency_partner', {
      fields: {
        paymentMethod: {
          type: 'string',
          required: true,
        },
      },
      rules: [],
      financing: {
        defaultTermMonths: 12,
        defaultPaymentFrequency: 'monthly',
        allowedTermMonths: [12],
        allowedPaymentFrequencies: ['monthly'],
      },
    });

    const result = await service.evaluate('frequency_partner', {
      amount: 100,
      termMonths: 12,
      paymentFrequency: 'quarterly',
      attributes: {
        paymentMethod: 'ach',
      },
    });

    expect(result.financeable).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain(
      'PAYMENT_FREQUENCY_NOT_ALLOWED',
    );
  });

  it('enforces configured string min/max constraints', async () => {
    rulesConfigService.upsertRulesConfig('string_constraints_partner', {
      fields: {
        code: {
          type: 'string',
          required: true,
          min: 2,
          max: 4,
        },
      },
      rules: [],
      financing: {
        defaultTermMonths: 12,
        defaultPaymentFrequency: 'monthly',
        allowedTermMonths: [12],
        allowedPaymentFrequencies: ['monthly'],
      },
    });

    const tooShort = await service.evaluate('string_constraints_partner', {
      amount: 100,
      attributes: { code: 'A' },
    });
    const tooLong = await service.evaluate('string_constraints_partner', {
      amount: 100,
      attributes: { code: 'ABCDE' },
    });

    expect(tooShort.financeable).toBe(false);
    expect(tooLong.financeable).toBe(false);
    expect(
      tooShort.errors.some((error) => error.code === 'ATTRIBUTE_VALIDATION_FAILED'),
    ).toBe(true);
    expect(
      tooLong.errors.some((error) => error.code === 'ATTRIBUTE_VALIDATION_FAILED'),
    ).toBe(true);
  });
});
