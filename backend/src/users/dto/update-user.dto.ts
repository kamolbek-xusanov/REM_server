import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator'
import { Trim } from '../../common/decorators/trim/trim.decorator.js'
import { IsPhone } from '../../common/decorators/is-phone/is-phone.decorator.js'

export class UpdateUserDto {
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullName?: string

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @IsPhone()
  phone?: string
}
