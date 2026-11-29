import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SkillsService } from './skills.service';
import { CreateUserSkillDto, UpdateUserSkillDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Skills')
@Controller('skills')
export class SkillsController {
  constructor(private readonly skillsService: SkillsService) {}

  @Get()
  @ApiOperation({ summary: 'List all skills in catalog' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'categoryId', required: false })
  findAll(@Query('search') search?: string, @Query('categoryId') categoryId?: string) {
    return this.skillsService.findAllSkills(search, categoryId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get skill details including teachers and learners' })
  findOne(@Param('id') id: string) {
    return this.skillsService.findSkillById(id);
  }
}

@ApiTags('User Skills (Teaching)')
@Controller('user-skills')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UserSkillsController {
  constructor(private readonly skillsService: SkillsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get all teaching skills for the authenticated user' })
  getMySkills(@CurrentUser('id') userId: string) {
    return this.skillsService.getMyUserSkills(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single teaching skill owned by the authenticated user' })
  getOne(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.skillsService.getMyUserSkillById(userId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Add a skill I can teach' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateUserSkillDto) {
    return this.skillsService.createUserSkill(userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit a teaching skill' })
  update(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateUserSkillDto,
  ) {
    return this.skillsService.updateUserSkill(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove a teaching skill' })
  remove(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.skillsService.deleteUserSkill(userId, id);
  }
}

