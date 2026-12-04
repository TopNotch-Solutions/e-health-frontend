/** Namibian mobile: 10 local digits (0…) or 12 E.164 digits (264… / +264…). */
const MOBILE_PREFIXES = new Set(['60', '81', '82', '83', '85']);

export function digitsOnly(value) {
  return String(value || '').replace(/\D/g, '');
}

function nationalSubscriber(digits) {
  if (digits.startsWith('264') && digits.length === 12) return digits.slice(3);
  if (digits.startsWith('0') && digits.length === 10) return digits.slice(1);
  return null;
}

export function isValidNamibiaMobile(value) {
  const digits = digitsOnly(value);
  const subscriber = nationalSubscriber(digits);
  if (!subscriber || subscriber.length !== 9) return false;
  return MOBILE_PREFIXES.has(subscriber.slice(0, 2));
}

/** Returns an error message string, or null when valid. */
export function validateNamibiaMobile(value, { required = true, label = 'phone number' } = {}) {
  const digits = digitsOnly(value);
  if (!digits) {
    return required
      ? `Enter a Namibian ${label} (e.g. 0812345678 or +264812345678).`
      : null;
  }
  if (!isValidNamibiaMobile(value)) {
    return (
      `Enter a valid Namibian ${label}: 10 digits starting with 0, or +264… (12 digits). `
      + 'Mobile prefixes include 81 and 85.'
    );
  }
  return null;
}
