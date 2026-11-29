import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { MessagingModule } from '../messaging/messaging.module';
import { CategoriesModule } from '../categories/categories.module';

@Module({
  imports: [MessagingModule, CategoriesModule],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}

