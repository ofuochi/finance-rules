import { InstallmentService } from './installment.service';

describe('InstallmentService', () => {
  let service: InstallmentService;

  beforeEach(() => {
    service = new InstallmentService();
  });

  it('builds a financing summary and distributes remainder cents', () => {
    const summary = service.buildFinancingSummary(100, 12, 'monthly');

    expect(summary.installmentCount).toBe(12);
    expect(summary.installments[0].amount).toBe(8.34);
    expect(summary.installments[1].amount).toBe(8.34);
    expect(summary.installments[4].amount).toBe(8.33);

    const total = summary.installments.reduce(
      (sum, installment) => sum + installment.amount,
      0,
    );
    expect(total).toBeCloseTo(100, 2);
    expect(summary.standardInstallmentAmount).toBe(8.33);
  });

  it('supports quarterly schedule timing', () => {
    const summary = service.buildFinancingSummary(1200, 12, 'quarterly');

    expect(summary.installmentCount).toBe(4);
    expect(summary.installments.map((item) => item.dueInMonths)).toEqual([
      0,
      3,
      6,
      9,
    ]);
    expect(summary.installments.every((item) => item.amount === 300)).toBe(true);
  });

  it('checks term/frequency compatibility', () => {
    expect(service.isFrequencyCompatible(12, 'monthly')).toBe(true);
    expect(service.isFrequencyCompatible(12, 'quarterly')).toBe(true);
    expect(service.isFrequencyCompatible(12, 'semiannually')).toBe(true);
    expect(service.isFrequencyCompatible(12, 'annually')).toBe(true);
    expect(service.isFrequencyCompatible(10, 'quarterly')).toBe(false);
    expect(service.isFrequencyCompatible(11, 'annually')).toBe(false);
  });
});
