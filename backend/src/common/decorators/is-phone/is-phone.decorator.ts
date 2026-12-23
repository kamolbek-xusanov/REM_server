import { applyDecorators } from '@nestjs/common'
import { Matches, MaxLength } from 'class-validator'

const PHONE_PATTERN = /^(?=(?:\D*\d){5,15}\D*$)\+?[\d ().-]+$/

export const IsPhone = () =>
  applyDecorators(
    MaxLength(32),
    Matches(PHONE_PATTERN, { message: 'phone must be a valid phone number (5 to 15 digits)' }),
  )
