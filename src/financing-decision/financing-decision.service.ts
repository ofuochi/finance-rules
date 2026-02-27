import { Injectable } from '@nestjs/common';
import { z } from 'zod';

import { InstallmentService } from './installment.service';
import { RuleEvaluatorService } from './rule-evaluator.service';
import { RulesConfigService } from '../rules-config/rules-config.service';
import {
  FieldDefinitionSchema,
  RulesConfigResponse,
} from '../rules-config/dto/rules-config.dto';
import {
  FinancingDecisionRequest,
  FinancingDecisionResponse,
  RuleError,
} from './dto/financing-decision.dto';

@Injectable()
export class FinancingDecisionService {
  constructor(
    private readonly rulesConfigService: RulesConfigService,
    private readonly ruleEvaluatorService: RuleEvaluatorService,
    private readonly installmentService: InstallmentService,
  ) {}

  async evaluate(
    partnerId: string,
    request: FinancingDecisionRequest,
  ): Promise<FinancingDecisionResponse> {
    const config = this.rulesConfigService.getRulesConfig(partnerId);

    const termMonths =
      request.termMonths ?? config.financing.defaultTermMonths;
    const paymentFrequency =
      request.paymentFrequency ?? config.financing.defaultPaymentFrequency;

    const errors: RuleError[] = [];

    if (!config.financing.allowedTermMonths.includes(termMonths)) {
      errors.push({
        ruleId: 'term_validation',
        code: 'TERM_NOT_ALLOWED',
        message: `Term '${termMonths}' months is not allowed for partner '${partnerId}'.`,
      });
    }

    if (
      !config.financing.allowedPaymentFrequencies.includes(paymentFrequency)
    ) {
      errors.push({
        ruleId: 'frequency_validation',
        code: 'PAYMENT_FREQUENCY_NOT_ALLOWED',
        message: `Payment frequency '${paymentFrequency}' is not allowed for partner '${partnerId}'.`,
      });
    }

    if (!this.installmentService.isFrequencyCompatible(termMonths, paymentFrequency)) {
      errors.push({
        ruleId: 'frequency_term_compatibility',
        code: 'PAYMENT_FREQUENCY_INCOMPATIBLE_WITH_TERM',
        message: `Payment frequency '${paymentFrequency}' is incompatible with term '${termMonths}' months.`,
      });
    }

    const attributeResult = this.validateAttributes(config, request.attributes);
    errors.push(...attributeResult.errors);

    const evaluatedInput = {
      amount: request.amount,
      termMonths,
      paymentFrequency,
      attributes: request.attributes,
    };

    const ruleResult = await this.ruleEvaluatorService.evaluateRules(config.rules, {
      amount: request.amount,
      termMonths,
      paymentFrequency,
      attributes: request.attributes,
    });

    errors.push(...ruleResult.errors);

    const financeable = errors.length === 0;

    return {
      partnerId,
      financeable,
      evaluatedInput,
      appliedDefaults: {
        termMonths: request.termMonths === undefined,
        paymentFrequency: request.paymentFrequency === undefined,
      },
      errors,
      requiredActions: ruleResult.requiredActions,
      summary: financeable
        ? this.installmentService.buildFinancingSummary(
            request.amount,
            termMonths,
            paymentFrequency,
          )
        : null,
    };
  }

  private validateAttributes(
    config: RulesConfigResponse,
    rawAttributes: Record<string, unknown>,
  ): {
    errors: RuleError[];
  } {
    const shape: Record<string, z.ZodTypeAny> = {};

    for (const [fieldName, definition] of Object.entries(config.fields)) {
      let schema = this.createFieldSchema(definition);
      if (!definition.required) {
        schema = schema.optional();
      }

      shape[fieldName] = schema;
    }

    const attributesSchema = z.object(shape).strict();
    const parsed = attributesSchema.safeParse(rawAttributes);

    if (parsed.success) {
      return { errors: [] };
    }

    return {
      errors: parsed.error.issues.map((issue) => ({
        ruleId: 'attributes_validation',
        code: 'ATTRIBUTE_VALIDATION_FAILED',
        message: this.mapIssueToMessage(
          issue.path.filter(
            (pathPart): pathPart is string => typeof pathPart === 'string',
          ),
          issue.message,
        ),
      })),
    };
  }

  private createFieldSchema(
    definition: z.infer<typeof FieldDefinitionSchema>,
  ): z.ZodTypeAny {
    switch (definition.type) {
      case 'string': {
        let schema = z.string();

        if (typeof definition.min === 'number') {
          schema = schema.min(definition.min);
        }
        if (typeof definition.max === 'number') {
          schema = schema.max(definition.max);
        }

        if (definition.enumValues) {
          const allowedValues = definition.enumValues.filter(
            (value): value is string => typeof value === 'string',
          );
          schema = schema.refine(
            (value) => allowedValues.includes(value),
            'Value is not in configured enumValues',
          );
        }

        return schema;
      }
      case 'number': {
        let schema = z.number();

        if (typeof definition.min === 'number') {
          schema = schema.min(definition.min);
        }
        if (typeof definition.max === 'number') {
          schema = schema.max(definition.max);
        }

        if (definition.enumValues) {
          const allowedValues = definition.enumValues.filter(
            (value): value is number => typeof value === 'number',
          );
          schema = schema.refine(
            (value) => allowedValues.includes(value),
            'Value is not in configured enumValues',
          );
        }

        return schema;
      }
      case 'boolean': {
        let schema = z.boolean();

        if (definition.enumValues) {
          const allowedValues = definition.enumValues.filter(
            (value): value is boolean => typeof value === 'boolean',
          );
          schema = schema.refine(
            (value) => allowedValues.includes(value),
            'Value is not in configured enumValues',
          );
        }

        return schema;
      }
    }
  }

  private mapIssueToMessage(path: string[], baseMessage: string): string {
    if (path.length === 0) {
      return baseMessage;
    }

    return `${path.join('.')} ${baseMessage}`;
  }
}
