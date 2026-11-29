import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MatchingService } from './matching.service';
import { MatchingQueryDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Smart Matching')
@Controller('matching')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MatchingController {
  constructor(private readonly matchingService: MatchingService) {}

  @Get('recommendations')
  @ApiOperation({ summary: 'Get smart match recommendations for the authenticated student' })
  getRecommendations(
    @CurrentUser('id') currentUserId: string,
    @Query() query: MatchingQueryDto,
  ) {
    return this.matchingService.getRecommendations(currentUserId, query);
  }

  @Get('students/:studentId')
  @ApiOperation({ summary: 'Get detailed match breakdown with a specific student' })
  getMatchDetail(
    @CurrentUser('id') currentUserId: string,
    @Param('studentId') studentId: string,
  ) {
    return this.matchingService.getMatchDetail(currentUserId, studentId);
  }
}

