# Applied Pay Financing Rules API

A NestJS + TypeScript proof-of-concept API for partner-configurable insurance policy financing decisions.

## 1. Overview

This service lets each partner configure their own financing rules and validate policy payment requests against those rules.

- If financeable: returns installment breakdown and terms.
- If not financeable: returns explicit error reasons and required actions.

The implementation is intentionally config-driven so most rule changes do not require code changes.

## 2. Architecture

### High-Level Component Diagram

![alt text](docs/component.png)

### Decision Flow Diagram

![alt text](docs/decision_flow.png)

## 3. Core Modules

- `rules-config`
  - Owns partner rule configuration APIs and in-memory config storage.
- `financing-decision`
  - Owns financing evaluation APIs, rule execution, and installment generation.
- `common/interceptors`
  - Cross-cutting response-time instrumentation.

## 4. API Design (REST)

Endpoints:

- `GET /v1/partners/:partnerId/rules-config`
  - Fetch current rules config for a partner.
- `PUT /v1/partners/:partnerId/rules-config`
  - Replace/upsert partner rules config.
- `POST /v1/partners/:partnerId/financing-decisions`
  - Evaluate if a payment is financeable.

### Usage Examples

Base URL:

```bash
http://localhost:3000/v1
```

1. Read seeded partner config (`demo_agency`)

```bash
curl -sS \
  http://localhost:3000/v1/partners/demo_agency/rules-config
```

2. Create or replace config for a partner

```bash
curl -sS -X PUT \
  http://localhost:3000/v1/partners/partner_x/rules-config \
  -H 'content-type: application/json' \
  -d '{
    "fields": {
      "paymentMethod": { "type": "string", "required": true, "enumValues": ["ach", "credit_card", "google_wallet"] },
      "businessType": { "type": "string", "required": true },
      "state": { "type": "string", "required": false }
    },
    "rules": [
      {
        "id": "deny_google_wallet_hotel_over_100k",
        "effect": "deny",
        "match": "all",
        "conditions": [
          { "field": "attributes.paymentMethod", "operator": "eq", "value": "google_wallet" },
          { "field": "attributes.businessType", "operator": "eq", "value": "hotel" },
          { "field": "amount", "operator": "gt", "value": 100000 }
        ],
        "message": "Google Wallet payments above $100,000 are not financeable for hotel policies."
      }
    ],
    "financing": {
      "defaultTermMonths": 12,
      "defaultPaymentFrequency": "monthly",
      "allowedTermMonths": [6, 12],
      "allowedPaymentFrequencies": ["monthly", "quarterly"]
    }
  }'
```

3. Evaluate a financeable request

```bash
curl -sS -X POST \
  http://localhost:3000/v1/partners/demo_agency/financing-decisions \
  -H 'content-type: application/json' \
  -d '{
    "amount": 1200,
    "attributes": {
      "paymentMethod": "ach",
      "businessType": "retail",
      "state": "CA"
    }
  }'
```

4. Evaluate a non-financeable request

```bash
curl -sS -X POST \
  http://localhost:3000/v1/partners/demo_agency/financing-decisions \
  -H 'content-type: application/json' \
  -d '{
    "amount": 150000,
    "attributes": {
      "paymentMethod": "google_wallet",
      "businessType": "hotel"
    }
  }'
```

Expected behavior:

- Response always includes `financeable`.
- If `financeable = true`, `summary` contains installment details.
- If `financeable = false`, `errors` and `requiredActions` explain why.

## 5. Configurability Model

Each partner config contains:

- `fields`
  - Dynamic partner attributes and validation constraints.
- `rules`
  - Rule list with `match: all|any`, `effect: deny|require`, and operator-based conditions.
- `financing`
  - Allowed/default terms and payment frequencies.

Supported operators:

- `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `notIn`, `exists`, `notExists`

Rules are evaluated via `json-rules-engine` with an adapter that preserves this DSL.

## 6. Libraries / Frameworks / Dependencies

Primary dependencies:

- `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`
  - Framework runtime.
- `zod`
  - Schema definitions and validation.
- `nestjs-zod`
  - Zod DTO integration with Nest + Swagger cleanup.
- `@nestjs/swagger`, `swagger-ui-express`
  - OpenAPI generation and UI.
- `json-rules-engine`
  - Rule execution engine.
- `rxjs`
  - Nest interceptor stream handling.

Testing and tooling:

- `jest`, `ts-jest`, `supertest`, `@nestjs/testing`
- `typescript`, `ts-node`
- `eslint`, `prettier`

## 7. Assumptions

- No persistent storage is required for this POC (configs reset on restart).
- Partners can update their clients when new required attributes are introduced.
- A financing decision response can be returned synchronously.
- Most rule evolution is handled via config updates; extremely complex logic may require DSL or service extension.
- When decision requests omit `termMonths` or `paymentFrequency`, partner-configured financing defaults are used.
- Seed/demo config defaults remain yearly + monthly (`12` + `monthly`) per assignment baseline.

## 8. Known Limits

- In-memory state only (single-process scope).
- No authn/authz layer included (POC scope).
- No distributed cache or horizontal config synchronization.
- Rule DSL is operator/condition based; it does not yet support advanced temporal/event correlations.

## 9. Performance Instrumentation

Every request logs response time in milliseconds via Nest Logger and adds:

- `x-response-time-ms` response header.

## 10. How to Run

### Local (Node)

Prerequisites:

- Node.js 22+
- npm 10+

Commands:

```bash
npm install
npm run start:dev
```

Service:

- API: `http://localhost:3000/v1`
- Swagger UI: `http://localhost:3000/api`

### Build + Run Production Locally

```bash
npm run build
npm run start
```

### Run Tests

```bash
npm test
npm run test:e2e
npm run test:cov
```

## 11. Docker

### Build Image

```bash
docker build -t applied-pay-financing-rules-api:local .
```

### Run Container

```bash
docker run --rm -p 3000:3000 applied-pay-financing-rules-api:local
```

### Run with Docker Compose

```bash
docker compose up --build
```

Then access:

- API: `http://localhost:3000/v1`
- Swagger UI: `http://localhost:3000/api`

## 12. LLM Usage (Examples)

I used LLM assistance for implementation acceleration, architecture iteration, and test hardening.

Example prompt patterns used:

- "Improve unit test to catch edge cases I didn't not cover."
- "Refactor this custom rule evaluator to use json-rules-engine while preserving API contract and tests."
- "Improve Swagger docs quality with realistic request examples for dynamic config payloads."

## 14. Official References Used

- NestJS versioning: <https://docs.nestjs.com/techniques/versioning>
- NestJS testing + e2e structure: <https://docs.nestjs.com/fundamentals/testing>
- NestJS OpenAPI/Swagger: <https://docs.nestjs.com/openapi/introduction>
- `nestjs-zod`: <https://github.com/BenLorantfy/nestjs-zod>
- `json-rules-engine`: <https://github.com/CacheControl/json-rules-engine>
