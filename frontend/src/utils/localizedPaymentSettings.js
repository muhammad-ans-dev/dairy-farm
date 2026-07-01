export const mergeLocalizedPaymentSettings = (localizedPayment = {}, englishPayment = {}) => {
  const localizedBank = localizedPayment.bankTransfer || {};
  const englishBank = englishPayment.bankTransfer || {};

  return {
    ...localizedPayment,
    bankTransfer: {
      ...localizedBank,
      enabled: englishBank.enabled ?? localizedBank.enabled ?? true,
      accountTitle: localizedBank.accountTitle || englishBank.accountTitle || '',
      bankName: localizedBank.bankName || englishBank.bankName || '',
      accountNumber: localizedBank.accountNumber || englishBank.accountNumber || '',
      iban: localizedBank.iban || englishBank.iban || '',
    },
  };
};

export default mergeLocalizedPaymentSettings;
