import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { createE2eApp } from './e2e-test-utils';

describe('RulesConfigController (e2e)', () => {
  let app: INestApplication;
  let logSpy: jest.SpyInstance;

  beforeAll(async () => {
    ({ app, logSpy } = await createE2eApp());
  });

  afterAll(async () => {
    logSpy.mockRestore();
    await app.close();
  });

  it('GET /v1/partners/:partnerId/rules-config returns seeded config', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/partners/demo_agency/rules-config')
      .expect(200);

    expect(response.body.partnerId).toBe('demo_agency');
    expect(response.body.fields.paymentMethod.required).toBe(true);
    expect(response.headers['x-response-time-ms']).toBeDefined();
  });

  it('GET /v1/partners/:partnerId/rules-config returns 404 for unknown partner', async () => {
    await request(app.getHttpServer())
      .get('/v1/partners/missing/rules-config')
      .expect(404);
  });

  it('PUT /v1/partners/:partnerId/rules-config upserts configurable rules', async () => {
    const payload = {
      fields: {
        country: { type: 'string', required: true },
        balanceScore: { type: 'number', required: true, min: 600, max: 900 },
      },
      rules: [
        {
          id: 'deny_if_country_not_us',
          effect: 'deny',
          match: 'all',
          conditions: [
            {
              field: 'attributes.country',
              operator: 'neq',
              value: 'US',
            },
          ],
          message: 'Only US policies are accepted',
        },
      ],
      financing: {
        defaultTermMonths: 12,
        defaultPaymentFrequency: 'monthly',
        allowedTermMonths: [12],
        allowedPaymentFrequencies: ['monthly'],
      },
    };

    const response = await request(app.getHttpServer())
      .put('/v1/partners/partner_x/rules-config')
      .send(payload)
      .expect(200);

    expect(response.body.partnerId).toBe('partner_x');
    expect(response.body.fields.country.required).toBe(true);

    const fetchResponse = await request(app.getHttpServer())
      .get('/v1/partners/partner_x/rules-config')
      .expect(200);

    expect(fetchResponse.body).toEqual(response.body);
  });
});
