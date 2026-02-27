import { Injectable } from '@nestjs/common';

import {
  FinancingSummary,
  FinancingSummarySchema,
  PaymentFrequency,
} from './dto/financing-decision.dto';

const FREQUENCY_TO_INTERVAL: Record<PaymentFrequency, number> = {
  monthly: 1,
  quarterly: 3,
  semiannually: 6,
  annually: 12,
};

@Injectable()
export class InstallmentService {
  buildFinancingSummary(
    amount: number,
    termMonths: number,
    paymentFrequency: PaymentFrequency,
  ): FinancingSummary {
    const interval = FREQUENCY_TO_INTERVAL[paymentFrequency];
    const installmentCount = termMonths / interval;
    const totalCents = Math.round(amount * 100);
    const baseInstallmentCents = Math.floor(totalCents / installmentCount);
    const remainderCents = totalCents % installmentCount;

    const installments = Array.from({ length: installmentCount }, (_, index) => {
      const cents =
        baseInstallmentCents + (index < remainderCents ? 1 : 0);

      return {
        installmentNumber: index + 1,
        dueInMonths: index * interval,
        amount: cents / 100,
      };
    });

    const summary = {
      totalAmount: amount,
      termMonths,
      paymentFrequency,
      installmentCount,
      standardInstallmentAmount: baseInstallmentCents / 100,
      installments,
    };

    return FinancingSummarySchema.parse(summary);
  }

  isFrequencyCompatible(termMonths: number, paymentFrequency: PaymentFrequency): boolean {
    const interval = FREQUENCY_TO_INTERVAL[paymentFrequency];
    return termMonths % interval === 0;
  }
}
