import { IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateEmailPreferencesDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  emailNotifications: boolean;
}
