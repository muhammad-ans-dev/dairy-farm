import { useAdminLanguage } from '../../i18n/admin/AdminLanguageContext';

const AdminLanguageSwitcher = ({ compact = true, dark = false }) => {
  const { language, setLanguage } = useAdminLanguage();

  const baseClass = dark
    ? 'border-white/15 bg-white/10'
    : 'border-surface-200 bg-surface-50';

  const inactiveClass = dark
    ? 'text-white/80 hover:bg-white/10'
    : 'text-surface-600 hover:bg-white';

  return (
    <div
      className={`inline-flex items-center rounded-xl border p-1 ${baseClass}`}
      role="group"
      aria-label="Admin language"
      data-admin-i18n-ignore="true"
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
          language === 'en'
            ? 'bg-amber-600 text-white shadow-sm'
            : inactiveClass
        }`}
        aria-pressed={language === 'en'}
      >
        {compact ? 'EN' : 'English'}
      </button>
      <button
        type="button"
        onClick={() => setLanguage('ur')}
        className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
          language === 'ur'
            ? 'bg-amber-600 text-white shadow-sm'
            : inactiveClass
        }`}
        aria-pressed={language === 'ur'}
        lang="ur"
        dir="rtl"
      >
        اردو
      </button>
    </div>
  );
};

export default AdminLanguageSwitcher;
