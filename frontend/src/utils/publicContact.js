export const PUBLIC_WHATSAPP_DISPLAY = '03060762017';
export const PUBLIC_WHATSAPP_NUMBER = '923060762017';

const DEFAULT_WHATSAPP_MESSAGE = 'Hi! I need help.';

const extractWhatsAppMessage = (link, fallbackMessage) => {
  if (!link) return fallbackMessage;

  try {
    const url = new URL(link);
    return url.searchParams.get('text') || fallbackMessage;
  } catch {
    const match = String(link).match(/[?&]text=([^&]+)/);
    return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : fallbackMessage;
  }
};

export const getPublicWhatsAppLink = (link, fallbackMessage = DEFAULT_WHATSAPP_MESSAGE) => {
  const message = extractWhatsAppMessage(link, fallbackMessage);
  return `https://wa.me/${PUBLIC_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
};

export const normalizeWhatsAppContact = (info, fallbackMessage = DEFAULT_WHATSAPP_MESSAGE) => {
  const label = String(info?.label || '').toLowerCase();
  const link = String(info?.link || '').toLowerCase();
  const isWhatsApp = label.includes('whatsapp') || link.includes('wa.me') || link.includes('whatsapp');

  if (!isWhatsApp) return info;

  return {
    ...info,
    value: PUBLIC_WHATSAPP_DISPLAY,
    link: getPublicWhatsAppLink(info?.link, fallbackMessage),
  };
};
