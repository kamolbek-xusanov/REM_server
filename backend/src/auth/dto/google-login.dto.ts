import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator'

export class GoogleLoginDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(4096)
  credential: string

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  password?: string
}
