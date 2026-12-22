import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { ASSETS } from './templates.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser('json', { limit: '400kb' }); // shop logos come as data URLs
  app.setGlobalPrefix('api');
  app.useStaticAssets(new URL('stamps/', ASSETS).pathname, { prefix: '/api/stamps', maxAge: '7d' });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  await app.listen(process.env.PORT ?? 3004);
}
await bootstrap();
