const assert = require('node:assert/strict');
const { mergeSupportOperationalContent } = require('../utils/localizedOperationalContent');

const localized = {
  payment: {
    bankTransfer: {
      enabled: true,
      accountTitle: '',
      bankName: '',
      accountNumber: '',
      iban: '',
      instructions: 'اردو ہدایات',
      safetyNote: 'محفوظ ادائیگی',
    },
  },
};

const english = {
  payment: {
    bankTransfer: {
      enabled: true,
      accountTitle: 'Abdullah Dairy Farm',
      bankName: 'Production Bank',
      accountNumber: '123456789',
      iban: 'PK00PRODUCTION',
      instructions: 'English instructions',
    },
  },
};

const result = mergeSupportOperationalContent(localized, english).payment.bankTransfer;

assert.equal(result.accountTitle, english.payment.bankTransfer.accountTitle);
assert.equal(result.bankName, english.payment.bankTransfer.bankName);
assert.equal(result.accountNumber, english.payment.bankTransfer.accountNumber);
assert.equal(result.iban, english.payment.bankTransfer.iban);
assert.equal(result.instructions, localized.payment.bankTransfer.instructions);
assert.equal(result.safetyNote, localized.payment.bankTransfer.safetyNote);

console.log('Localized bank-transfer operational fallback check passed.');
