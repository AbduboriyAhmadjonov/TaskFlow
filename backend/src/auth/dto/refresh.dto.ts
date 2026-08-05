import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshDto {
  @ApiProperty({
    description: 'The refresh_token returned by POST /auth/login',
  })
  @IsNotEmpty()
  @IsString()
  refresh_token: string;
}
