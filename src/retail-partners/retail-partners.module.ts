import { Module } from '@nestjs/common';
import { RetailPartnersController } from './retail-partners.controller';
import { RetailPartnersService } from './retail-partners.service';
import { PrismaModule } from '../common/prisma/prisma.module';
import { ActivityModule } from '../activity/activity.module';

@Module({
  imports: [PrismaModule, ActivityModule],
  controllers: [RetailPartnersController],
  providers: [RetailPartnersService],
  exports: [RetailPartnersService],
})
export class RetailPartnersModule {}
