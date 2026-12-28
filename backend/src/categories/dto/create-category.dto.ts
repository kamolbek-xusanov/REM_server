import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator'
import { Trim } from '../../common/decorators/trim/trim.decorator.js'

export class CreateCategoryDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Matches(/^[a-z0-9-]+$/)
  slug: string
}
