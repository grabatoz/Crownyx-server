import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BetaAnalyticsDataClient } from '@google-analytics/data';
import { join } from 'path';
import { existsSync } from 'fs';

function getDefaultDateRange(): { startDate: string; endDate: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 28);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);
  private client: BetaAnalyticsDataClient | null = null;

  constructor(private readonly config: ConfigService) {}

  private getPropertyId(): string {
    const id = this.config.get<string>('GA4_PROPERTY_ID');
    if (!id) {
      throw new BadRequestException(
        'GA4 analytics is not configured. Set GA4_PROPERTY_ID and GOOGLE_APPLICATION_CREDENTIALS.',
      );
    }
    return id.startsWith('properties/') ? id : `properties/${id}`;
  }

  private getClient(): BetaAnalyticsDataClient {
    if (!this.client) {
      const credPath = this.config.get<string>('GOOGLE_APPLICATION_CREDENTIALS');
      let keyFilename: string | undefined;

      if (credPath) {
        if (credPath.startsWith('/')) {
          keyFilename = credPath;
        } else {
          // Check standard locations for relative paths:
          const pathsToTry = [
            join(process.cwd(), credPath),
            join(process.cwd(), '..', credPath),
            join(process.cwd(), '../..', credPath),
            join(__dirname, '../..', credPath),
            join(__dirname, '../../..', credPath),
          ];

          for (const p of pathsToTry) {
            if (existsSync(p)) {
              keyFilename = p;
              break;
            }
          }
        }
      }

      if (keyFilename) {
        // Set the environment variable to the absolute path so that Google's internal
        // auth library resolves it correctly, even if it falls back to the env variable.
        process.env.GOOGLE_APPLICATION_CREDENTIALS = keyFilename;
      }

      this.client = new BetaAnalyticsDataClient(keyFilename ? { keyFilename } : {});
    }
    return this.client;
  }

  private async runGa4Report<T>(
    fn: (client: BetaAnalyticsDataClient, propertyId: string) => Promise<T>,
  ): Promise<T> {
    try {
      const client = this.getClient();
      const propertyId = this.getPropertyId();
      return await fn(client, propertyId);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`GA4 API error: ${message}`, err instanceof Error ? err.stack : undefined);
      if (message.includes('403') || message.includes('PERMISSION_DENIED')) {
        throw new BadRequestException(
          'GA4 access denied. Add the service account email as a Viewer in GA4 Admin → Property access management.',
        );
      }
      if (message.includes('404') || message.includes('NOT_FOUND')) {
        throw new BadRequestException(
          'GA4 property not found. Check GA4_PROPERTY_ID (use numeric ID from Admin → Property Settings).',
        );
      }
      if (message.includes('credentials') || message.includes('Could not load the default credentials')) {
        throw new BadRequestException(
          'GA4 credentials not found. Set GOOGLE_APPLICATION_CREDENTIALS to the path of your service account JSON file.',
        );
      }
      throw new BadRequestException(`GA4 API error: ${message}`);
    }
  }

  async getOverview(startDate?: string, endDate?: string) {
    const { startDate: s, endDate: e } = startDate && endDate
      ? { startDate, endDate }
      : getDefaultDateRange();

    return this.runGa4Report(async (client, propertyId) => {
    const [response] = await client.runReport({
      property: propertyId,
      dateRanges: [{ startDate: s, endDate: e }],
      metrics: [
        { name: 'activeUsers' },
        { name: 'sessions' },
        { name: 'screenPageViews' },
        { name: 'bounceRate' },
        { name: 'averageSessionDuration' },
      ],
    });

    const row = response.rows?.[0];
    if (!row) {
      return {
        users: 0,
        sessions: 0,
        pageViews: 0,
        bounceRate: 0,
        avgSessionDuration: 0,
      };
    }

    const getVal = (i: number) => parseInt(row.metricValues?.[i]?.value ?? '0', 10);
    const bounceRateRaw = parseFloat(row.metricValues?.[3]?.value ?? '0');
    const bounceRatePercent = Math.round(bounceRateRaw * 1000) / 10;
    const avgDuration = Math.round(parseFloat(row.metricValues?.[4]?.value ?? '0'));

    return {
      users: getVal(0),
      sessions: getVal(1),
      pageViews: getVal(2),
      bounceRate: bounceRatePercent,
      avgSessionDuration: avgDuration,
    };
    });
  }

  async getTrafficSources(startDate?: string, endDate?: string, limit = 10) {
    const { startDate: s, endDate: e } = startDate && endDate
      ? { startDate, endDate }
      : getDefaultDateRange();

    return this.runGa4Report(async (client, propertyId) => {
    const [response] = await client.runReport({
      property: propertyId,
      dateRanges: [{ startDate: s, endDate: e }],
      dimensions: [{ name: 'sessionDefaultChannelGroup' }],
      metrics: [{ name: 'sessions' }],
      limit,
    });

    const channelToSlug: Record<string, string> = {
      'Organic Search': 'organic',
      'Direct': 'direct',
      'Referral': 'referral',
      'Organic Social': 'social',
      'Paid Search': 'paid_search',
      'Display': 'display',
      'Email': 'email',
    };
    const data =
      response.rows?.map((row) => {
        const channel = row.dimensionValues?.[0]?.value ?? '(not set)';
        const source = channelToSlug[channel] ?? channel.toLowerCase().replace(/\s+/g, '_');
        return {
          source,
          sessions: parseInt(row.metricValues?.[0]?.value ?? '0', 10),
        };
      }) ?? [];

    return { data };
    });
  }

  async getTopPages(startDate?: string, endDate?: string, limit = 10) {
    const { startDate: s, endDate: e } = startDate && endDate
      ? { startDate, endDate }
      : getDefaultDateRange();

    return this.runGa4Report(async (client, propertyId) => {
    const [response] = await client.runReport({
      property: propertyId,
      dateRanges: [{ startDate: s, endDate: e }],
      dimensions: [{ name: 'pagePath' }],
      metrics: [
        { name: 'screenPageViews' },
        { name: 'sessions' },
      ],
      limit,
    });

    const data =
      response.rows?.map((row) => ({
        pagePath: row.dimensionValues?.[0]?.value ?? '/',
        pageViews: parseInt(row.metricValues?.[0]?.value ?? '0', 10),
        sessions: parseInt(row.metricValues?.[1]?.value ?? '0', 10),
      })) ?? [];

    return { data };
    });
  }

  async getDemographics(startDate?: string, endDate?: string, limit = 10) {
    const { startDate: s, endDate: e } = startDate && endDate
      ? { startDate, endDate }
      : getDefaultDateRange();

    return this.runGa4Report(async (client, propertyId) => {
    const [response] = await client.runReport({
      property: propertyId,
      dateRanges: [{ startDate: s, endDate: e }],
      dimensions: [{ name: 'country' }],
      metrics: [{ name: 'activeUsers' }],
      limit,
    });

    const byCountry =
      response.rows?.map((row) => ({
        country: row.dimensionValues?.[0]?.value ?? '(not set)',
        users: parseInt(row.metricValues?.[0]?.value ?? '0', 10),
      })) ?? [];

    return { byCountry };
    });
  }
}
