import { Module } from '@nestjs/common';
import { AuditService } from './audit.service';
import { ActivityController } from './activity.controller';
import { PrismaModule } from '../common/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ActivityController],
  providers: [AuditService],
  exports: [AuditService],
})
export class ActivityModule {}
