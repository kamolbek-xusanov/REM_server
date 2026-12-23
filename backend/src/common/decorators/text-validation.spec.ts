import { ValidationPipe } from '@nestjs/common'
import { describe, expect, it } from 'vitest'
import { RegisterDto } from '../../auth/dto/register.dto.js'
import { CreateCategoryDto } from '../../categories/dto/create-category.dto.js'
import { CreateInquiryDto } from '../../inquiries/dto/create-inquiry.dto.js'
import { UpdateUserDto } from '../../users/dto/update-user.dto.js'

const pipe = new ValidationPipe({ whitelist: true, transform: true })
const run = (metatype: new () => object, body: object) => pipe.transform(body, { type: 'body', metatype })
const rejects = (metatype: new () => object, body: object) => expect(run(metatype, body)).rejects.toThrow()

const register = { fullName: 'Ali Valiyev', email: 'ali@example.com', password: 'secret1' }

describe('trimming', () => {
  it('removes surrounding spaces before validating', async () => {
    const dto = await run(RegisterDto, { ...register, fullName: '  Ali Valiyev  ', phone: ' +998 90 123-45-67 ' })
    expect(dto).toMatchObject({ fullName: 'Ali Valiyev', phone: '+998 90 123-45-67' })
  })

  it('rejects text that is only spaces', async () => {
    await rejects(RegisterDto, { ...register, fullName: '    ' })
    await rejects(CreateInquiryDto, { message: '   \n  ' })
  })
})

describe('length limits', () => {
  it('accepts values at the limit and rejects one more', async () => {
    await run(RegisterDto, { ...register, fullName: 'a'.repeat(100) })
    await rejects(RegisterDto, { ...register, fullName: 'a'.repeat(101) })
    await run(UpdateUserDto, { fullName: 'a'.repeat(100) })
    await rejects(UpdateUserDto, { fullName: 'a'.repeat(101) })
    await run(CreateInquiryDto, { message: 'a'.repeat(1000) })
    await rejects(CreateInquiryDto, { message: 'a'.repeat(1001) })
    await run(CreateCategoryDto, { name: 'a'.repeat(100), slug: 'a'.repeat(100) })
    await rejects(CreateCategoryDto, { name: 'a'.repeat(101), slug: 'kvartira' })
    await rejects(CreateCategoryDto, { name: 'Kvartira', slug: 'a'.repeat(101) })
  })
})

describe('phone numbers', () => {
  const good = ['+998 90 123-45-67', '+998901234567', '(90) 123 45 67', '90.123.45.67', '12345']
  const bad = [
    'abc',
    '123',
    '+',
    '++998901234567',
    '<script>alert(1)</script>',
    'javascript:alert(1)',
    '+998901234567\nBCC: x',
    '1'.repeat(16),
    '+998 90 123-45-67 '.repeat(3),
  ]

  it.each(good)('accepts %s', async (phone) => {
    await run(RegisterDto, { ...register, phone })
    await run(CreateInquiryDto, { message: 'Salom', phone })
    await run(UpdateUserDto, { phone })
  })

  it.each(bad)('rejects %j', async (phone) => {
    await rejects(RegisterDto, { ...register, phone })
    await rejects(CreateInquiryDto, { message: 'Salom', phone })
    await rejects(UpdateUserDto, { phone })
  })

  it('keeps the phone optional where it was optional', async () => {
    await run(RegisterDto, register)
    await run(CreateInquiryDto, { message: 'Salom' })
    await rejects(UpdateUserDto, { phone: '' })
  })
})

describe('what is deliberately not rejected', () => {
  it('keeps HTML-looking text as plain text (it is escaped when displayed)', async () => {
    const dto = await run(RegisterDto, { ...register, fullName: '<b>Ali</b> & "Vali"' })
    expect(dto).toMatchObject({ fullName: '<b>Ali</b> & "Vali"' })
    const inquiry = await run(CreateInquiryDto, { message: 'narx < 50 000 va > 20 000' })
    expect(inquiry).toMatchObject({ message: 'narx < 50 000 va > 20 000' })
  })

  it('still drops fields that are not in the DTO', async () => {
    const dto = await run(UpdateUserDto, { fullName: 'Ali', role: 'ADMIN' })
    expect(dto).not.toHaveProperty('role')
  })
})
