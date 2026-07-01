import assert from 'node:assert/strict';

import {
  getPathLanguage,
  localizePath,
  stripLanguagePrefix,
} from '../src/i18n/translations.js';

assert.equal(getPathLanguage('/'), 'en');
assert.equal(getPathLanguage('/shop'), 'en');
assert.equal(getPathLanguage('/ur'), 'ur');
assert.equal(getPathLanguage('/ur/shop'), 'ur');

assert.equal(localizePath('/shop', 'ur'), '/ur/shop');
assert.equal(localizePath('/ur/shop', 'en'), '/shop');
assert.equal(localizePath('/ur', 'en'), '/');
assert.equal(localizePath('/checkout?step=payment', 'ur'), '/ur/checkout?step=payment');
assert.equal(stripLanguagePrefix('/ur/orders/history'), '/orders/history');

console.log('English/Urdu route round-trip checks passed.');
