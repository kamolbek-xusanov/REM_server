import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator'
import { Trim } from '../../common/decorators/trim/trim.decorator.js'
import { IsPhone } from '../../common/decorators/is-phone/is-phone.decorator.js'

export class CreateInquiryDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  message: string

  @IsOptional()
  @Trim()
  @IsString()
  @IsPhone()
  phone?: string
}
