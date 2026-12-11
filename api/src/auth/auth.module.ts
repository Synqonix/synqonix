import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { UsersController } from '../users/users.controller.js';
import { ApiTokensController } from './api-tokens.controller.js';
import { ApiTokensService } from './api-tokens.service.js';
import { AuthTokenService } from './auth-token.service.js';
import { AuthController } from './auth.controller.js';
import { ExtensionAuthController } from './extension-auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { LoginThrottleService } from './login-throttle.service.js';
import { TwoFactorService } from './two-factor.service.js';

@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController, ExtensionAuthController, ApiTokensController, UsersController],
  providers: [
    AuthService,
    AuthTokenService,
    ApiTokensService,
    LoginThrottleService,
    TwoFactorService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
  exports: [AuthTokenService, LoginThrottleService],
})
export class AuthModule {}
