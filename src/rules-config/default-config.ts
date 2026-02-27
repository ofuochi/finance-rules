import { RulesConfigBody } from './dto/rules-config.dto';

export const DEFAULT_PARTNER_CONFIGS: Record<string, RulesConfigBody> = {
  demo_agency: {
    fields: {
      paymentMethod: {
        type: 'string',
        required: true,
        enumValues: ['google_wallet', 'credit_card', 'ach'],
        description: 'How the insured plans to pay the premium',
      },
      businessType: {
        type: 'string',
        required: true,
        description: 'Business category for the insured policy',
      },
      state: {
        type: 'string',
        required: false,
        description: 'US state where the policy is written',
      },
    },
    rules: [
      {
        id: 'deny_google_wallet_hotel_over_100k',
        description:
          'Google Wallet cannot be financed for hotel policies above $100k',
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
      {
        id: 'require_state_for_high_balance',
        description: 'State is required for policies above $75k',
        effect: 'require',
        match: 'all',
        conditions: [
          {
            field: 'amount',
            operator: 'gt',
            value: 75000,
          },
          {
            field: 'attributes.state',
            operator: 'notExists',
          },
        ],
        message: 'State must be provided for policies above $75,000.',
        requiredActions: ['Provide policy state in attributes.state'],
      },
    ],
    financing: {
      defaultTermMonths: 12,
      defaultPaymentFrequency: 'monthly',
      allowedTermMonths: [6, 12],
      allowedPaymentFrequencies: ['monthly', 'quarterly'],
    },
  },
};
