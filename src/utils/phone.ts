import i18nConfig from '@configs/i18n'

import parsePhoneNumber, { AsYouType } from 'libphonenumber-js/min'

// Phone helpers that require the libphonenumber-js runtime (~30KB gz).
// Import this module ONLY from code that's already lazy-loaded (dialog
// forms, estimate steps) or via `await import()` — utils/formatters and
// utils/properties/sanitizers are pulled into the root layout's bundle, so
// keeping libphonenumber out of them keeps it off every page's critical JS.

export const formatPhoneNumberAsYouType = (
  newVal: string,
  currentVal: string | null = ''
) => {
  // backspace handling
  if (newVal.length < (currentVal || '').length) return newVal
  // library formating
  return new AsYouType(i18nConfig.phoneNumberLocale).input(newVal)
}

export const sanitizePhoneNumber = (value: string | null | undefined) => {
  if (!value) return ''
  const phoneNumber = parsePhoneNumber(value, i18nConfig.phoneNumberLocale)
  return (phoneNumber?.number || '').replace('+', '')
}
