import { CallHandler, ExecutionContext, Logger } from '@nestjs/common';
import { of } from 'rxjs';

import { ResponseTimeInterceptor } from './response-time.interceptor';

describe('ResponseTimeInterceptor', () => {
  it('sets response-time header and logs elapsed milliseconds', (done) => {
    const interceptor = new ResponseTimeInterceptor();

    const setHeader = jest.fn();
    const logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();

    const request = {
      method: 'POST',
      originalUrl: '/v1/partners/demo/financing-decisions',
      url: '/v1/partners/demo/financing-decisions',
    };

    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({ setHeader }),
      }),
    } as unknown as ExecutionContext;

    const next: CallHandler = {
      handle: () => of({ ok: true }),
    };

    const bigintSpy = jest
      .spyOn(process.hrtime, 'bigint')
      .mockReturnValueOnce(1_000_000n)
      .mockReturnValueOnce(3_500_000n);

    interceptor.intercept(context, next).subscribe({
      next: () => {
        expect(setHeader).toHaveBeenCalledWith('x-response-time-ms', '2.50');
        expect(logSpy).toHaveBeenCalledWith(
          '[ResponseTime] POST /v1/partners/demo/financing-decisions 2.50ms',
        );
      },
      error: done,
      complete: () => {
        bigintSpy.mockRestore();
        logSpy.mockRestore();
        done();
      },
    });
  });

  it('falls back to request.url when originalUrl is unavailable', (done) => {
    const interceptor = new ResponseTimeInterceptor();

    const setHeader = jest.fn();
    const logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();

    const context = {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          url: '/health',
        }),
        getResponse: () => ({ setHeader }),
      }),
    } as unknown as ExecutionContext;

    const next: CallHandler = {
      handle: () => of({ ok: true }),
    };

    const bigintSpy = jest
      .spyOn(process.hrtime, 'bigint')
      .mockReturnValueOnce(100_000n)
      .mockReturnValueOnce(1_100_000n);

    interceptor.intercept(context, next).subscribe({
      next: () => {
        expect(setHeader).toHaveBeenCalledWith('x-response-time-ms', '1.00');
        expect(logSpy).toHaveBeenCalledWith(
          '[ResponseTime] GET /health 1.00ms',
        );
      },
      error: done,
      complete: () => {
        bigintSpy.mockRestore();
        logSpy.mockRestore();
        done();
      },
    });
  });
});
