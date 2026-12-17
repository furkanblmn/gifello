import 'dotenv/config';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Response } from 'express';
import { mkdirSync } from 'node:fs';
import { AppModule } from './app.module';
import { appConfig } from './config/app.config';
import { storageConfig } from './config/storage.config';
import { PrismaService } from './database/prisma/prisma.service';
import { setupDocsAuth } from './docs/docs-auth.middleware';
import { setupSwagger } from './docs/swagger/setup-swagger';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.get(PrismaService).enableShutdownHooks(app);
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });
  app.enableCors({
    origin: appConfig.corsOrigin === '*' ? true : appConfig.corsOrigin,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  mkdirSync(storageConfig.uploadsDir, { recursive: true });
  app.useStaticAssets(storageConfig.uploadsDir, {
    prefix: `${storageConfig.publicPathPrefix}/`,
    index: false,
    dotfiles: 'deny',
    setHeaders: (res: Response, filePath: string) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');

      if (
        !/\.(jpe?g|png|webp|gif|heic|heif|mp4|mov|webm|3gp|mp3|m4a|aac|wav|ogg|weba)$/i.test(
          filePath,
        )
      ) {
        res.setHeader('Content-Disposition', 'attachment');
      }
    },
  });
  setupDocsAuth(app);
  setupSwagger(app);
  await app.listen(appConfig.port);
}
void bootstrap();
