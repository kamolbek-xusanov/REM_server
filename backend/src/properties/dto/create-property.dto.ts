import { ListingType } from '@prisma/client'
import { Transform, Type } from 'class-transformer'
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator'
import { CURRENCIES } from '../../currency/currency.service.js'
import { Trim } from '../../common/decorators/trim/trim.decorator.js'

const toNullableNumber = ({ value }: { value: unknown }) => (value === null || value === '' ? null : Number(value))

export class CreatePropertyDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  description: string

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  address: string

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  price: number

  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  area: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  rooms?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  bathrooms?: number

  @IsEnum(ListingType)
  listingType: ListingType

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  categoryId: number

  @IsOptional()
  @IsIn(CURRENCIES)
  currency?: string

  @IsOptional()
  @Transform(toNullableNumber)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number | null

  @IsOptional()
  @Transform(toNullableNumber)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number | null
}
