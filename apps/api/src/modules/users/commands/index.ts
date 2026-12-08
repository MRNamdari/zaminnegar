import { ConfirmPhoneChangeHandler } from './confirm-phone-change.handler';
import { UpdateUserHandler } from './update-user.handler';
import { UpdateUserProfileHandler } from './update-user-profile.handler';

export const UserCommandHandlers = [
  ConfirmPhoneChangeHandler,
  UpdateUserHandler,
  UpdateUserProfileHandler,
];
