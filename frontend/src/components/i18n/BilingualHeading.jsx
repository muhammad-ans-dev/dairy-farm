import { useLanguage } from '../../i18n/LanguageContext';

const BilingualHeading = ({
  english,
  urdu,
  englishHighlight,
  urduHighlight,
  highlightClassName = '',
}) => {
  const { isUrdu } = useLanguage();
  const text = isUrdu ? urdu : english;
  const highlightedText = isUrdu ? urduHighlight : englishHighlight;

  if (!highlightedText || !text.includes(highlightedText)) return text;

  const [before, after] = text.split(highlightedText);
  return (
    <>
      {before}
      <span className={highlightClassName}>{highlightedText}</span>
      {after}
    </>
  );
};

export default BilingualHeading;
