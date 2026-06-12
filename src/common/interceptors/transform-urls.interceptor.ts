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

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);

function isLocalHost(hostname: string): boolean {
  return LOCAL_HOSTNAMES.has(hostname.toLowerCase());
}

function firstHeaderValue(value: string | undefined): string | undefined {
  return value?.split(',')[0]?.trim() || undefined;
}

function getRequestBaseUrl(req: Request): string {
  const proto = firstHeaderValue(req.get('x-forwarded-proto')) || req.protocol || 'http';
  const host =
    firstHeaderValue(req.get('x-forwarded-host')) ||
    firstHeaderValue(req.get('host')) ||
    'localhost:3000';
  return `${proto}://${host}`;
}

function shouldUseConfiguredBaseUrl(configuredBaseUrl: string, requestBaseUrl?: string): boolean {
  if (!requestBaseUrl) return true;

  try {
    const configured = new URL(configuredBaseUrl);
    const requested = new URL(requestBaseUrl);

    // A deployed server can accidentally keep APP_URL=http://localhost:3000.
    // In that case, prefer the real request host so media URLs work for clients.
    if (isLocalHost(configured.hostname) && !isLocalHost(requested.hostname)) {
      return false;
    }
  } catch {
    return true;
  }

  return true;
}

function getLocalAssetPath(value: string): string | null {
  const trimmed = value.trim();
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;

  if (withLeadingSlash.startsWith('/uploads/') || withLeadingSlash.startsWith('/public/')) {
    return withLeadingSlash;
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (!parsed.pathname.startsWith('/uploads/') && !parsed.pathname.startsWith('/public/')) {
      return null;
    }

    // Uploaded/public assets are served by this API. Older DB rows may contain
    // another API host, so normalize only the path onto the active backend.
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

/**
 * Recursively transforms upload/public asset URLs to absolute URLs
 * so images load correctly when the frontend is on a different origin.
 */
function transformValue(value: unknown, baseUrl: string): unknown {
  if (typeof value === 'string') {
    const assetPath = getLocalAssetPath(value);
    if (assetPath) {
      return `${baseUrl.replace(/\/$/, '')}${assetPath}`;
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

  if (req) {
    const requestBaseUrl = getRequestBaseUrl(req);
    if (fromEnv && shouldUseConfiguredBaseUrl(fromEnv, requestBaseUrl)) {
      return fromEnv;
    }
    return requestBaseUrl;
  }

  if (fromEnv) return fromEnv;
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
