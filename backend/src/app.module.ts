import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './common/prisma/prisma.module';
import { EmailModule } from './common/email/email.module';
import { AuthModule } from './modules/auth/auth.module';
import { ProfileModule } from './modules/profile/profile.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { SkillsModule } from './modules/skills/skills.module';
import { LearningGoalsModule } from './modules/learning-goals/learning-goals.module';
import { ExploreModule } from './modules/explore/explore.module';
import { MatchingModule } from './modules/matching/matching.module';
import { ExchangeRequestsModule } from './modules/exchange-requests/exchange-requests.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { MessagingModule } from './modules/messaging/messaging.module';
import { SessionsModule } from './modules/sessions/sessions.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { ReportsModule } from './modules/reports/reports.module';
import { AdminModule } from './modules/admin/admin.module';
import { AiModule } from './modules/ai/ai.module';
import { CreditsModule } from './modules/credits/credits.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
      serveStaticOptions: { index: false },
    }),
    PrismaModule,
    EmailModule,
    AuthModule,
    ProfileModule,
    CategoriesModule,
    SkillsModule,
    LearningGoalsModule,
    ExploreModule,
    MatchingModule,
    ExchangeRequestsModule,
    DashboardModule,
    NotificationsModule,
    MessagingModule,
    SessionsModule,
    ReviewsModule,
    ReportsModule,
    AdminModule,
    AiModule,
    CreditsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
