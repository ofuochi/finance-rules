import { RuleEvaluatorService } from './rule-evaluator.service';

describe('RuleEvaluatorService', () => {
  let service: RuleEvaluatorService;

  const context = {
    amount: 150,
    termMonths: 12,
    paymentFrequency: 'monthly',
    attributes: {
      paymentMethod: 'google_wallet',
      businessType: 'hotel',
      state: 'CA',
      boolField: true,
      numericField: 10,
    },
  };

  beforeEach(() => {
    service = new RuleEvaluatorService();
  });

  it('returns deny and require errors with deduplicated actions', async () => {
    const result = await service.evaluateRules(
      [
        {
          id: 'deny_rule',
          effect: 'deny',
          match: 'all',
          conditions: [{ field: 'amount', operator: 'gt', value: 100 }],
          message: 'Denied',
        },
        {
          id: 'require_rule',
          effect: 'require',
          match: 'all',
          conditions: [{ field: 'attributes.state', operator: 'eq', value: 'CA' }],
          message: 'Need extra docs',
          requiredActions: ['Submit docs', 'Submit docs'],
        },
      ],
      context,
    );

    expect(result.errors).toEqual([
      { ruleId: 'deny_rule', code: 'RULE_DENIED', message: 'Denied' },
      {
        ruleId: 'require_rule',
        code: 'CONDITION_REQUIRED',
        message: 'Need extra docs',
      },
    ]);
    expect(result.requiredActions).toEqual(['Submit docs']);
  });

  it('supports any-match and all operators', async () => {
    const result = await service.evaluateRules(
      [
        {
          id: 'any_match',
          effect: 'deny',
          match: 'any',
          conditions: [
            { field: 'attributes.missing', operator: 'exists' },
            { field: 'attributes.businessType', operator: 'eq', value: 'hotel' },
          ],
          message: 'Denied by any',
        },
        {
          id: 'all_match_fail',
          effect: 'deny',
          match: 'all',
          conditions: [
            { field: 'attributes.state', operator: 'eq', value: 'CA' },
            { field: 'attributes.state', operator: 'eq', value: 'NY' },
          ],
          message: 'Should not trigger',
        },
      ],
      context,
    );

    expect(result.errors).toEqual([
      { ruleId: 'any_match', code: 'RULE_DENIED', message: 'Denied by any' },
    ]);
  });

  it('handles require rules without requiredActions', async () => {
    const result = await service.evaluateRules(
      [
        {
          id: 'require_without_actions',
          effect: 'require',
          match: 'all',
          conditions: [{ field: 'attributes.state', operator: 'eq', value: 'CA' }],
          message: 'Need more info',
        },
      ],
      context,
    );

    expect(result.errors).toEqual([
      {
        ruleId: 'require_without_actions',
        code: 'CONDITION_REQUIRED',
        message: 'Need more info',
      },
    ]);
    expect(result.requiredActions).toEqual([]);
  });

  it('evaluates all supported operators including missing paths and unknown operator', async () => {
    const result = await service.evaluateRules(
      [
        {
          id: 'eq',
          effect: 'deny',
          match: 'all',
          conditions: [{ field: 'attributes.paymentMethod', operator: 'eq', value: 'google_wallet' }],
          message: 'eq',
        },
        {
          id: 'neq',
          effect: 'deny',
          match: 'all',
          conditions: [{ field: 'attributes.businessType', operator: 'neq', value: 'auto' }],
          message: 'neq',
        },
        {
          id: 'gte',
          effect: 'deny',
          match: 'all',
          conditions: [{ field: 'amount', operator: 'gte', value: 150 }],
          message: 'gte',
        },
        {
          id: 'lt',
          effect: 'deny',
          match: 'all',
          conditions: [{ field: 'amount', operator: 'lt', value: 200 }],
          message: 'lt',
        },
        {
          id: 'lte',
          effect: 'deny',
          match: 'all',
          conditions: [{ field: 'amount', operator: 'lte', value: 150 }],
          message: 'lte',
        },
        {
          id: 'in',
          effect: 'deny',
          match: 'all',
          conditions: [{ field: 'attributes.state', operator: 'in', value: ['CA', 'WA'] }],
          message: 'in',
        },
        {
          id: 'not_in',
          effect: 'deny',
          match: 'all',
          conditions: [{ field: 'attributes.state', operator: 'notIn', value: ['WA', 'OR'] }],
          message: 'not in',
        },
        {
          id: 'exists',
          effect: 'deny',
          match: 'all',
          conditions: [{ field: 'attributes.state', operator: 'exists' }],
          message: 'exists',
        },
        {
          id: 'not_exists',
          effect: 'deny',
          match: 'all',
          conditions: [{ field: 'attributes.missing', operator: 'notExists' }],
          message: 'not exists',
        },
        {
          id: 'missing_path_branch',
          effect: 'deny',
          match: 'all',
          conditions: [{ field: 'attributes.missing.deep', operator: 'notExists' }],
          message: 'missing path',
        },
        {
          id: 'unsupported_operator_branch',
          effect: 'deny',
          match: 'all',
          conditions: [
            {
              field: 'amount',
              operator: 'unsupported' as never,
              value: 1,
            },
          ],
          message: 'should not trigger',
        },
      ],
      context,
    );

    expect(result.errors.map((error) => error.ruleId)).toEqual([
      'eq',
      'neq',
      'gte',
      'lt',
      'lte',
      'in',
      'not_in',
      'exists',
      'not_exists',
      'missing_path_branch',
    ]);
  });
});
