import { Module } from '@nestjs/common';
import { SkillsService } from './skills.service';
import { SkillsController, UserSkillsController } from './skills.controller';

@Module({
  controllers: [SkillsController, UserSkillsController],
  providers: [SkillsService],
  exports: [SkillsService],
})
export class SkillsModule {}

