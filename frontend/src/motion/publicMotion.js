/**
 * publicMotion.js — Premium animation presets for public pages
 * Includes parallax, reveal, counter-up, stagger, and micro-interaction variants
 */

/* ── Page Transitions ── */
export const pageTransition = {
  initial: { opacity: 0, y: 32, filter: 'blur(14px)', scale: 0.98 },
  animate: {
    opacity: 1, y: 0, filter: 'blur(0px)', scale: 1,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0, y: -24, filter: 'blur(12px)', scale: 0.985,
    transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
  },
};

/* ── Stagger Container ── */
export const staggerContainer = (stagger = 0.08, delay = 0.06) => ({
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: stagger, delayChildren: delay },
  },
});

/* ── Stagger Item ── */
export const staggerItem = {
  hidden: { opacity: 0, y: 28, filter: 'blur(8px)' },
  visible: {
    opacity: 1, y: 0, filter: 'blur(0px)',
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

/* ── Fade Up (custom delay) ── */
export const fadeUpSoft = {
  hidden: { opacity: 0, y: 32 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.65, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] },
  }),
};

/* ── Slide In from Left ── */
export const slideInLeft = {
  hidden: { opacity: 0, x: -60, filter: 'blur(6px)' },
  visible: {
    opacity: 1, x: 0, filter: 'blur(0px)',
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
};

/* ── Slide In from Right ── */
export const slideInRight = {
  hidden: { opacity: 0, x: 60, filter: 'blur(6px)' },
  visible: {
    opacity: 1, x: 0, filter: 'blur(0px)',
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
};

/* ── Scale Reveal (for images) ── */
export const scaleReveal = {
  hidden: { opacity: 0, scale: 0.85, filter: 'blur(12px)' },
  visible: {
    opacity: 1, scale: 1, filter: 'blur(0px)',
    transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
  },
};

/* ── Image clip reveal (wipe from left) ── */
export const clipReveal = {
  hidden: { clipPath: 'inset(0 100% 0 0)', opacity: 0 },
  visible: {
    clipPath: 'inset(0 0% 0 0)', opacity: 1,
    transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
  },
};

/* ── Card Hover ── */
export const cardHover = {
  rest: { scale: 1, y: 0 },
  hover: {
    scale: 1.03, y: -8,
    transition: { type: 'spring', stiffness: 400, damping: 25 },
  },
  tap: { scale: 0.98 },
};

/* ── Hero Float ── */
export const heroFloat = {
  animate: {
    y: [0, -10, 0],
    transition: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
  },
};

/* ── Rotate In ── */
export const rotateIn = {
  hidden: { opacity: 0, rotate: -8, scale: 0.9 },
  visible: {
    opacity: 1, rotate: 0, scale: 1,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
};

/* ── Counter animation variant ── */
export const counterReveal = {
  hidden: { opacity: 0, scale: 0.5, y: 20 },
  visible: {
    opacity: 1, scale: 1, y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1], type: 'spring', stiffness: 200, damping: 20 },
  },
};

/* ── Marquee / infinite scroll ── */
export const marquee = (duration = 20) => ({
  animate: {
    x: [0, -1920],
    transition: { x: { repeat: Infinity, repeatType: 'loop', duration, ease: 'linear' } },
  },
});
