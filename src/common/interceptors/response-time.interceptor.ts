import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

@Injectable()
export class ResponseTimeInterceptor implements NestInterceptor {
  private readonly logger = new Logger(ResponseTimeInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{
      method: string;
      originalUrl?: string;
      url: string;
    }>();
    const response = context.switchToHttp().getResponse<{
      setHeader: (name: string, value: string) => void;
    }>();

    const start = process.hrtime.bigint();

    return next.handle().pipe(
      tap(() => {
        const elapsedMs = Number(process.hrtime.bigint() - start) / 1_000_000;
        const elapsedMsFormatted = elapsedMs.toFixed(2);

        response.setHeader('x-response-time-ms', elapsedMsFormatted);
        this.logger.log(
          `[ResponseTime] ${request.method} ${
            request.originalUrl ?? request.url
          } ${elapsedMsFormatted}ms`,
        );
      }),
    );
  }
}
