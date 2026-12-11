import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AbilityFactory } from './abilities/ability.factory';
import { AccessPolicyService } from './abilities/access-policy.service';
import { AUTH_CONFIG, loadAccessConfig, type AuthConfig } from './auth.config';
import { AuthCommandHandlers } from './commands';
import { ActiveProjectController } from './controllers/active-project.controller';
import { AuthController } from './controllers/auth.controller';
import { OtpLoginController } from './controllers/otp-login.controller';
import { LoginMethodsController } from './controllers/login-methods.controller';
import { OtpChallenge } from './entities/otp-challenge.entity';
import { Session } from './entities/session.entity';
import { PermissionsGuard } from './guards/permissions.guard';
import { SessionAuthGuard } from './guards/session-auth.guard';
import { UserRoleAssignmentsPersistenceModule } from '../user-role-assignments/user-role-assignments-persistence.module';
import { RolesPersistenceModule } from '../roles/roles-persistence.module';
import { UsersPersistenceModule } from '../users/users-persistence.module';
import { OtpService } from './services/otp.service';
import { PasswordService } from './services/password.service';
import { RecordAccessService } from './access/record-access.service';
import { QueryScopeService } from './access/query-scope';
import { documentAccess } from './access/definitions/document.access';
import { ResourceAccessRegistry } from './access/resource-access';
import { SessionCookieService } from './services/session-cookie.service';
import { SessionService } from './services/session.service';
import { SuperadminBootstrapService } from './services/superadmin-bootstrap.service';
import { ConsoleSmsGateway } from './sms/console-sms.gateway';
import { SimorghSmsGateway } from './sms/simorgh-sms.gateway';
import { SmsGateway } from './sms/sms.gateway';

/**
 * Authentication/session endpoints and shared authorization infrastructure. User, role and role-assignment APIs
 * are registered in their own feature modules; this global module provides the session and permission guards.
 *
 * The delivery of SMS codes is chosen by SMS_DRIVER: `console` (default, development only) or `simorgh`.
 */
@Global()
@Module({
  imports: [
    CqrsModule,
    TypeOrmModule.forFeature([Session, OtpChallenge]),
    UsersPersistenceModule,
    RolesPersistenceModule,
    UserRoleAssignmentsPersistenceModule,
  ],
  controllers: [
    AuthController,
    OtpLoginController,
    LoginMethodsController,
    ActiveProjectController,
  ],
  providers: [
    {
      provide: AUTH_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService): AuthConfig =>
        loadAccessConfig(config),
    },
    {
      provide: SmsGateway,
      inject: [AUTH_CONFIG, ConfigService],
      useFactory: (auth: AuthConfig, config: ConfigService): SmsGateway => {
        if (auth.sms.driver === 'simorgh')
          return new SimorghSmsGateway(config);
        if (
          config.get<string>('NODE_ENV') === 'production' &&
          !auth.sms.allowConsoleInProduction
        ) {
          throw new Error(
            'SMS_DRIVER=console would print one-time codes to the log; configure a real SMS driver for production',
          );
        }
        return new ConsoleSmsGateway();
      },
    },
    PasswordService,
    OtpService,
    SessionService,
    SessionCookieService,
    ResourceAccessRegistry,
    RecordAccessService,
    QueryScopeService,
    AbilityFactory,
    AccessPolicyService,
    SuperadminBootstrapService,
    ...AuthCommandHandlers,
    // Order matters: authenticate first, then authorize.
    { provide: APP_GUARD, useClass: SessionAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
  exports: [
    AUTH_CONFIG,
    AccessPolicyService,
    ResourceAccessRegistry,
    RecordAccessService,
    QueryScopeService,
    OtpService,
    PasswordService,
    SessionService,
  ],
})
export class AuthModule {
  constructor(registry: ResourceAccessRegistry) {
    registry.register(documentAccess); // until the document module exists
  }
}
