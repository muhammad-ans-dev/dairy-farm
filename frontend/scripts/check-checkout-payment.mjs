import assert from 'node:assert/strict';

import { mergeLocalizedPaymentSettings } from '../src/utils/localizedPaymentSettings.js';

const localized = {
  eyebrow: 'ادائیگی',
  bankTransfer: {
    enabled: true,
    accountTitle: '',
    bankName: '',
    accountNumber: '',
    iban: '',
    instructions: 'اردو ہدایات',
    safetyNote: 'محفوظ ادائیگی',
  },
};

const english = {
  bankTransfer: {
    enabled: true,
    accountTitle: 'Abdullah Dairy Farm',
    bankName: 'Production Bank',
    accountNumber: '123456789',
    iban: 'PK00PRODUCTION',
    instructions: 'English instructions',
  },
};

const result = mergeLocalizedPaymentSettings(localized, english);

assert.equal(result.eyebrow, localized.eyebrow);
assert.equal(result.bankTransfer.accountTitle, english.bankTransfer.accountTitle);
assert.equal(result.bankTransfer.bankName, english.bankTransfer.bankName);
assert.equal(result.bankTransfer.accountNumber, english.bankTransfer.accountNumber);
assert.equal(result.bankTransfer.iban, english.bankTransfer.iban);
assert.equal(result.bankTransfer.instructions, localized.bankTransfer.instructions);
assert.equal(result.bankTransfer.safetyNote, localized.bankTransfer.safetyNote);

console.log('Urdu checkout bank-transfer fallback check passed.');
