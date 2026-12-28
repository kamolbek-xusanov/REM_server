import { Controller, Delete, Get, Body, Patch, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiBody, ApiConsumes } from '@nestjs/swagger'
import { UsersService } from './users.service.js'
import { UpdateUserDto } from './dto/update-user.dto.js'
import { JwtAuthGuard } from '../common/guards/jwt-auth/jwt-auth.guard.js'
import { CurrentUser } from '../common/decorators/current-user/current-user.decorator.js'
import { imageUploadOptions } from '../common/upload/image-upload-options.js'

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@CurrentUser('id') userId: number) {
    return this.usersService.findMe(userId)
  }

  @Patch('me')
  updateMe(@CurrentUser('id') userId: number, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.updateMe(userId, updateUserDto)
  }

  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @Post('me/avatar')
  @UseInterceptors(FileInterceptor('file', imageUploadOptions(3)))
  uploadAvatar(@CurrentUser('id') userId: number, @UploadedFile() file: Express.Multer.File) {
    return this.usersService.setAvatar(userId, file)
  }

  @Delete('me/avatar')
  removeAvatar(@CurrentUser('id') userId: number) {
    return this.usersService.removeAvatar(userId)
  }
}
