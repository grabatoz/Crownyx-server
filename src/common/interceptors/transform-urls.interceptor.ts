import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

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

function getBaseUrl(config: ConfigService, req?: Request): string {
  const fromEnv =
    config.get<string>('APP_URL') || config.get<string>('BASE_URL');
  if (fromEnv) return fromEnv;
  if (req) {
    const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
    const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
    return `${proto}://${host}`;
  }
  return 'http://localhost:3000';
}

@Injectable()
export class TransformUrlsInterceptor implements NestInterceptor {
  constructor(private readonly configService: ConfigService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const baseUrl = getBaseUrl(this.configService, req);

    return next.handle().pipe(
      map((data) => {
        if (data == null) return data;
        return transformValue(data, baseUrl);
      }),
    );
  }
}
