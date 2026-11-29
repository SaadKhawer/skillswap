import {
  Controller, Get, Post, Param, Body, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto, ReportReviewDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Reviews')
@Controller('reviews')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a review for a completed session/exchange' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateReviewDto) {
    return this.reviewsService.create(userId, dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get reviews received, given, average rating, and eligible sessions' })
  getMyReviews(@CurrentUser('id') userId: string) {
    return this.reviewsService.getMyReviews(userId);
  }

  @Get('users/:userId')
  @ApiOperation({ summary: 'Get public reviews and average rating for a student' })
  getUserReviews(@Param('userId') targetId: string) {
    return this.reviewsService.getUserReviews(targetId);
  }

  @Post(':id/report')
  @ApiOperation({ summary: 'Report an inappropriate review' })
  reportReview(
    @CurrentUser('id') userId: string,
    @Param('id') reviewId: string,
    @Body() dto: ReportReviewDto,
  ) {
    return this.reviewsService.reportReview(userId, reviewId, dto);
  }
}

