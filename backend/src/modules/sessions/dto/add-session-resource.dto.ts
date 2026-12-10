import { IsNotEmpty, IsString, IsUrl, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddSessionResourceLinkDto {
  @ApiProperty({ example: 'React Hooks Official Docs' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title: string;

  @ApiProperty({ example: 'https://react.dev/reference/react' })
  @IsUrl({ require_protocol: true }, { message: 'Resource URL must start with http:// or https://' })
  @MaxLength(500)
  url: string;
}
