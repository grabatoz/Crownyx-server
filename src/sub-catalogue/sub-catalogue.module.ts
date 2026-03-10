import { Module } from '@nestjs/common';
import { SubCatalogueController } from './sub-catalogue.controller';
import { SubCatalogueService } from './sub-catalogue.service';
import { PrismaModule } from '../common/prisma/prisma.module';
import { ActivityModule } from '../activity/activity.module';

@Module({
  imports: [PrismaModule, ActivityModule],
  controllers: [SubCatalogueController],
  providers: [SubCatalogueService],
  exports: [SubCatalogueService],
})
export class SubCatalogueModule {}
