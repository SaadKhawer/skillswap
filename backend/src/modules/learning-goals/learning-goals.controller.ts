import {
  Controller, Get, Post, Patch, Delete, Param, Body, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { LearningGoalsService } from './learning-goals.service';
import { CreateLearningGoalDto, UpdateLearningGoalDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Learning Goals')
@Controller('learning-goals')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class LearningGoalsController {
  constructor(private readonly learningGoalsService: LearningGoalsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get all learning goals for the authenticated user' })
  getMyGoals(@CurrentUser('id') userId: string) {
    return this.learningGoalsService.getMyGoals(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single learning goal owned by the authenticated user' })
  getOne(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.learningGoalsService.getMyGoalById(userId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Add a new learning goal' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateLearningGoalDto) {
    return this.learningGoalsService.createGoal(userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit a learning goal' })
  update(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateLearningGoalDto,
  ) {
    return this.learningGoalsService.updateGoal(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove a learning goal' })
  remove(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.learningGoalsService.deleteGoal(userId, id);
  }
}

