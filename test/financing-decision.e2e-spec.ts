import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { createE2eApp } from './e2e-test-utils';

describe('FinancingDecisionController (e2e)', () => {
  let app: INestApplication;
  let logSpy: jest.SpyInstance;

  beforeAll(async () => {
    ({ app, logSpy } = await createE2eApp());
  });

  afterAll(async () => {
    logSpy.mockRestore();
    await app.close();
  });

  it('POST /v1/partners/:partnerId/financing-decisions returns summary when financeable', async () => {
    const response = await request(app.getHttpServer())
      .post('/v1/partners/demo_agency/financing-decisions')
      .send({
        amount: 1200,
        attributes: {
          paymentMethod: 'ach',
          businessType: 'retail',
          state: 'CA',
        },
      })
      .expect(200);

    expect(response.body.financeable).toBe(true);
    expect(response.body.summary.installmentCount).toBe(12);
    expect(response.body.appliedDefaults).toEqual({
      termMonths: true,
      paymentFrequency: true,
    });
  });

  it('POST /v1/partners/:partnerId/financing-decisions uses partner-configured defaults when omitted', async () => {
    await request(app.getHttpServer())
      .put('/v1/partners/defaults_partner/rules-config')
      .send({
        fields: {
          paymentMethod: { type: 'string', required: true },
        },
        rules: [],
        financing: {
          defaultTermMonths: 6,
          defaultPaymentFrequency: 'quarterly',
          allowedTermMonths: [6, 12],
          allowedPaymentFrequencies: ['monthly', 'quarterly'],
        },
      })
      .expect(200);

    const response = await request(app.getHttpServer())
      .post('/v1/partners/defaults_partner/financing-decisions')
      .send({
        amount: 600,
        attributes: {
          paymentMethod: 'ach',
        },
      })
      .expect(200);

    expect(response.body.financeable).toBe(true);
    expect(response.body.evaluatedInput.termMonths).toBe(6);
    expect(response.body.evaluatedInput.paymentFrequency).toBe('quarterly');
    expect(response.body.summary.installmentCount).toBe(2);
    expect(response.body.appliedDefaults).toEqual({
      termMonths: true,
      paymentFrequency: true,
    });
  });

  it('POST /v1/partners/:partnerId/financing-decisions returns non-financeable errors', async () => {
    const response = await request(app.getHttpServer())
      .post('/v1/partners/demo_agency/financing-decisions')
      .send({
        amount: 150000,
        attributes: {
          paymentMethod: 'google_wallet',
          businessType: 'hotel',
        },
      })
      .expect(200);

    expect(response.body.financeable).toBe(false);
    expect(response.body.summary).toBeNull();
    expect(response.body.errors.map((error: { code: string }) => error.code)).toEqual(
      expect.arrayContaining(['RULE_DENIED', 'CONDITION_REQUIRED']),
    );
    expect(response.body.requiredActions).toEqual([
      'Provide policy state in attributes.state',
    ]);
  });

  it('POST /v1/partners/:partnerId/financing-decisions validates request schema via zod DTOs', async () => {
    await request(app.getHttpServer())
      .post('/v1/partners/demo_agency/financing-decisions')
      .send({
        amount: '1000',
        attributes: {},
      })
      .expect(400);
  });
});
