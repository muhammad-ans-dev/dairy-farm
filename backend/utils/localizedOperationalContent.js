const firstDefined = (...values) => values.find(
  (value) => value !== undefined && value !== null && value !== ''
);

const mergeSupportOperationalContent = (localizedContent = {}, englishContent = {}) => {
  const localizedPayment = localizedContent.payment || {};
  const englishPayment = englishContent.payment || {};
  const localizedBank = localizedPayment.bankTransfer || {};
  const englishBank = englishPayment.bankTransfer || {};

  return {
    ...localizedContent,
    payment: {
      ...localizedPayment,
      bankTransfer: {
        ...localizedBank,
        enabled: firstDefined(englishBank.enabled, localizedBank.enabled, true),
        accountTitle: firstDefined(localizedBank.accountTitle, englishBank.accountTitle, ''),
        bankName: firstDefined(localizedBank.bankName, englishBank.bankName, ''),
        accountNumber: firstDefined(localizedBank.accountNumber, englishBank.accountNumber, ''),
        iban: firstDefined(localizedBank.iban, englishBank.iban, ''),
      },
    },
  };
};

const mergeLocalizedOperationalContent = (page, localizedContent, englishContent) => {
  if (page === 'support') {
    return mergeSupportOperationalContent(localizedContent, englishContent);
  }

  return localizedContent;
};

module.exports = {
  mergeLocalizedOperationalContent,
  mergeSupportOperationalContent,
};
