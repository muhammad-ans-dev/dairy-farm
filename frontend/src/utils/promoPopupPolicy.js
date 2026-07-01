export const shouldSchedulePromo = ({
  hasPreferences,
  shownDuringVisit,
  functionalConsent,
  sessionMarked,
}) => (
  hasPreferences
  && !shownDuringVisit
  && !(functionalConsent && sessionMarked)
);

export const shouldRememberPromo = (functionalConsent) => Boolean(functionalConsent);
