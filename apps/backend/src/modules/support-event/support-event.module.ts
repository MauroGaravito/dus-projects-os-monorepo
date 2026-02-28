import { Module } from '@nestjs/common';
import { SupportEventController } from './support-event.controller';
import { SupportEventService } from './support-event.service';

@Module({
  controllers: [SupportEventController],
  providers: [SupportEventService],
})
export class SupportEventModule {}
