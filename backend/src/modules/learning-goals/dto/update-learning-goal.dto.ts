import { PartialType } from '@nestjs/swagger';
import { CreateLearningGoalDto } from './create-learning-goal.dto';

export class UpdateLearningGoalDto extends PartialType(CreateLearningGoalDto) {}

