import { ListingType } from '@prisma/client'
import { Transform, Type } from 'class-transformer'
import { IsEnum, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, Max, Min } from 'class-validator'
import { CURRENCIES } from '../../currency/currency.service.js'

const toNullableNumber = ({ value }: { value: unknown }) => (value === null || value === '' ? null : Number(value))

export class CreatePropertyDto {
  @IsString()
  @IsNotEmpty()
  title: string

  @IsString()
  @IsNotEmpty()
  description: string

  @IsString()
  @IsNotEmpty()
  address: string

  @IsString()
  @IsNotEmpty()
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
