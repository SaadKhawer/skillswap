import {
  Controller, Get, Patch, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { DashboardAnalyticsQueryDto, NotificationsQueryDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Dashboard')
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get authenticated student dashboard summary' })
  getSummary(@CurrentUser('id') userId: string) {
    return this.dashboardService.getSummary(userId);
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Get learning activity chart analytics for the authenticated student' })
  getAnalytics(
    @CurrentUser('id') userId: string,
    @Query() query: DashboardAnalyticsQueryDto,
  ) {
    return this.dashboardService.getAnalytics(userId, query);
  }

  @Get('notifications')
  @ApiOperation({ summary: 'Get notifications for the authenticated student' })
  getNotifications(
    @CurrentUser('id') userId: string,
    @Query() query: NotificationsQueryDto,
  ) {
    return this.dashboardService.getNotifications(userId, query);
  }

  @Patch('notifications/read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  markAllRead(@CurrentUser('id') userId: string) {
    return this.dashboardService.markAllNotificationsRead(userId);
  }

  @Patch('notifications/:id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  markRead(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.dashboardService.markNotificationRead(userId, id);
  }
}

