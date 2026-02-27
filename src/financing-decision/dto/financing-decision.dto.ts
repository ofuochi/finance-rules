import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import {
  PartnerIdParamDto,
  PaymentFrequencySchema,
} from '../../rules-config/dto/rules-config.dto';
import type { PaymentFrequency } from '../../rules-config/dto/rules-config.dto';

const ScalarSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

export const FinancingDecisionRequestSchema = z
  .object({
    amount: z.number().positive(),
    attributes: z.record(z.string(), ScalarSchema).default({}),
    termMonths: z.number().int().positive().optional(),
    paymentFrequency: PaymentFrequencySchema.optional(),
  })
  .strict();

export const RuleErrorSchema = z
  .object({
    ruleId: z.string().trim().min(1),
    code: z.string().trim().min(1),
    message: z.string().trim().min(1),
  })
  .strict();

export const InstallmentSchema = z
  .object({
    installmentNumber: z.number().int().positive(),
    dueInMonths: z.number().int().nonnegative(),
    amount: z.number().nonnegative(),
  })
  .strict();

export const FinancingSummarySchema = z
  .object({
    totalAmount: z.number().positive(),
    termMonths: z.number().int().positive(),
    paymentFrequency: PaymentFrequencySchema,
    installmentCount: z.number().int().positive(),
    standardInstallmentAmount: z.number().positive(),
    installments: z.array(InstallmentSchema),
  })
  .strict();

export const FinancingDecisionResponseSchema = z
  .object({
    partnerId: z.string().trim().min(1),
    financeable: z.boolean(),
    evaluatedInput: z
      .object({
        amount: z.number().positive(),
        termMonths: z.number().int().positive(),
        paymentFrequency: PaymentFrequencySchema,
        attributes: z.record(z.string(), ScalarSchema),
      })
      .strict(),
    appliedDefaults: z
      .object({
        termMonths: z.boolean(),
        paymentFrequency: z.boolean(),
      })
      .strict(),
    errors: z.array(RuleErrorSchema),
    requiredActions: z.array(z.string().trim().min(1)),
    summary: FinancingSummarySchema.nullable(),
  })
  .strict();

export class FinancingDecisionRequestDto extends createZodDto(
  FinancingDecisionRequestSchema,
) {}

export class FinancingDecisionResponseDto extends createZodDto(
  FinancingDecisionResponseSchema,
) {}

export { PartnerIdParamDto };
export type { PaymentFrequency };

export type FinancingDecisionRequest = z.infer<
  typeof FinancingDecisionRequestSchema
>;
export type FinancingDecisionResponse = z.infer<
  typeof FinancingDecisionResponseSchema
>;
export type RuleError = z.infer<typeof RuleErrorSchema>;
export type FinancingSummary = z.infer<typeof FinancingSummarySchema>;
