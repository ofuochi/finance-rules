import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const PaymentFrequencySchema = z.enum([
  'monthly',
  'quarterly',
  'semiannually',
  'annually',
]);

const ScalarSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

export const FieldDefinitionSchema = z
  .object({
    type: z.enum(['string', 'number', 'boolean']),
    required: z.boolean().default(false),
    description: z.string().trim().min(1).optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    enumValues: z.array(ScalarSchema).min(1).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (
      typeof value.min === 'number' &&
      typeof value.max === 'number' &&
      value.min > value.max
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'min cannot be greater than max',
        path: ['min'],
      });
    }
  });

const ConditionOperatorSchema = z.enum([
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'in',
  'notIn',
  'exists',
  'notExists',
]);

export const RuleConditionSchema = z
  .object({
    field: z.string().trim().min(1),
    operator: ConditionOperatorSchema,
    value: z.union([ScalarSchema, z.array(ScalarSchema)]).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (
      (value.operator === 'exists' || value.operator === 'notExists') &&
      value.value !== undefined
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${value.operator} operator does not accept a value`,
        path: ['value'],
      });
    }
    if (
      value.operator !== 'exists' &&
      value.operator !== 'notExists' &&
      value.value === undefined
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${value.operator} operator requires a value`,
        path: ['value'],
      });
    }
  });

export const PartnerRuleSchema = z
  .object({
    id: z.string().trim().min(1),
    description: z.string().trim().min(1).optional(),
    effect: z.enum(['deny', 'require']),
    match: z.enum(['all', 'any']).default('all'),
    conditions: z.array(RuleConditionSchema).min(1),
    message: z.string().trim().min(1),
    requiredActions: z.array(z.string().trim().min(1)).optional(),
  })
  .strict();

export const FinancingOptionsSchema = z
  .object({
    defaultTermMonths: z.number().int().positive().default(12),
    defaultPaymentFrequency: PaymentFrequencySchema.default('monthly'),
    allowedTermMonths: z.array(z.number().int().positive()).min(1).default([12]),
    allowedPaymentFrequencies: z
      .array(PaymentFrequencySchema)
      .min(1)
      .default(['monthly', 'quarterly']),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!value.allowedTermMonths.includes(value.defaultTermMonths)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'defaultTermMonths must be present in allowedTermMonths',
        path: ['defaultTermMonths'],
      });
    }
    if (
      !value.allowedPaymentFrequencies.includes(value.defaultPaymentFrequency)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'defaultPaymentFrequency must be present in allowedPaymentFrequencies',
        path: ['defaultPaymentFrequency'],
      });
    }
  });

export const RulesConfigBodySchema = z
  .object({
    fields: z.record(z.string().trim().min(1), FieldDefinitionSchema).default({}),
    rules: z.array(PartnerRuleSchema).default([]),
    financing: FinancingOptionsSchema.default({
      defaultTermMonths: 12,
      defaultPaymentFrequency: 'monthly',
      allowedTermMonths: [12],
      allowedPaymentFrequencies: ['monthly'],
    }),
  })
  .strict();

export const RulesConfigResponseSchema = RulesConfigBodySchema.extend({
  partnerId: z.string().trim().min(1),
}).strict();

export const PartnerIdParamSchema = z
  .object({
    partnerId: z
      .string()
      .trim()
      .min(1)
      .regex(/^[a-zA-Z0-9_-]+$/, {
        message:
          'partnerId may only include alphanumeric characters, underscores, and hyphens',
      }),
  })
  .strict();

export class PartnerIdParamDto extends createZodDto(PartnerIdParamSchema) {}

export class UpsertRulesConfigDto extends createZodDto(RulesConfigBodySchema) {}

export class RulesConfigResponseDto extends createZodDto(RulesConfigResponseSchema) {}

export type PaymentFrequency = z.infer<typeof PaymentFrequencySchema>;
export type RulesConfigBody = z.infer<typeof RulesConfigBodySchema>;
export type RulesConfigResponse = z.infer<typeof RulesConfigResponseSchema>;
export type PartnerRule = z.infer<typeof PartnerRuleSchema>;
