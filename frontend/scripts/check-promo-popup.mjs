import assert from 'node:assert/strict';

import {
  shouldRememberPromo,
  shouldSchedulePromo,
} from '../src/utils/promoPopupPolicy.js';

assert.equal(shouldSchedulePromo({
  hasPreferences: false,
  shownDuringVisit: false,
  functionalConsent: false,
  sessionMarked: false,
}), false);

assert.equal(shouldSchedulePromo({
  hasPreferences: true,
  shownDuringVisit: false,
  functionalConsent: false,
  sessionMarked: false,
}), true);

assert.equal(shouldSchedulePromo({
  hasPreferences: true,
  shownDuringVisit: false,
  functionalConsent: true,
  sessionMarked: true,
}), false);

assert.equal(shouldSchedulePromo({
  hasPreferences: true,
  shownDuringVisit: true,
  functionalConsent: false,
  sessionMarked: false,
}), false);

assert.equal(shouldRememberPromo(false), false);
assert.equal(shouldRememberPromo(true), true);

console.log('Promotional popup consent and session policy check passed.');
