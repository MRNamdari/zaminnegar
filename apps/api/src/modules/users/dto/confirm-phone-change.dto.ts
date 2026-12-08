import { VerifyRegistrationDto } from '../../auth/dto/verify-registration.dto';

/** The new phone number and the 6-digit code that was sent to it: the same two fields as finishing a registration. */
export class ConfirmPhoneChangeDto extends VerifyRegistrationDto {}
