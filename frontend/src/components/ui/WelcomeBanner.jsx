/**
 * WelcomeBanner — Streamlined gradient banner with greeting, name & date
 * Reduced decorative elements for cleaner look
 */
import { motion } from 'framer-motion';

const WelcomeBanner = ({ userName, subtitle }) => {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-primary-700 via-emerald-700 to-teal-800 p-6 md:p-8 text-white"
    >
      {/* Subtle background accents — reduced from 4 to 2 */}
      <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full blur-3xl" />
      <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-primary-400/10 rounded-full blur-2xl" />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-emerald-200 text-xs font-medium tracking-wider uppercase mb-1">{greeting}</p>
          <h1 className="text-xl md:text-2xl font-bold">{userName || 'Customer'}</h1>
          <p className="text-white/70 text-sm mt-1">
            {subtitle || 'Fresh dairy products delivered straight to your doorstep'}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs text-white/60">{dateStr}</p>
          <p className="text-lg font-bold mt-1">
            {now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>
    </motion.div>
  );
};

export default WelcomeBanner;
