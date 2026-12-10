import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreditsService } from './credits.service';
import { IssueCertificateDto } from './dto/issue-certificate.dto';

@ApiTags('Credits & Badges')
@Controller('credits')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CreditsController {
  constructor(private readonly creditsService: CreditsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current student skill credit balance, ledger, and badges' })
  getMyCredits(@CurrentUser('id') userId: string) {
    return this.creditsService.getMyCreditsOverview(userId);
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Get top campus mentors leaderboard' })
  getLeaderboard(@Query('limit') limit?: string) {
    const parsed = limit ? parseInt(limit, 10) : 10;
    return this.creditsService.getLeaderboard(Number.isNaN(parsed) ? 10 : parsed);
  }

  @Get('activity')
  @ApiOperation({ summary: 'Get learning streaks, XP tier, and 16-week contribution heatmap' })
  getActivityMetrics(@CurrentUser('id') userId: string) {
    return this.creditsService.getActivityMetrics(userId);
  }
}

@ApiTags('Certificates')
@Controller('certificates')
export class CertificatesController {
  constructor(private readonly creditsService: CreditsService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List issued certificates and eligible taught skills for current student' })
  getMyCertificates(@CurrentUser('id') userId: string) {
    return this.creditsService.getMyCertificates(userId);
  }

  @Post('issue')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Issue or refresh a verified SkillSwap mentor certificate' })
  issueCertificate(
    @CurrentUser('id') userId: string,
    @Body() dto: IssueCertificateDto,
  ) {
    return this.creditsService.issueCertificate(userId, dto.skillId);
  }

  @Get('verify/:code')
  @ApiOperation({ summary: 'Publicly verify a SkillSwap certificate by verification code' })
  verifyCertificate(@Param('code') code: string) {
    return this.creditsService.verifyCertificate(code);
  }
}
