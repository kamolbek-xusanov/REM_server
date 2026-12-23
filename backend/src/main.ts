import 'dotenv/config'
import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { AppModule } from './app.module.js'
import { securityHeaders } from './common/security/security-headers.js'


async function bootstrap() {
  const app = await NestFactory.create(AppModule)
    app.use(securityHeaders())

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  )
  const origins = process.env.CORS_ORIGIN?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
  app.enableCors({ origin: origins?.length ? origins : true })

  const config = new DocumentBuilder()
    .setTitle('Real Estate Marketplace API')
    .setDescription("Ko'chmas mulk e'lonlari platformasi")
    .setVersion('1.0')
    .addBearerAuth()
    .build()

  const document = SwaggerModule.createDocument(app, config)
  SwaggerModule.setup('api', app, document)

  app.enableCors({
    origin: [
      'https://remserver.netlify.app',
      'http://localhost:5173',
    ],
    credentials: true,
  });

  await app.listen(process.env.PORT ?? 3000)
}
await bootstrap()
