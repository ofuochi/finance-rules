import { FinancingDecisionController } from './financing-decision.controller';
import { FinancingDecisionService } from './financing-decision.service';

describe('FinancingDecisionController', () => {
  it('returns financing decision from service', async () => {
    const body = {
      amount: 1200,
      attributes: {
        paymentMethod: 'ach',
        businessType: 'retail',
      },
    };

    const expected = {
      partnerId: 'demo_agency',
      financeable: true,
      evaluatedInput: {
        amount: 1200,
        termMonths: 12,
        paymentFrequency: 'monthly' as const,
        attributes: body.attributes,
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
        paymentFrequency: 'monthly' as const,
        installmentCount: 12,
        standardInstallmentAmount: 100,
        installments: [
          {
            installmentNumber: 1,
            dueInMonths: 0,
            amount: 100,
          },
        ],
      },
    };

    const service: Pick<FinancingDecisionService, 'evaluate'> = {
      evaluate: jest.fn().mockResolvedValue(expected),
    };

    const controller = new FinancingDecisionController(
      service as FinancingDecisionService,
    );

    const result = await controller.createDecision(
      { partnerId: 'demo_agency' },
      body,
    );

    expect(result).toEqual(expected);
    expect(service.evaluate).toHaveBeenCalledWith('demo_agency', body);
  });
});
