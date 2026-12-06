import { Module } from '@nestjs/common';
import { DropiService } from './dropi.service';
import { DropiController } from './dropi.controller';
import { DropiBuyerProfileService } from './dropi-buyer-profile.service';
import { DropiBuyerProfileController } from './dropi-buyer-profile.controller';
@Module({
  providers: [DropiService, DropiBuyerProfileService],
  controllers: [DropiController, DropiBuyerProfileController],
  exports: [DropiService, DropiBuyerProfileService],
})
export class DropiModule {}
