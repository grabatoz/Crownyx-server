import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ConfigService } from '@nestjs/config';

/**
 * Recursively transforms relative /uploads/ URLs to absolute URLs
 * so images load correctly when the frontend is on a different origin.
 */
function transformValue(value: unknown, baseUrl: string): unknown {
  if (typeof value === 'string') {
    if (value.startsWith('/uploads/')) {
      return `${baseUrl.replace(/\/$/, '')}${value}`;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => transformValue(item, baseUrl));
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      result[k] = transformValue(v, baseUrl);
    }
    return result;
  }
  return value;
}

@Injectable()
export class TransformUrlsInterceptor implements NestInterceptor {
  constructor(private readonly configService: ConfigService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const baseUrl =
      this.configService.get<string>('APP_URL') ||
      this.configService.get<string>('BASE_URL') ||
      'http://localhost:3000';

    return next.handle().pipe(
      map((data) => {
        if (data == null) return data;
        return transformValue(data, baseUrl);
      }),
    );
  }
}
