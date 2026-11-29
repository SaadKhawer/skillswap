import { Controller, Get, Post, Patch, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AiService } from './ai.service';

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
}
