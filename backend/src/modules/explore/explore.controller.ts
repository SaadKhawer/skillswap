import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ExploreService } from './explore.service';
import { ExploreQueryDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Explore')
@Controller('explore')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ExploreController {
  constructor(private readonly exploreService: ExploreService) {}

  @Get('skills')
  @ApiOperation({ summary: 'Search and filter teaching skills across students' })
  exploreSkills(
    @Query() query: ExploreQueryDto,
    @CurrentUser('id') currentUserId: string,
  ) {
    return this.exploreService.exploreSkills(query, currentUserId);
  }

  @Get('students')
  @ApiOperation({ summary: 'Search and filter students by skills, university, and location' })
  exploreStudents(
    @Query() query: ExploreQueryDto,
    @CurrentUser('id') currentUserId: string,
  ) {
    return this.exploreService.exploreStudents(query, currentUserId);
  }

  @Get('students/:id')
  @ApiOperation({ summary: 'Get public detail view of a student' })
  getStudentDetail(@Param('id') id: string) {
    return this.exploreService.getStudentPublicDetail(id);
  }
}

