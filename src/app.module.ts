import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './common/prisma/prisma.module';
import { TransformUrlsInterceptor } from './common/interceptors/transform-urls.interceptor';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ProductsModule } from './products/products.module';
import { CategoriesModule } from './categories/categories.module';
import { ReviewsModule } from './reviews/reviews.module';
import { FeaturedModule } from './featured/featured.module';
import { SettingsModule } from './settings/settings.module';
import { TranslationsModule } from './translations/translations.module';
import { AboutModule } from './about/about.module';
import { MediaModule } from './media/media.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { CarouselModule } from './carousel/carousel.module';
import { CatalogueModule } from './catalogue/catalogue.module';
import { SubCatalogueModule } from './sub-catalogue/sub-catalogue.module';
import { ActivityModule } from './activity/activity.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { MailModule } from './mail/mail.module';
import { ContactModule } from './contact/contact.module';
import { RetailPartnersModule } from './retail-partners/retail-partners.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    MailModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    ProductsModule,
    CategoriesModule,
    ReviewsModule,
    FeaturedModule,
    SettingsModule,
    TranslationsModule,
    AboutModule,
    MediaModule,
    DashboardModule,
    CarouselModule,
    CatalogueModule,
    SubCatalogueModule,
    ActivityModule,
    AnalyticsModule,
    ContactModule,
    RetailPartnersModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_INTERCEPTOR,
      useFactory: (config: ConfigService) => new TransformUrlsInterceptor(config),
      inject: [ConfigService],
    },
  ],
})
export class AppModule {}
