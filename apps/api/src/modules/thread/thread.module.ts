import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ThreadController } from './thread.controller';
import { ThreadService } from './thread.service';
import { TrackerModule } from '../tracker/tracker.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [PrismaModule, TrackerModule, UserModule],
  controllers: [ThreadController],
  providers: [ThreadService],
  exports: [ThreadService],
})
export class ThreadModule {}

