import crypto from 'node:crypto';

export function normalizePhoneDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('90')) {
    return `0${digits.slice(2)}`;
  }
  if (digits.length === 10 && digits.startsWith('5')) {
    return `0${digits}`;
  }
  return digits;
}

export function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

export function computePhoneKey(phone: string): string {
  return sha256Hex(`sihli-phone-v1:${normalizePhoneDigits(phone)}`);
}

export function computeAuthKey(phone: string, password: string): string {
  return sha256Hex(`sihli-login-v1:${normalizePhoneDigits(phone)}:${password.trim()}`);
}

export function computePasswordHash(phone: string, password: string): string {
  return sha256Hex(`sihli-pw-v1:${normalizePhoneDigits(phone)}:${password.trim()}`);
}
