import { Module } from '@nestjs/common'
import { AppController } from './app.controller.js'
import { AppService } from './app.service.js'
import { UsersModule } from './users/users.module.js'
import { PrismaModule } from './prisma/prisma.module.js'
import { AdminModule } from './admin/admin.module.js'
import { InquiriesModule } from './inquiries/inquiries.module.js'
import { FavoritesModule } from './favorites/favorites.module.js'
import { PropertiesModule } from './properties/properties.module.js'
import { CategoriesModule } from './categories/categories.module.js'
import { AuthModule } from './auth/auth.module.js'
import { CurrencyModule } from './currency/currency.module.js'
import { StorageModule } from './storage/storage.module.js'
import { ServeStaticModule } from '@nestjs/serve-static'
import { join } from 'path'
import { setUploadHeaders } from './common/upload/upload-headers.js'

@Module({
  imports: [
    PrismaModule,
    StorageModule,
    UsersModule,
    AuthModule,
    CategoriesModule,
    PropertiesModule,
    FavoritesModule,
    InquiriesModule,
    AdminModule,
    CurrencyModule,
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
      serveStaticOptions: {
        setHeaders: setUploadHeaders,
      },
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
