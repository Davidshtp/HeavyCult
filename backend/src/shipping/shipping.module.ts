import { Module } from '@nestjs/common';
import { DropiModule } from '../dropi/dropi.module';
import { CatalogModule } from '../catalog/catalog.module';
import { ShippingService } from './shipping.service';
import { ShippingController } from './shipping.controller';
import { DropiGeographyService } from './dropi-geography.service';
@Module({
  imports: [DropiModule, CatalogModule],
  providers: [ShippingService, DropiGeographyService],
  controllers: [ShippingController],
  exports: [ShippingService, DropiGeographyService],
})
export class ShippingModule {}
