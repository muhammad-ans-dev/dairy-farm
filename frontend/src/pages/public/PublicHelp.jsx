/**
 * PublicHelp — Public-facing Help & Support page under PublicLayout
 * Adapted from the existing HelpCenter with premium public styling
 */
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DELIVERY_POLICIES } from '../../utils/deliveryEstimates';
import { staggerContainer, staggerItem } from '../../motion/publicMotion';
import websiteContentService from '../../services/websiteContentService';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  getPublicWhatsAppLink,
  normalizeWhatsAppContact,
  PUBLIC_WHATSAPP_DISPLAY,
} from '../../utils/publicContact';

const FAQS = [
  { q: 'How do I place an order?', a: 'Browse our products on the home page, add items to your cart, and proceed to checkout. You\'ll be asked to login or create an account before finalizing your order.' },
  { q: 'What payment methods do you accept?', a: 'We accept Cash on Delivery (COD) and manual bank transfer. Bank transfer payments stay pending until admin verification.' },
  { q: 'How do I track my order?', a: 'After placing an order, you can track it from your account under "My Orders". Each order shows a visual timeline.' },
  { q: 'Can I cancel or modify my order?', a: 'You can request cancellation within 30 minutes by contacting support. Once confirmed or processing, cancellation isn\'t possible.' },
  { q: 'What if I receive a damaged product?', a: 'Contact us within 24 hours with photos. We\'ll arrange a free replacement or full refund.' },
  { q: 'Do you deliver to all areas?', a: 'We deliver across the city and nearby areas. Contact support to check availability for your location.' },
  { q: 'Is there a minimum order amount?', a: 'No minimum! However, orders above PKR 1,000 qualify for free delivery.' },
  { q: 'How fresh are your products?', a: 'All products are made fresh daily. Milk is delivered within 2 hours of milking. Every product is lab-tested.' },
];

const CONTACT_INFO = [
  { icon: '📞', label: 'Phone', value: '+92 3059555773', link: 'tel:+923059555773' },
  { icon: '💬', label: 'WhatsApp', value: PUBLIC_WHATSAPP_DISPLAY, link: getPublicWhatsAppLink(null, 'Hi! I need help.') },
  { icon: '📧', label: 'Email', value: 'aa.ach8800@gmail.com', link: 'mailto:aa.ach8800@gmail.com' },
  { icon: '📍', label: 'Farm Location', value: 'Chak Bedi, Pakpattan, Punjab', link: null },
  { icon: '🕐', label: 'Working Hours', value: 'Daily: 8 AM – 7:30 PM', link: null },
];

