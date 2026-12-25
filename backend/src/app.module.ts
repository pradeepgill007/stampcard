import { Controller, Get, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthController, SessionGuard } from './auth.js';
import { CardsController } from './cards.js';
import { OffersController } from './offers.js';
import { OwnerController } from './owner.js';
import { models } from './models.js';
import { AdminShopsController, ShopsController } from './shops.js';
import { StripController } from './strip.js';
import { SupportController } from './support.js';
import { TemplatesController } from './templates.js';

const mongodbUri = process.env.MONGODB_URI;
if (!mongodbUri) {
  throw new Error(
    'MONGODB_URI is not set: copy backend/.env.example to backend/.env',
  );
}

@Controller('health')
class HealthController {
  // Pinged by the owner app on open, to wake the Render free instance.
  @Get()
  ok() {
    return { ok: true };
  }
}

@Module({
  imports: [
    MongooseModule.forRoot(mongodbUri),
    MongooseModule.forFeature(models),
  ],
  controllers: [
    HealthController,
    AuthController,
    AdminShopsController,
    ShopsController,
    CardsController,
    OwnerController,
    OffersController,
    TemplatesController,
    StripController,
    SupportController,
  ],
  providers: [SessionGuard],
})
export class AppModule {}
