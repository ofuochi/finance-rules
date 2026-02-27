import { Injectable } from '@nestjs/common';
import { Engine, RuleProperties } from 'json-rules-engine';

import { PartnerRule } from '../rules-config/dto/rules-config.dto';
import { RuleError } from './dto/financing-decision.dto';

type Scalar = string | number | boolean | null | undefined;

type EvaluationContext = {
  amount: number;
  termMonths: number;
  paymentFrequency: string;
  attributes: Record<string, Scalar>;
};

type EvaluationResult = {
  errors: RuleError[];
  requiredActions: string[];
};

const ENGINE_FACT_ID = 'context';
const UNSUPPORTED_OPERATOR = '__unsupported__';

@Injectable()
export class RuleEvaluatorService {
  async evaluateRules(
    rules: PartnerRule[],
    context: EvaluationContext,
  ): Promise<EvaluationResult> {
    const errors: RuleError[] = [];
    const requiredActions = new Set<string>();

    for (const rule of rules) {
      const engine = this.createEngine();
      engine.addRule(this.buildEngineRule(rule));

      const { events } = await engine.run({
        [ENGINE_FACT_ID]: context,
      });

      if (events.length === 0) {
        continue;
      }

      if (rule.effect === 'deny') {
        errors.push({
          ruleId: rule.id,
          code: 'RULE_DENIED',
          message: rule.message,
        });
        continue;
      }

      errors.push({
        ruleId: rule.id,
        code: 'CONDITION_REQUIRED',
        message: rule.message,
      });
      for (const action of rule.requiredActions ?? []) {
        requiredActions.add(action);
      }
    }

    return {
      errors,
      requiredActions: Array.from(requiredActions),
    };
  }

  private createEngine(): Engine {
    const engine = new Engine([], { allowUndefinedFacts: true });

    engine.addOperator('eq', (factValue: unknown, compareToValue: unknown) => {
      return factValue === compareToValue;
    });
    engine.addOperator('neq', (factValue: unknown, compareToValue: unknown) => {
      return factValue !== compareToValue;
    });
    engine.addOperator('gt', (factValue: unknown, compareToValue: unknown) => {
      return (
        typeof factValue === 'number' &&
        typeof compareToValue === 'number' &&
        factValue > compareToValue
      );
    });
    engine.addOperator('gte', (factValue: unknown, compareToValue: unknown) => {
      return (
        typeof factValue === 'number' &&
        typeof compareToValue === 'number' &&
        factValue >= compareToValue
      );
    });
    engine.addOperator('lt', (factValue: unknown, compareToValue: unknown) => {
      return (
        typeof factValue === 'number' &&
        typeof compareToValue === 'number' &&
        factValue < compareToValue
      );
    });
    engine.addOperator('lte', (factValue: unknown, compareToValue: unknown) => {
      return (
        typeof factValue === 'number' &&
        typeof compareToValue === 'number' &&
        factValue <= compareToValue
      );
    });
    engine.addOperator('in', (factValue: unknown, compareToValue: unknown) => {
      return Array.isArray(compareToValue) && compareToValue.includes(factValue);
    });
    engine.addOperator('notIn', (factValue: unknown, compareToValue: unknown) => {
      return Array.isArray(compareToValue) && !compareToValue.includes(factValue);
    });
    engine.addOperator('exists', (factValue: unknown) => {
      return factValue !== undefined && factValue !== null;
    });
    engine.addOperator('notExists', (factValue: unknown) => {
      return factValue === undefined || factValue === null;
    });
    engine.addOperator(UNSUPPORTED_OPERATOR, () => false);

    return engine;
  }

  private buildEngineRule(rule: PartnerRule): RuleProperties {
    const engineConditions = rule.conditions.map((condition) => ({
      fact: ENGINE_FACT_ID,
      path: this.fieldToJsonPath(condition.field),
      operator: this.mapOperator(condition.operator),
      // json-rules-engine requires `value` for all condition objects.
      value:
        condition.operator === 'exists' || condition.operator === 'notExists'
          ? null
          : condition.value,
    }));

    return {
      conditions: {
        [rule.match]: engineConditions,
      } as unknown as RuleProperties['conditions'],
      event: {
        type: 'rule-matched',
      },
    };
  }

  private mapOperator(operator: string): string {
    const supportedOperators = new Set([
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

    return supportedOperators.has(operator) ? operator : UNSUPPORTED_OPERATOR;
  }

  private fieldToJsonPath(field: string): string {
    const segments = field.split('.');
    const escapedSegments = segments.map((segment) =>
      segment.replace(/\\/g, '\\\\').replace(/"/g, '\\"'),
    );

    return `$${escapedSegments.map((segment) => `["${segment}"]`).join('')}`;
  }
}
