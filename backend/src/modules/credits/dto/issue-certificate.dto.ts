import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class IssueCertificateDto {
  @ApiProperty({ description: 'Skill ID for which the student has completed teaching sessions' })
  @IsString()
  @IsNotEmpty()
  skillId: string;
}
