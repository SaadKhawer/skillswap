import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const ALLOWED_NOTE_LANGUAGES = ['markdown', 'javascript', 'python', 'sql', 'html'] as const;

export class UpdateSessionNotesDto {
  @ApiProperty({ description: 'Shared collaborative notes or code content for the session' })
  @IsString()
  @MaxLength(50000)
  collaborativeNotes: string;

  @ApiPropertyOptional({ enum: ALLOWED_NOTE_LANGUAGES })
  @IsOptional()
  @IsString()
  @IsIn(ALLOWED_NOTE_LANGUAGES)
  notesLanguage?: (typeof ALLOWED_NOTE_LANGUAGES)[number];
}
