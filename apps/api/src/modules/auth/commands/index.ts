import { LoginHandler } from './login.handler';
import { LogoutHandler } from './logout.handler';
import { RegisterUserHandler } from './register-user.handler';
import { RenewSessionHandler } from './renew-session.handler';
import { SetActiveProjectHandler } from './set-active-project.handler';
import { RequestOtpLoginHandler } from './request-otp-login.handler';
import { RequestPasswordResetHandler } from './request-password-reset.handler';
import { ResetPasswordHandler } from './reset-password.handler';
import { VerifyOtpLoginHandler } from './verify-otp-login.handler';
import { DetermineLoginMethodsHandler } from '../queries/determine-login-methods.handler';
import { VerifyRegistrationHandler } from './verify-registration.handler';

export const AuthCommandHandlers = [
  RegisterUserHandler,
  VerifyRegistrationHandler,
  LoginHandler,
  LogoutHandler,
  RenewSessionHandler,
  SetActiveProjectHandler,
  RequestPasswordResetHandler,
  ResetPasswordHandler,
  RequestOtpLoginHandler,
  VerifyOtpLoginHandler,
  DetermineLoginMethodsHandler,
];
