import { Body, Controller, Get, Post, Patch, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AiService } from './ai.service';
import { SubmitStudyQuizDto } from './dto/submit-study-quiz.dto';

@ApiTags('AI Suggestions')
@Controller('ai')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('suggestions')
  @ApiOperation({ summary: 'Get AI-powered skill recommendations for the current student' })
  getSuggestions(@CurrentUser('id') userId: string) {
    return this.aiService.getSuggestions(userId);
  }

  @Post('suggestions/refresh')
  @ApiOperation({ summary: 'Regenerate AI skill recommendations via Gemini API' })
  refreshSuggestions(@CurrentUser('id') userId: string) {
    return this.aiService.refreshSuggestions(userId);
  }

  @Patch('suggestions/:id/dismiss')
  @ApiOperation({ summary: 'Dismiss a skill suggestion' })
  dismissSuggestion(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.aiService.dismissSuggestion(userId, id);
  }

  @Get('sessions/:sessionId/study-guide')
  @ApiOperation({ summary: 'Get generated AI study guide and quiz for a session' })
  getSessionStudyGuide(
    @CurrentUser('id') userId: string,
    @Param('sessionId') sessionId: string,
  ) {
    return this.aiService.getSessionStudyGuide(userId, sessionId);
  }

  @Post('sessions/:sessionId/study-guide')
  @ApiOperation({ summary: 'Generate or regenerate an AI post-session summary and quiz' })
  generateSessionStudyGuide(
    @CurrentUser('id') userId: string,
    @Param('sessionId') sessionId: string,
  ) {
    return this.aiService.generateSessionStudyGuide(userId, sessionId);
  }

  @Post('sessions/:sessionId/study-guide/submit')
  @ApiOperation({ summary: 'Submit answers for an AI session quiz and grade score' })
  submitSessionQuiz(
    @CurrentUser('id') userId: string,
    @Param('sessionId') sessionId: string,
    @Body() dto: SubmitStudyQuizDto,
  ) {
    return this.aiService.submitSessionQuiz(userId, sessionId, dto.answers);
  }
}
