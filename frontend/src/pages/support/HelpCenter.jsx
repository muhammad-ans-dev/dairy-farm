/**
 * HelpCenter — Professional help & support page with FAQ, contact, delivery policies, and return info
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { DELIVERY_POLICIES } from '../../utils/deliveryEstimates';
import websiteContentService from '../../services/websiteContentService';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  getPublicWhatsAppLink,
  normalizeWhatsAppContact,
  PUBLIC_WHATSAPP_DISPLAY,
} from '../../utils/publicContact';

const FAQS = [
  {
    q: 'How do I place an order?',
    a: 'Browse the shop, add items to your cart, and proceed to checkout. You can choose Cash on Delivery or manual bank transfer and add your delivery address during checkout.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept Cash on Delivery (COD) and manual bank transfer. Bank transfer payments stay pending until admin verification.',
  },
  {
    q: 'How do I track my order?',
    a: 'Go to My Orders from your account menu. Each order shows order status, payment status, delivery status, rider details, and estimated delivery time.',
  },
  {
    q: 'Can I cancel or modify my order?',
    a: 'You can request cancellation within 30 minutes of placing your order by contacting our support team. Once the order is confirmed or in processing, cancellation is not possible.',
  },
  {
    q: 'What if I receive a damaged or incorrect product?',
    a: 'Please contact us within 24 hours of delivery with photos of the product. We will arrange a replacement or full refund at no extra cost.',
  },
  {
    q: 'Do you deliver to all areas?',
    a: 'Currently, we deliver across the city and nearby areas. For distant locations, delivery may take an additional 1-2 days. Contact support to check if we deliver to your area.',
  },
  {
    q: 'Is there a minimum order amount?',
    a: 'There is no minimum order requirement. However, orders above PKR 1,000 qualify for free delivery!',
  },
  {
    q: 'How fresh are your products?',
    a: 'All our dairy products are produced fresh daily from our own herd. Milk is delivered within 2 hours of milking. Every product undergoes lab testing before dispatch.',
  },
];

const CONTACT_INFO = [
  { icon: '📞', label: 'Phone', value: '+92 3059555773', link: 'tel:+923059555773' },
  { icon: '💬', label: 'WhatsApp', value: PUBLIC_WHATSAPP_DISPLAY, link: getPublicWhatsAppLink(null, 'Hi! I need help with my order.') },
  { icon: '📧', label: 'Email', value: 'raoabdullahdfreed@gmail.com', link: 'mailto:raoabdullahdfreed@gmail.com' },
  { icon: '📍', label: 'Farm Location', value: 'Chak Bedi dera farid-ullah,Pakpattan,Punjab,Pakistan', link: null },
  { icon: '🕐', label: 'Working Hours', value: 'Daily: 8 AM – 7:30 PM', link: null },
];

const FAQItem = ({ faq, isOpen, onToggle }) => (
  <div className="border border-surface-200 rounded-xl overflow-hidden transition-all hover:border-primary-200">
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between px-5 py-4 text-left bg-white hover:bg-surface-50 transition-colors"
    >
      <span className="text-sm font-semibold text-surface-800 pr-4">{faq.q}</span>
      <motion.span
        animate={{ rotate: isOpen ? 180 : 0 }}
        transition={{ duration: 0.2 }}
        className="text-surface-400 shrink-0"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </motion.span>
    </button>
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden"
        >
          <p className="px-5 pb-4 text-sm text-surface-600 leading-relaxed border-t border-surface-100 pt-3">
            {faq.a}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

const HelpCenter = () => {
  const { language, localizePath } = useLanguage();
  const [openFaq, setOpenFaq] = useState(null);
  const [activeTab, setActiveTab] = useState('faq');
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
    subtitle: 'Find answers to common questions, learn about our delivery process, or reach out to our support team.',
    ...(supportContent.hero || {}),
  };
  const faqSection = {
    title: 'Frequently Asked',
    highlight: 'Questions',
    ...(supportContent.faq || {}),
  };
  const deliverySection = {
    title: 'Delivery',
    highlight: 'Information',
    ...(supportContent.delivery || {}),
  };
  const contactSection = {
    title: 'Contact',
    highlight: 'Support',
    ...(supportContent.contact || {}),
  };
  const policies = {
    title: 'Our',
    highlight: 'Policies',
    returnTitle: 'Return & Refund Policy',
    returnDescription: 'We stand behind the quality of every product we deliver. Contact support within 24 hours if a product is damaged, incorrect, or does not meet freshness standards.',
    qualityTitle: 'Quality Assurance',
    qualityDescription: 'Every product from Abdullah Dairy Farm undergoes strict quality checks before dispatch.',
    privacyTitle: 'Privacy & Data Security',
    privacyDescription: 'Your personal information, delivery address, and payment details are used only to process orders and improve your experience.',
    ...(supportContent.policies || {}),
  };
  const whatsappContent = {
    title: 'Chat on WhatsApp',
    description: 'Get instant help from our support team',
    link: getPublicWhatsAppLink(null, 'Hi! I need help with my order.'),
    ...(supportContent.contact?.whatsapp || {}),
  };
  const whatsapp = {
    ...whatsappContent,
    link: getPublicWhatsAppLink(whatsappContent.link, 'Hi! I need help with my order.'),
  };
  const faqs = Array.isArray(supportContent.faq?.items) && supportContent.faq.items.length
    ? supportContent.faq.items
    : FAQS;
  const contactInfo = Array.isArray(supportContent.contact?.cards) && supportContent.contact.cards.length
    ? supportContent.contact.cards.map((info, index) => ({
      ...(CONTACT_INFO[index] || CONTACT_INFO[0]),
      ...info,
      icon: CONTACT_INFO[index]?.icon || CONTACT_INFO[0].icon,
    })).map((info) => normalizeWhatsAppContact(info, 'Hi! I need help with my order.'))
    : CONTACT_INFO.map((info) => normalizeWhatsAppContact(info, 'Hi! I need help with my order.'));

  const tabs = [
    { key: 'faq', label: 'FAQs', icon: '❓' },
    { key: 'delivery', label: 'Delivery Info', icon: '🚚' },
    { key: 'contact', label: 'Contact Us', icon: '📞' },
    { key: 'policies', label: 'Policies', icon: '📜' },
  ];

  return (
    <div className="max-w-5xl mx-auto pt-28 pb-12 px-4 sm:px-6 lg:px-8 space-y-6 animate-fade-in-up">
      {/* Hero Header */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-primary-700 via-emerald-700 to-teal-800 p-8 text-white">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary-400/10 rounded-full blur-2xl" />
        <div className="relative z-10">
          <span className="text-emerald-200 text-xs font-semibold tracking-widest uppercase">{hero.eyebrow}</span>
          <h1 className="text-2xl md:text-3xl font-bold mt-2">
            {hero.title} {hero.highlight}
          </h1>
          <p className="text-white/70 text-sm mt-2 max-w-xl">
            {hero.subtitle}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${activeTab === tab.key
              ? 'bg-gradient-to-r from-primary-600 to-emerald-600 text-white shadow-md shadow-primary-500/20'
              : 'bg-white text-surface-600 border border-surface-200 hover:border-primary-300 hover:text-primary-700'
              }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* FAQ Section */}
      {activeTab === 'faq' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-emerald-600 flex items-center justify-center text-sm shadow-md">❓</span>
            <h2 className="text-lg font-bold text-surface-800">
              {faqSection.title} {faqSection.highlight}
            </h2>
          </div>
          {faqs.map((faq, i) => (
            <FAQItem
              key={i}
              faq={faq}
              isOpen={openFaq === i}
              onToggle={() => setOpenFaq(openFaq === i ? null : i)}
            />
          ))}
        </motion.div>
      )}

      {/* Delivery Info Section */}
      {activeTab === 'delivery' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-sm shadow-md">🚚</span>
            <h2 className="text-lg font-bold text-surface-800">
              {deliverySection.title} {deliverySection.highlight}
            </h2>
          </div>

          {/* Delivery Timeline Visual */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {DELIVERY_POLICIES.map((policy, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="bg-white rounded-2xl border border-surface-200 p-5 hover:shadow-md hover:border-primary-200 transition-all"
              >
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-50 to-emerald-50 flex items-center justify-center text-xl shrink-0">
                    {policy.icon}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-surface-800">{policy.title}</h3>
                    <p className="text-[11px] text-primary-600 font-medium mt-0.5">{policy.products}</p>
                    <p className="text-xs text-surface-500 mt-2 leading-relaxed">{policy.details}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Delivery Info Note */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
            <span className="text-amber-600 text-lg shrink-0">💡</span>
            <div>
              <p className="text-sm font-semibold text-amber-800">Delivery Tips</p>
              <ul className="text-xs text-amber-700 mt-1 space-y-1">
                <li>• Orders above <strong>PKR 1,000</strong> qualify for <strong>free delivery</strong></li>
                <li>• Order fresh milk before <strong>6 PM</strong> for same-evening delivery</li>
                <li>• Large orders (10+ items) may require <strong>2-3 business days</strong> for preparation</li>
                <li>• Delivery hours: <strong>6 AM – 10 PM</strong> daily</li>
              </ul>
            </div>
          </div>
        </motion.div>
      )}

      {/* Contact Section */}
      {activeTab === 'contact' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-sm shadow-md">📞</span>
            <h2 className="text-lg font-bold text-surface-800">
              {contactSection.title} {contactSection.highlight}
            </h2>
          </div>

          {/* Contact Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {contactInfo.map((info, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="bg-white rounded-2xl border border-surface-200 p-5 hover:shadow-md hover:border-primary-200 transition-all"
              >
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
          </div>

          {/* Quick WhatsApp CTA */}
          <a
            href={whatsapp.link}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-5 text-white flex items-center justify-between hover:shadow-lg hover:shadow-green-500/20 transition-all">
              <div className="flex items-center gap-4">
                <span className="text-3xl">💬</span>
                <div>
                  <p className="font-bold">{whatsapp.title}</p>
                  <p className="text-white/70 text-sm">{whatsapp.description}</p>
                </div>
              </div>
              <svg className="w-6 h-6 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </a>
        </motion.div>
      )}

      {/* Policies Section */}
      {activeTab === 'policies' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center text-sm shadow-md">📜</span>
            <h2 className="text-lg font-bold text-surface-800">
              {policies.title} {policies.highlight}
            </h2>
          </div>

          {/* Return Policy */}
          <div className="bg-white rounded-2xl border border-surface-200 p-6">
            <h3 className="text-base font-bold text-surface-800 flex items-center gap-2">
              <span className="text-lg">🔄</span> {policies.returnTitle}
            </h3>
            <div className="text-sm text-surface-600 mt-3 space-y-3 leading-relaxed">
              <p>{policies.returnDescription}</p>
              <ul className="space-y-2 ml-4">
                <li className="flex items-start gap-2">
                  <span className="text-primary-500 mt-0.5">✓</span>
                  <span><strong>24-Hour Freshness Guarantee:</strong> If any product doesn&apos;t meet freshness standards, we&apos;ll replace it free of charge.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary-500 mt-0.5">✓</span>
                  <span><strong>Damaged Products:</strong> Report within 24 hours with photos for a full refund or replacement.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary-500 mt-0.5">✓</span>
                  <span><strong>Wrong Order:</strong> If we deliver the wrong product, we&apos;ll send the correct one immediately at no extra cost.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary-500 mt-0.5">✓</span>
                  <span><strong>Refund Timeline:</strong> Approved refunds are processed within 3-5 business days to your original payment method.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Quality Assurance */}
          <div className="bg-white rounded-2xl border border-surface-200 p-6">
            <h3 className="text-base font-bold text-surface-800 flex items-center gap-2">
              <span className="text-lg">🧪</span> {policies.qualityTitle}
            </h3>
            <div className="text-sm text-surface-600 mt-3 space-y-2 leading-relaxed">
              <p>{policies.qualityDescription}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                {[
                  { icon: '🐄', text: 'Ethically raised, well-fed herd' },
                  { icon: '🧪', text: 'Daily lab testing for purity' },
                  { icon: '❄️', text: 'Cold chain maintained throughout' },
                  { icon: '📋', text: 'Quality certificates available on request' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2 bg-surface-50 rounded-lg px-3 py-2">
                    <span>{item.icon}</span>
                    <span className="text-xs">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Privacy */}
          <div className="bg-white rounded-2xl border border-surface-200 p-6">
            <h3 className="text-base font-bold text-surface-800 flex items-center gap-2">
              <span className="text-lg">🔒</span> {policies.privacyTitle}
            </h3>
            <p className="text-sm text-surface-600 mt-3 leading-relaxed">
              {policies.privacyDescription}
            </p>
          </div>
        </motion.div>
      )}

      {/* Bottom CTA */}
      <div className="bg-white rounded-2xl border border-surface-200 p-6 text-center">
        <p className="text-surface-500 text-sm mb-3">Can&apos;t find what you&apos;re looking for?</p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href={getPublicWhatsAppLink(null, 'Hi! I need help with my order.')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all"
          >
            💬 Chat with Us
          </a>
          <a
            href="tel:+923059555773"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-surface-700 border border-surface-200 rounded-xl text-sm font-semibold hover:border-primary-300 hover:text-primary-700 transition-all"
          >
            📞 Call Support
          </a>
          <Link
            to={localizePath('/shop')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all"
          >
            🛒 Browse Products
          </Link>
        </div>
      </div>
    </div>
  );
};

export default HelpCenter;
