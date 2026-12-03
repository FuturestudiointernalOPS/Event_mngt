import { Module } from '@nestjs/common';
import { AccountMembershipsService } from './account-memberships.service';
import { AccountProfileController } from './account-profile.controller';
import { AccountProfileService } from './account-profile.service';
import { AuthController } from './auth.controller';
import { AuthRegistrationService } from './auth-registration.service';
import { AuthService } from './auth.service';
import { MfaController } from './mfa.controller';
import { MfaService } from './mfa.service';
import { AuthCookieService } from './session-cookies';

@Module({
  controllers: [AuthController, MfaController, AccountProfileController],
  providers: [
    AuthService,
    AuthRegistrationService,
    AccountMembershipsService,
    AccountProfileService,
    AuthCookieService,
    MfaService,
  ],
  exports: [AuthService, AuthRegistrationService],
})
export class AuthModule {}
