import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Header, Res,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RateLimit, RateLimitGuard } from '../../common/guards/rate-limit.guard';
import { CreateCategoryDto, UpdateCategoryDto } from '../categories/dto';
import {
  AdminActionReasonDto,
  AdminActivityQueryDto,
  AdminExchangesQueryDto,
  AdminExportQueryDto,
  AdminPaginationDto,
  AdminRangeQueryDto,
  AdminReportsQueryDto,
  AdminStudentsQueryDto,
  ResolveReportDto,
} from './dto';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard, RateLimitGuard)
@Roles('ADMIN')
@RateLimit(120, 60)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get admin platform overview and real-time analytics' })
  getOverview(@Query() query: AdminRangeQueryDto) {
    return this.adminService.getOverview(query);
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Get extended platform analytics' })
  getAnalytics(@Query() query: AdminRangeQueryDto) {
    return this.adminService.getAnalytics(query);
  }

  @Get('students')
  @ApiOperation({ summary: 'List and filter registered users/students' })
  getStudents(@Query() query: AdminStudentsQueryDto) {
    return this.adminService.getStudents(query);
  }

  @Get('students/:id')
  @ApiOperation({ summary: 'Get detailed profile and stats of a user' })
  getStudentDetail(@Param('id') id: string) {
    return this.adminService.getStudentDetail(id);
  }

  @Patch('students/:id/block')
  @ApiOperation({ summary: 'Block (suspend) a user account' })
  blockUser(
    @CurrentUser('id') adminId: string,
    @Param('id') id: string,
    @Body() dto: AdminActionReasonDto,
  ) {
    return this.adminService.blockUser(adminId, id, dto);
  }

  @Patch('students/:id/unblock')
  @ApiOperation({ summary: 'Unblock (reactivate) a user account' })
  unblockUser(
    @CurrentUser('id') adminId: string,
    @Param('id') id: string,
    @Body() dto: AdminActionReasonDto,
  ) {
    return this.adminService.unblockUser(adminId, id, dto);
  }

  @Get('categories')
  @ApiOperation({ summary: 'List skill categories with pagination and search' })
  getCategories(@Query() query: AdminPaginationDto) {
    return this.adminService.getCategories(query);
  }

  @Post('categories')
  @ApiOperation({ summary: 'Create a skill category' })
  createCategory(@CurrentUser('id') adminId: string, @Body() dto: CreateCategoryDto) {
    return this.adminService.createCategory(adminId, dto);
  }

  @Patch('categories/:id')
  @ApiOperation({ summary: 'Update a skill category' })
  updateCategory(
    @CurrentUser('id') adminId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.adminService.updateCategory(adminId, id, dto);
  }

  @Delete('categories/:id')
  @ApiOperation({ summary: 'Delete an unused skill category' })
  deleteCategory(@CurrentUser('id') adminId: string, @Param('id') id: string) {
    return this.adminService.deleteCategory(adminId, id);
  }

  @Get('exchanges')
  @ApiOperation({ summary: 'List all platform skill exchange requests' })
  getExchanges(@Query() query: AdminExchangesQueryDto) {
    return this.adminService.getExchanges(query);
  }

  @Get('reports')
  @ApiOperation({ summary: 'List user and content reports' })
  getReports(@Query() query: AdminReportsQueryDto) {
    return this.adminService.getReports(query);
  }

  @Patch('reports/:id/resolve')
  @ApiOperation({ summary: 'Resolve or dismiss a report' })
  resolveReport(
    @CurrentUser('id') adminId: string,
    @Param('id') id: string,
    @Body() dto: ResolveReportDto,
  ) {
    return this.adminService.resolveReport(adminId, id, dto);
  }

  @Get('activity')
  @ApiOperation({ summary: 'Get admin audit log and platform activity timeline' })
  getActivity(@Query() query: AdminActivityQueryDto) {
    return this.adminService.getActivity(query);
  }

  @Get('export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @ApiOperation({ summary: 'Export real database records as CSV' })
  async exportCsv(@Query() query: AdminExportQueryDto, @Res() res: Response) {
    const csv = await this.adminService.exportCsv(query.resource);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="skillswap-${query.resource}-${new Date().toISOString().slice(0, 10)}.csv"`,
    );
    res.send(csv);
  }
}

