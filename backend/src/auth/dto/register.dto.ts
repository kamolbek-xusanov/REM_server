import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator'
import { Trim } from '../../common/decorators/trim/trim.decorator.js'
import { IsPhone } from '../../common/decorators/is-phone/is-phone.decorator.js'

export class RegisterDto {
  @Trim()
  @IsString({ message: 'Fullname must be a string' })
  @IsNotEmpty()
  @MaxLength(100)
  fullName: string

  @IsEmail()
  email: string

  @IsString({ message: 'Password must be a string' })
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password: string

  @IsOptional()
  @Trim()
  @IsString({ message: 'Phone must be a string' })
  @IsPhone()
  phone?: string
}
