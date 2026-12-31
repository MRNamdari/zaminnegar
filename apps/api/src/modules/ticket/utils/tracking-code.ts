import { randomInt } from 'node:crypto';

export const TRACKING_CODE_UNIQUE_CONSTRAINT = 'uq_tickets__tracking_code';
export const TRACKING_CODE_MAX_ATTEMPTS = 10;

export const formatTrackingCode = (value: number): string =>
  String(value).padStart(8, '0');

export const generateTrackingCode = (): string =>
  formatTrackingCode(randomInt(0, 100_000_000));

export const isTrackingCodeUniqueViolation = (error: unknown): boolean => {
  if (typeof error !== 'object' || error === null || !('driverError' in error))
    return false;
  const { driverError } = error;
  if (typeof driverError !== 'object' || driverError === null) return false;
  return (
    'code' in driverError &&
    driverError.code === '23505' &&
    'constraint' in driverError &&
    driverError.constraint === TRACKING_CODE_UNIQUE_CONSTRAINT
  );
};
