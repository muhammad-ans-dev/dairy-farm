import { useLanguage } from '../../i18n/LanguageContext';

const LanguageSwitcher = ({ compact = false, dark = false }) => {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      className={`inline-flex items-center rounded-xl border p-1 ${
        dark ? 'border-white/25 bg-white/10' : 'border-surface-200 bg-surface-50'
      }`}
      role="group"
      aria-label="Language"
      data-i18n-ignore="true"
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
          language === 'en'
            ? 'bg-primary-600 text-white shadow-sm'
            : dark ? 'text-white/80 hover:bg-white/10' : 'text-surface-600 hover:bg-white'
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
            ? 'bg-primary-600 text-white shadow-sm'
            : dark ? 'text-white/80 hover:bg-white/10' : 'text-surface-600 hover:bg-white'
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

export default LanguageSwitcher;

