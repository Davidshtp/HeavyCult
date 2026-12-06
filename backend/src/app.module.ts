import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { CloudinaryModule } from './cloudinary/cloudinary.module';
import { EnviosModule } from './envios/envios.module';
import { IntegracionModule } from './integracion/integracion.module';
import { MetaAdsModule } from './meta/meta-ads.module';
import { CatalogModule } from './catalog/catalog.module';
import { DropiModule } from './dropi/dropi.module';
import { ShippingModule } from './shipping/shipping.module';
import { OrdersModule } from './orders/orders.module';
import {
  DB_DATABASE,
  DB_HOST,
  DB_PASSWORD,
  DB_PORT,
  DB_USER,
} from './config/constants';
import { envValidationSchema } from './config/env.validation';
import { MailModule } from './mail/mail.module';
import { TokenModule } from './token/token.module';
import { UserModule } from './user/user.module';
import { WhatsappModule } from './whatsapp/whatsapp.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),

    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 100 }],
    }),

    ScheduleModule.forRoot(),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>(DB_HOST),
        port: config.get<number>(DB_PORT),
        username: config.get<string>(DB_USER),
        password: config.get<string>(DB_PASSWORD),
        database: config.get<string>(DB_DATABASE),
        autoLoadEntities: true,
        synchronize: false,
        logging: config.get<string>('NODE_ENV') !== 'production',
      }),
    }),

    UserModule,
    TokenModule,
    MailModule,
    CloudinaryModule,
    AuthModule,
    IntegracionModule,
    EnviosModule,
    DropiModule,
    CatalogModule,
    ShippingModule,
    OrdersModule,
    MetaAdsModule,
    WhatsappModule,
  ],
  controllers: [AppController],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
