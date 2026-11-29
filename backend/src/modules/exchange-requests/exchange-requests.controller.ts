import {
  Controller, Get, Post, Patch, Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ExchangeRequestsService } from './exchange-requests.service';
import { CreateExchangeRequestDto, QueryExchangeRequestsDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Exchange Requests')
@Controller('exchange-requests')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ExchangeRequestsController {
  constructor(private readonly exchangeRequestsService: ExchangeRequestsService) {}

  @Post()
  @ApiOperation({ summary: 'Send a skill exchange request to another student' })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateExchangeRequestDto,
  ) {
    return this.exchangeRequestsService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List sent, received, or historical exchange requests' })
  findAll(
    @CurrentUser('id') userId: string,
    @Query() query: QueryExchangeRequestsDto,
  ) {
    return this.exchangeRequestsService.findAll(userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get detailed view of a specific exchange request' })
  findOne(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.exchangeRequestsService.findOne(userId, id);
  }

  @Patch(':id/accept')
  @ApiOperation({ summary: 'Accept a pending exchange request (recipient only)' })
  accept(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.exchangeRequestsService.accept(userId, id);
  }

  @Patch(':id/reject')
  @ApiOperation({ summary: 'Reject a pending exchange request (recipient only)' })
  reject(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.exchangeRequestsService.reject(userId, id);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel an exchange request' })
  cancel(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.exchangeRequestsService.cancel(userId, id);
  }

  @Patch(':id/complete')
  @ApiOperation({ summary: 'Mark an accepted exchange as completed' })
  complete(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.exchangeRequestsService.complete(userId, id);
  }
}

