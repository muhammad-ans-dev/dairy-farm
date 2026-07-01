/**
 * WebsiteContent - Owner editor for public Home, About, Contact, and Support pages
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import websiteContentService from '../../services/websiteContentService';

const pages = [
  { id: 'home', label: 'Home', previewPath: '/', description: 'Hero, service sections, and homepage call to action' },
  { id: 'about', label: 'About', previewPath: '/about', description: 'Farm story, values, facts, and about-page call to action' },
  { id: 'contact', label: 'Contact', previewPath: '/contact', description: 'Contact cards, form text, map, and contact call to action' },
  { id: 'support', label: 'Support', previewPath: '/help', description: 'FAQs, support contact options, delivery, payment, and policies' },
];

const inputClass = 'w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-sm';
const textareaClass = `${inputClass} resize-y min-h-24`;

const clone = (value) => JSON.parse(JSON.stringify(value || {}));

const getPathValue = (source, path) => path.reduce((acc, key) => acc?.[key], source);

const setPathValue = (source, path, value) => {
  const next = clone(source);
  let pointer = next;
  path.slice(0, -1).forEach((key) => {
    if (pointer[key] === undefined) pointer[key] = typeof key === 'number' ? [] : {};
    pointer = pointer[key];
  });
  pointer[path[path.length - 1]] = value;
  return next;
};

const Field = ({ label, value, onChange, rows = 1, placeholder = '' }) => (
  <div>
    <label className="block text-xs font-semibold text-surface-600 mb-1.5">{label}</label>
    {rows > 1 ? (
      <textarea
        rows={rows}
        value={value || ''}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={textareaClass}
      />
    ) : (
      <input
        value={value || ''}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
    )}
  </div>
);

const ToggleField = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-3 rounded-xl border border-surface-200 bg-surface-50 px-4 py-3">
    <input
      type="checkbox"
      checked={Boolean(checked)}
      onChange={(event) => onChange(event.target.checked)}
      className="w-4 h-4 accent-primary-600"
    />
    <span className="text-sm font-semibold text-surface-700">{label}</span>
  </label>
);

const Section = ({ title, subtitle, children }) => (
  <div className="bg-white rounded-xl border border-surface-200 shadow-sm p-5 space-y-4">
    <div>
      <h2 className="text-base font-bold text-surface-800">{title}</h2>
      {subtitle && <p className="text-xs text-surface-500 mt-1">{subtitle}</p>}
    </div>
    {children}
  </div>
);

const ArrayCard = ({ title, children }) => (
  <div className="rounded-xl border border-surface-200 bg-surface-50/70 p-4 space-y-3">
    <p className="text-xs font-bold text-surface-600 uppercase tracking-wider">{title}</p>
    {children}
  </div>
);

const WebsiteContent = () => {
  const [activePage, setActivePage] = useState('home');
  const [pageData, setPageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [contentAction, setContentAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const activePageMeta = useMemo(
    () => pages.find((page) => page.id === activePage) || pages[0],
    [activePage]
  );

  useEffect(() => {
    const fetchPage = async () => {
      setLoading(true);
      try {
        const data = await websiteContentService.getAdminPage(activePage);
        setPageData(data);
      } catch (error) {
        toast.error(error?.response?.data?.message || 'Failed to load website content');
      } finally {
        setLoading(false);
      }
    };
    fetchPage();
  }, [activePage]);

  const updateContent = (path, value) => {
    setPageData((prev) => ({
      ...prev,
      content: setPathValue(prev?.content || {}, path, value),
    }));
  };

  const updateSeo = (key, value) => {
    setPageData((prev) => ({
      ...prev,
      seo: { ...(prev?.seo || {}), [key]: value },
    }));
  };

  const handleSave = async (publish = false) => {
    setSaving(true);
    try {
      const payload = { content: pageData.content, seo: pageData.seo };
      const updated = publish
        ? await websiteContentService.publish(activePage, payload)
        : await websiteContentService.saveDraft(activePage, payload);
      setPageData(updated);
      toast.success(publish ? 'Website content published' : 'Draft saved');
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Could not save website content');
    } finally {
      setSaving(false);
    }
  };

  const handleContentAction = async () => {
    if (!contentAction) return;
    setActionLoading(true);
    try {
      const updated = contentAction === 'discard'
        ? await websiteContentService.discardDraft(activePage)
        : await websiteContentService.resetDraft(activePage);
      setPageData(updated);
      toast.success(contentAction === 'discard' ? 'Draft discarded' : 'Draft reset to default');
      setContentAction(null);
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Could not update draft');
    } finally {
      setActionLoading(false);
    }
  };

  const getContentActionCopy = () => {
    if (contentAction === 'discard') {
      return {
        title: 'Discard draft changes?',
        message: pageData?.hasPublishedVersion
          ? 'The editor will return to the last published version. The live website will not change.'
          : 'The editor will return to the default content because this page has no published version yet.',
        confirmText: actionLoading ? 'Discarding...' : 'Discard Draft',
      };
    }

    return {
      title: 'Reset draft to default?',
      message: 'The editor will be replaced with the original default content. The live website will not change until you publish.',
      confirmText: actionLoading ? 'Resetting...' : 'Reset Draft',
    };
  };

  const renderField = (label, path, rows = 1, placeholder = '') => (
    <Field
      label={label}
      value={getPathValue(pageData?.content || {}, path)}
      onChange={(value) => updateContent(path, value)}
      rows={rows}
      placeholder={placeholder}
    />
  );

  const renderArrayField = (label, path, rows = 1) => (
    <Field
      label={label}
      value={getPathValue(pageData?.content || {}, path)}
      onChange={(value) => updateContent(path, value)}
      rows={rows}
    />
  );

  const renderHomeFields = () => {
    const heroSlides = pageData?.content?.heroSlides || [];
    const serviceCards = pageData?.content?.services?.cards || [];
    const featureCards = pageData?.content?.aboutSection?.features || [];

    return (
      <>
        <Section title="Home Hero">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {renderField('Primary Button Text', ['hero', 'primaryButtonText'])}
            {renderField('Secondary Button Text', ['hero', 'secondaryButtonText'])}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {heroSlides.map((slide, index) => (
              <ArrayCard key={index} title={`Slide ${index + 1}`}>
                {renderArrayField('Image Path', ['heroSlides', index, 'image'])}
                {renderArrayField('Subtitle', ['heroSlides', index, 'subtitle'])}
                {renderArrayField('Title', ['heroSlides', index, 'title'], 2)}
                {renderArrayField('Description', ['heroSlides', index, 'desc'], 3)}
              </ArrayCard>
            ))}
          </div>
        </Section>

        <Section title="Home About Section">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Eyebrow', ['aboutSection', 'eyebrow'])}
            {renderField('Title', ['aboutSection', 'title'])}
            {renderField('Highlighted Text', ['aboutSection', 'highlight'])}
          </div>
          {renderField('Description', ['aboutSection', 'description'], 4)}
          {renderField('Button Text', ['aboutSection', 'buttonText'])}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {featureCards.map((feature, index) => (
              <ArrayCard key={index} title={`Feature ${index + 1}`}>
                {renderArrayField('Title', ['aboutSection', 'features', index, 'title'])}
                {renderArrayField('Description', ['aboutSection', 'features', index, 'desc'], 3)}
              </ArrayCard>
            ))}
          </div>
        </Section>

        <Section title="Home Services">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Eyebrow', ['services', 'eyebrow'])}
            {renderField('Title', ['services', 'title'])}
            {renderField('Highlighted Text', ['services', 'highlight'])}
          </div>
          {renderField('Description', ['services', 'description'], 3)}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {serviceCards.map((card, index) => (
              <ArrayCard key={index} title={`Service ${index + 1}`}>
                {renderArrayField('Title', ['services', 'cards', index, 'title'])}
                {renderArrayField('Description', ['services', 'cards', index, 'desc'], 3)}
              </ArrayCard>
            ))}
          </div>
        </Section>

        <Section title="Home Call To Action">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Eyebrow', ['cta', 'eyebrow'])}
            {renderField('Title', ['cta', 'title'])}
            {renderField('Highlighted Text', ['cta', 'highlight'])}
          </div>
          {renderField('Description', ['cta', 'description'], 3)}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Button Text', ['cta', 'primaryButtonText'])}
            {renderField('Phone Display Text', ['cta', 'phoneText'])}
            {renderField('Phone Link', ['cta', 'phone'])}
          </div>
        </Section>
      </>
    );
  };

  const renderAboutFields = () => {
    const paragraphs = pageData?.content?.story?.paragraphs || [];
    const facts = pageData?.content?.story?.facts || [];
    const values = pageData?.content?.values?.cards || [];

    return (
      <>
        <Section title="About Hero">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {renderField('Eyebrow', ['hero', 'eyebrow'])}
            {renderField('Title', ['hero', 'title'])}
            {renderField('Highlighted Text', ['hero', 'highlight'])}
            {renderField('Subtitle', ['hero', 'subtitle'], 2)}
          </div>
        </Section>

        <Section title="About Story">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Eyebrow', ['story', 'eyebrow'])}
            {renderField('Title', ['story', 'title'])}
            {renderField('Highlighted Text', ['story', 'highlight'])}
          </div>
          {paragraphs.map((_, index) => (
            <Field
              key={index}
              label={`Story Paragraph ${index + 1}`}
              value={getPathValue(pageData?.content || {}, ['story', 'paragraphs', index])}
              onChange={(value) => updateContent(['story', 'paragraphs', index], value)}
              rows={3}
            />
          ))}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {facts.map((fact, index) => (
              <ArrayCard key={index} title={`Fact ${index + 1}`}>
                {renderArrayField('Label', ['story', 'facts', index, 'label'])}
                {renderArrayField('Value', ['story', 'facts', index, 'value'])}
              </ArrayCard>
            ))}
          </div>
        </Section>

        <Section title="About Values">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Eyebrow', ['values', 'eyebrow'])}
            {renderField('Title', ['values', 'title'])}
            {renderField('Highlighted Text', ['values', 'highlight'])}
          </div>
          {renderField('Description', ['values', 'description'], 3)}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {values.map((value, index) => (
              <ArrayCard key={index} title={`Value ${index + 1}`}>
                {renderArrayField('Title', ['values', 'cards', index, 'title'])}
                {renderArrayField('Description', ['values', 'cards', index, 'desc'], 3)}
              </ArrayCard>
            ))}
          </div>
        </Section>

        <Section title="About Call To Action">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Eyebrow', ['cta', 'eyebrow'])}
            {renderField('Title', ['cta', 'title'])}
            {renderField('Highlighted Text', ['cta', 'highlight'])}
          </div>
          {renderField('Description', ['cta', 'description'], 3)}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Button Text', ['cta', 'buttonText'])}
            {renderField('Phone Display Text', ['cta', 'phoneText'])}
            {renderField('Phone Link', ['cta', 'phone'])}
          </div>
        </Section>
      </>
    );
  };

  const renderContactFields = () => {
    const cards = pageData?.content?.contactCards || [];

    return (
      <>
        <Section title="Contact Hero">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {renderField('Eyebrow', ['hero', 'eyebrow'])}
            {renderField('Title', ['hero', 'title'])}
          </div>
        </Section>

        <Section title="Contact Cards">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {cards.map((card, index) => (
              <ArrayCard key={index} title={`Card ${index + 1}`}>
                {renderArrayField('Title', ['contactCards', index, 'title'])}
                {(card.details || []).map((_, detailIndex) => (
                  <Field
                    key={detailIndex}
                    label={`Detail ${detailIndex + 1}`}
                    value={getPathValue(pageData?.content || {}, ['contactCards', index, 'details', detailIndex])}
                    onChange={(value) => updateContent(['contactCards', index, 'details', detailIndex], value)}
                  />
                ))}
              </ArrayCard>
            ))}
          </div>
        </Section>

        <Section title="Contact Form Text">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Eyebrow', ['form', 'eyebrow'])}
            {renderField('Title', ['form', 'title'])}
            {renderField('Highlighted Text', ['form', 'highlight'])}
          </div>
          {renderField('Description', ['form', 'description'], 3)}
          {renderField('Map Embed URL', ['mapEmbedUrl'], 3)}
        </Section>

        <Section title="Contact Call To Action">
          {renderField('Title', ['cta', 'title'])}
          {renderField('Description', ['cta', 'description'], 3)}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {renderField('Phone Display Text', ['cta', 'phoneText'])}
            {renderField('Phone Link', ['cta', 'phone'])}
          </div>
        </Section>
      </>
    );
  };

  const renderSupportFields = () => {
    const faqs = pageData?.content?.faq?.items || [];
    const contactCards = pageData?.content?.contact?.cards || [];

    return (
      <>
        <Section title="Support Hero">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {renderField('Eyebrow', ['hero', 'eyebrow'])}
            {renderField('Title', ['hero', 'title'])}
            {renderField('Highlighted Text', ['hero', 'highlight'])}
            {renderField('Subtitle', ['hero', 'subtitle'], 2)}
          </div>
        </Section>

        <Section title="Support FAQs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Eyebrow', ['faq', 'eyebrow'])}
            {renderField('Title', ['faq', 'title'])}
            {renderField('Highlighted Text', ['faq', 'highlight'])}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {faqs.map((_, index) => (
              <ArrayCard key={index} title={`FAQ ${index + 1}`}>
                {renderArrayField('Question', ['faq', 'items', index, 'q'])}
                {renderArrayField('Answer', ['faq', 'items', index, 'a'], 4)}
              </ArrayCard>
            ))}
          </div>
        </Section>

        <Section title="Support Contact">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Eyebrow', ['contact', 'eyebrow'])}
            {renderField('Title', ['contact', 'title'])}
            {renderField('Highlighted Text', ['contact', 'highlight'])}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {contactCards.map((_, index) => (
              <ArrayCard key={index} title={`Contact Option ${index + 1}`}>
                {renderArrayField('Label', ['contact', 'cards', index, 'label'])}
                {renderArrayField('Value', ['contact', 'cards', index, 'value'])}
                {renderArrayField('Link', ['contact', 'cards', index, 'link'])}
              </ArrayCard>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('WhatsApp Button Title', ['contact', 'whatsapp', 'title'])}
            {renderField('WhatsApp Button Text', ['contact', 'whatsapp', 'description'])}
            {renderField('WhatsApp Link', ['contact', 'whatsapp', 'link'])}
          </div>
        </Section>

        <Section title="Delivery Information">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Eyebrow', ['delivery', 'eyebrow'])}
            {renderField('Title', ['delivery', 'title'])}
            {renderField('Highlighted Text', ['delivery', 'highlight'])}
          </div>
        </Section>

        <Section title="Payment Instructions">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Eyebrow', ['payment', 'eyebrow'])}
            {renderField('Title', ['payment', 'title'])}
            {renderField('Highlighted Text', ['payment', 'highlight'])}
          </div>
          <ToggleField
            label="Show manual bank transfer details"
            checked={getPathValue(pageData?.content || {}, ['payment', 'bankTransfer', 'enabled'])}
            onChange={(value) => updateContent(['payment', 'bankTransfer', 'enabled'], value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {renderField('Bank Name', ['payment', 'bankTransfer', 'bankName'])}
            {renderField('Account Title', ['payment', 'bankTransfer', 'accountTitle'])}
            {renderField('Account Number', ['payment', 'bankTransfer', 'accountNumber'])}
            {renderField('IBAN', ['payment', 'bankTransfer', 'iban'])}
          </div>
          {renderField('Customer Instructions', ['payment', 'bankTransfer', 'instructions'], 3)}
          {renderField('Safety Note', ['payment', 'bankTransfer', 'safetyNote'], 3)}
        </Section>

        <Section title="Support Policies">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderField('Eyebrow', ['policies', 'eyebrow'])}
            {renderField('Title', ['policies', 'title'])}
            {renderField('Highlighted Text', ['policies', 'highlight'])}
          </div>
          {renderField('Return Title', ['policies', 'returnTitle'])}
          {renderField('Return Description', ['policies', 'returnDescription'], 3)}
          {renderField('Quality Title', ['policies', 'qualityTitle'])}
          {renderField('Quality Description', ['policies', 'qualityDescription'], 3)}
          {renderField('Privacy Title', ['policies', 'privacyTitle'])}
          {renderField('Privacy Description', ['policies', 'privacyDescription'], 3)}
        </Section>
      </>
    );
  };

  const renderPageFields = () => {
    if (activePage === 'home') return renderHomeFields();
    if (activePage === 'about') return renderAboutFields();
    if (activePage === 'contact') return renderContactFields();
    return renderSupportFields();
  };

  if (loading) return <LoadingSpinner fullPage />;

  const actionCopy = getContentActionCopy();
  const liveStatusLabel = pageData?.hasPublishedVersion ? 'Live page published' : 'Not published yet';
  const draftStatusLabel = pageData?.hasDraftChanges ? 'Unpublished draft changes' : 'Draft matches live page';

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="rounded-2xl border border-surface-200 bg-white shadow-sm p-5">
        <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-5">
          <div>
            <h1 className="text-2xl font-bold text-surface-800">Website Content</h1>
            <p className="text-sm text-surface-500 mt-1">Manage public page text and publish approved changes.</p>
            <div className="mt-4">
              <p className="text-xs font-bold text-primary-700 uppercase tracking-wider">Editing {activePageMeta.label}</p>
              <p className="text-sm text-surface-700 mt-1">{activePageMeta.description}</p>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                  pageData?.hasPublishedVersion
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                    : 'bg-white text-surface-600 border-surface-200'
                }`}
                >
                  {liveStatusLabel}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                  pageData?.hasDraftChanges
                    ? 'bg-amber-50 text-amber-700 border-amber-100'
                    : 'bg-blue-50 text-blue-700 border-blue-100'
                }`}
                >
                  {draftStatusLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="w-full xl:max-w-md space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-b border-surface-100 pb-3">
              <div>
                <p className="font-bold text-surface-500 uppercase tracking-wider">Published</p>
                <p className="text-surface-700 mt-1">{pageData?.publishedAt ? new Date(pageData.publishedAt).toLocaleString() : 'Not published yet'}</p>
              </div>
              <div>
                <p className="font-bold text-surface-500 uppercase tracking-wider">Draft Saved</p>
                <p className="text-surface-700 mt-1">{pageData?.updatedAt ? new Date(pageData.updatedAt).toLocaleString() : 'No draft saved'}</p>
              </div>
            </div>
            <div className="flex flex-wrap xl:justify-end gap-3">
              <Link
                to={activePageMeta.previewPath}
                target="_blank"
                className="px-4 py-2 rounded-xl border border-surface-300 text-surface-600 text-sm font-semibold hover:bg-surface-50 transition-colors"
              >
                Preview Live
              </Link>
              <button
                type="button"
                onClick={() => handleSave(false)}
                disabled={saving || actionLoading}
                className="px-4 py-2 rounded-xl border border-surface-300 text-surface-600 text-sm font-semibold hover:bg-surface-50 disabled:opacity-60 transition-colors"
              >
                {saving ? 'Saving...' : 'Save Draft'}
              </button>
              <button
                type="button"
                onClick={() => handleSave(true)}
                disabled={saving || actionLoading}
                className="px-5 py-2 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60 transition-colors"
              >
                {saving ? 'Publishing...' : 'Publish'}
              </button>
            </div>
            <div className="flex flex-wrap xl:justify-end gap-3">
              <button
                type="button"
                onClick={() => setContentAction('discard')}
                disabled={saving || actionLoading || !pageData?.hasDraftChanges}
                className="px-4 py-2 rounded-xl border border-surface-300 text-surface-600 text-sm font-semibold hover:bg-surface-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Discard Draft
              </button>
              <button
                type="button"
                onClick={() => setContentAction('reset')}
                disabled={saving || actionLoading}
                className="px-4 py-2 rounded-xl border border-amber-200 text-amber-700 bg-amber-50 text-sm font-semibold hover:bg-amber-100 disabled:opacity-50 transition-colors"
              >
                Reset to Default
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 bg-surface-100 rounded-xl p-1 w-fit max-w-full">
        {pages.map((page) => (
          <button
            key={page.id}
            type="button"
            onClick={() => setActivePage(page.id)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${
              activePage === page.id
                ? 'bg-white text-surface-800 shadow-sm'
                : 'text-surface-500 hover:text-surface-700'
            }`}
          >
            {page.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-surface-200 bg-white p-4">
          <p className="text-xs font-bold text-surface-500 uppercase tracking-wider">Editor Draft</p>
          <p className="text-sm font-semibold text-surface-800 mt-1">
            {pageData?.hasDraftChanges ? 'Saved draft is different from live page' : 'Editor matches the live page'}
          </p>
        </div>
        <div className="rounded-xl border border-surface-200 bg-white p-4">
          <p className="text-xs font-bold text-surface-500 uppercase tracking-wider">Live Website</p>
          <p className="text-sm font-semibold text-surface-800 mt-1">
            {pageData?.hasPublishedVersion ? 'Visitors see the last published version' : 'Visitors see default fallback content'}
          </p>
        </div>
      </div>

      <Section title="SEO">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Field
            label="Page Title"
            value={pageData?.seo?.title}
            onChange={(value) => updateSeo('title', value)}
            placeholder="SEO page title"
          />
          <Field
            label="Meta Description"
            value={pageData?.seo?.description}
            onChange={(value) => updateSeo('description', value)}
            rows={2}
            placeholder="Short search description"
          />
        </div>
      </Section>

      {renderPageFields()}

      <ConfirmDialog
        isOpen={!!contentAction}
        onClose={() => (!actionLoading ? setContentAction(null) : null)}
        onConfirm={handleContentAction}
        title={actionCopy.title}
        message={actionCopy.message}
        confirmText={actionCopy.confirmText}
        cancelText="Keep Editing"
        variant="warning"
      />
    </div>
  );
};

export default WebsiteContent;
