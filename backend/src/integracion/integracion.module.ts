import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MetaAdsModule } from '../meta/meta-ads.module';
import { Integracion } from './entity/integracion.entity';
import { IntegracionController } from './integracion.controller';
import { IntegracionService } from './integracion.service';

@Module({
  imports: [TypeOrmModule.forFeature([Integracion]), MetaAdsModule],
  controllers: [IntegracionController],
  providers: [IntegracionService],
  exports: [IntegracionService],
})
export class IntegracionModule {}
