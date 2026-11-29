import { Module } from '@nestjs/common';
import { LearningGoalsService } from './learning-goals.service';
import { LearningGoalsController } from './learning-goals.controller';
import { SkillsModule } from '../skills/skills.module';

@Module({
  imports: [SkillsModule],
  controllers: [LearningGoalsController],
  providers: [LearningGoalsService],
  exports: [LearningGoalsService],
})
export class LearningGoalsModule {}

