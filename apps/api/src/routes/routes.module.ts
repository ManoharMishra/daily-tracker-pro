import { Module } from '@nestjs/common';
import { TrackerModule } from '../modules/tracker/tracker.module';
import { TrackerController } from './tracker.controller';

@Module({
  imports: [TrackerModule],
  controllers: [TrackerController],
})
export class RoutesModule {}
