import { Module } from '@nestjs/common';
import { DropiModule } from '../dropi/dropi.module';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { CatalogService } from './catalog.service';
import { CatalogController } from './catalog.controller';
@Module({
  imports: [DropiModule, CloudinaryModule],
  providers: [CatalogService],
  controllers: [CatalogController],
  exports: [CatalogService],
})
export class CatalogModule {}
