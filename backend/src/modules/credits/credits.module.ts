import { Global, Module } from '@nestjs/common';
import { CertificatesController, CreditsController } from './credits.controller';
import { CreditsService } from './credits.service';

@Global()
@Module({
  controllers: [CreditsController, CertificatesController],
  providers: [CreditsService],
  exports: [CreditsService],
})
export class CreditsModule {}
