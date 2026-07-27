import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';
import { getStaticPublicRoots, getStaticUploadRoots } from './common/local-storage';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.use(json({ limit: '100mb' }));
  app.use(urlencoded({ limit: '100mb', extended: true }));

  const configService = app.get(ConfigService);
  const port = configService.get('PORT') || 3000;
  const apiPrefix = configService.get('API_PREFIX') || 'api/v1';
  const corsOriginEnv = configService.get('CORS_ORIGIN') || 'http://localhost:5173';

  // Serve static files from all likely upload roots. This covers dev/prod cwd
  // differences and accidental uploads/uploads extraction.
  for (const root of getStaticUploadRoots()) {
    app.useStaticAssets(root, { prefix: '/uploads/' });
  }
  // Serve public assets (logo, etc.) for email templates.
  for (const root of getStaticPublicRoots()) {
    app.useStaticAssets(root, { prefix: '/public/' });
  }

  // Global prefix
  app.setGlobalPrefix(apiPrefix);

  // CORS - Allow multiple origins for development
  // Parse comma-separated origins from env or use default list
  const envOrigins = corsOriginEnv
    ? corsOriginEnv.split(',').map((o) => o.trim()).filter(Boolean)
    : [];
  const allowedOrigins = [
    ...envOrigins,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3001',
    'http://127.0.0.1:3001',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ];

  // Remove duplicates
  const uniqueOrigins = [...new Set(allowedOrigins)];

  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, Postman, etc.)
      if (!origin) {
        return callback(null, true);
      }

      // In development, allow all origins
      const isDevelopment = configService.get('NODE_ENV') === 'development';
      if (isDevelopment) {
        return callback(null, true);
      }

      // Check if origin is in allowed list
      if (uniqueOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    exposedHeaders: ['Authorization'],
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}/${apiPrefix}`);
}
bootstrap();