const FAQItem = ({ faq, isOpen, onToggle }) => (
  <div className="border border-surface-200 rounded-xl overflow-hidden transition-all hover:border-primary-200 bg-white">
    <button onClick={onToggle}
      className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-surface-50 transition-colors">
      <span className="text-sm font-semibold text-surface-800 pr-4">{faq.q}</span>
      <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }} className="text-surface-400 shrink-0">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </motion.span>
    </button>
    <AnimatePresence>
      {isOpen && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
          <p className="px-6 pb-4 text-sm text-surface-600 leading-relaxed border-t border-surface-100 pt-3">{faq.a}</p>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

const PublicHelp = () => {
  const { language } = useLanguage();
  const [openFaq, setOpenFaq] = useState(null);
  const [websiteContent, setWebsiteContent] = useState(null);

  useEffect(() => {
    websiteContentService.getPublicPage('support', language)
      .then(setWebsiteContent)
      .catch(() => {});
  }, [language]);

  const supportContent = websiteContent?.content || {};
  const hero = {
    eyebrow: 'Support Center',
    title: 'How Can We',
    highlight: 'Help You?',
    subtitle: 'Find answers, delivery info, and ways to reach our team.',
    ...(supportContent.hero || {}),
  };
  const faqSection = {
    eyebrow: 'FAQ',
    title: 'Frequently Asked',
    highlight: 'Questions',
    ...(supportContent.faq || {}),
  };
  const contactSection = {
    eyebrow: 'Contact',
    title: 'Get In',
    highlight: 'Touch',
    ...(supportContent.contact || {}),
  };
  const deliverySection = {
    eyebrow: 'Delivery',
    title: 'Delivery',
    highlight: 'Information',
    ...(supportContent.delivery || {}),
  };
  const whatsappContent = {
    title: 'Chat on WhatsApp',
    description: 'Get instant help from our support team',
    link: getPublicWhatsAppLink(null, 'Hi! I need help.'),
    ...(supportContent.contact?.whatsapp || {}),
  };
  const whatsapp = {
    ...whatsappContent,
    link: getPublicWhatsAppLink(whatsappContent.link, 'Hi! I need help.'),
  };
  const faqs = Array.isArray(supportContent.faq?.items) && supportContent.faq.items.length
    ? supportContent.faq.items
    : FAQS;
  const contactInfo = Array.isArray(supportContent.contact?.cards) && supportContent.contact.cards.length
    ? supportContent.contact.cards.map((info, index) => ({
      ...(CONTACT_INFO[index] || CONTACT_INFO[0]),
      ...info,
      icon: CONTACT_INFO[index]?.icon || CONTACT_INFO[0].icon,
    })).map((info) => normalizeWhatsAppContact(info, 'Hi! I need help.'))
    : CONTACT_INFO.map((info) => normalizeWhatsAppContact(info, 'Hi! I need help.'));

  return (
    <div>
      {/* Hero */}
      <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #064e3b 0%, #0f766e 40%, #0f172a 100%)' }}>
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-primary-500/8 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-emerald-600/10 rounded-full blur-[80px]" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="text-emerald-400 font-bold text-xs uppercase tracking-[0.3em] mb-3">{hero.eyebrow}</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }}
            className="text-3xl md:text-5xl font-extrabold text-white mb-4 leading-tight">
            {hero.title} <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-300">{hero.highlight}</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
            className="text-white/60 text-lg max-w-xl mx-auto">
            {hero.subtitle}
          </motion.p>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#f8fafb] to-transparent" />
      </section>

      {/* FAQs */}
      <section className="py-20 md:py-28">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer(0.08)}
            className="text-center mb-12">
            <motion.p variants={staggerItem}
              className="flex items-center justify-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3">
              <span className="w-8 h-px bg-primary-500" /> {faqSection.eyebrow} <span className="w-8 h-px bg-primary-500" />
            </motion.p>
            <motion.h2 variants={staggerItem} className="text-3xl md:text-4xl font-extrabold text-surface-900">
              {faqSection.title} <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600">{faqSection.highlight}</span>
            </motion.h2>
          </motion.div>
          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <FAQItem key={i} faq={faq} isOpen={openFaq === i} onToggle={() => setOpenFaq(openFaq === i ? null : i)} />
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-20 md:py-28 page-brand-bg">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer(0.08)}
            className="text-center mb-12">
            <motion.p variants={staggerItem}
              className="flex items-center justify-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3">
              <span className="w-8 h-px bg-primary-500" /> {contactSection.eyebrow} <span className="w-8 h-px bg-primary-500" />
            </motion.p>
            <motion.h2 variants={staggerItem} className="text-3xl md:text-4xl font-extrabold text-surface-900">
              {contactSection.title} <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600">{contactSection.highlight}</span>
            </motion.h2>
          </motion.div>

          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer(0.1, 0.1)}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
            {contactInfo.map((info, i) => (
              <motion.div key={i} variants={staggerItem}
                className="bg-white rounded-2xl border border-surface-200 p-5 hover:shadow-md hover:border-primary-200 transition-all">
                {info.link ? (
                  <a href={info.link} target="_blank" rel="noopener noreferrer" className="block group">
                    <span className="text-2xl block mb-2">{info.icon}</span>
                    <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider">{info.label}</p>
                    <p className="text-sm font-bold text-surface-800 mt-1 group-hover:text-primary-600 transition-colors">{info.value}</p>
                  </a>
                ) : (
                  <div>
                    <span className="text-2xl block mb-2">{info.icon}</span>
                    <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider">{info.label}</p>
                    <p className="text-sm font-bold text-surface-800 mt-1">{info.value}</p>
                  </div>
                )}
              </motion.div>
            ))}
          </motion.div>

          {/* WhatsApp CTA */}
          <a href={whatsapp.link} target="_blank" rel="noopener noreferrer" className="block">
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-6 text-white flex items-center justify-between hover:shadow-lg hover:shadow-green-500/20 transition-all">
              <div className="flex items-center gap-4">
                <span className="text-3xl">💬</span>
                <div>
                  <p className="font-bold text-lg">{whatsapp.title}</p>
                  <p className="text-white/70 text-sm">{whatsapp.description}</p>
                </div>
              </div>
              <svg className="w-6 h-6 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </a>
        </div>
      </section>

      {/* Delivery Info */}
      <section className="py-20 md:py-28">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer(0.08)}
            className="text-center mb-12">
            <motion.p variants={staggerItem}
              className="flex items-center justify-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3">
              <span className="w-8 h-px bg-primary-500" /> {deliverySection.eyebrow} <span className="w-8 h-px bg-primary-500" />
            </motion.p>
            <motion.h2 variants={staggerItem} className="text-3xl md:text-4xl font-extrabold text-surface-900">
              {deliverySection.title} <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600">{deliverySection.highlight}</span>
            </motion.h2>
          </motion.div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {DELIVERY_POLICIES.map((policy, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                className="bg-white rounded-2xl border border-surface-200 p-5 hover:shadow-md hover:border-primary-200 transition-all">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-50 to-emerald-50 flex items-center justify-center text-xl shrink-0">{policy.icon}</span>
                  <div>
                    <h3 className="text-sm font-bold text-surface-800">{policy.title}</h3>
                    <p className="text-[11px] text-primary-600 font-medium mt-0.5">{policy.products}</p>
                    <p className="text-xs text-surface-500 mt-2 leading-relaxed">{policy.details}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default PublicHelp;
