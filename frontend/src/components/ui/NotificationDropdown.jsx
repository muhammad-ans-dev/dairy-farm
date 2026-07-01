/**
 * NotificationDropdown — Animated dropdown with real notifications, unread badge, relative timestamps
 */
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import notificationService from '../../services/notificationService';
import { useAuth } from '../../hooks/useAuth';

// Keywords in notifications that customers should NOT see (farm operations)
const INTERNAL_KEYWORDS = ['low stock', 'low feed', 'stock alert', 'feed alert', 'inventory low', 'reorder', 'minimum stock'];

const typeIcons = {
  order: '🛒',
  success: '✅',
  warning: '⚠️',
  alert: '🚨',
  info: 'ℹ️',
  new_order: '📦',
  delivery: '🚚',
  stock: '📊',
};

const typeColors = {
  order: 'bg-blue-50 border-blue-200',
  success: 'bg-green-50 border-green-200',
  warning: 'bg-amber-50 border-amber-200',
  alert: 'bg-red-50 border-red-200',
  info: 'bg-surface-50 border-surface-200',
  new_order: 'bg-indigo-50 border-indigo-200',
  delivery: 'bg-teal-50 border-teal-200',
  stock: 'bg-orange-50 border-orange-200',
};

const relativeTime = (dateStr) => {
  const now = new Date();
  const date = new Date(dateStr);
  const diff = Math.floor((now - date) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const isInternalNotification = (notif) => {
  const text = `${notif.title || ''} ${notif.message || ''}`.toLowerCase();
  return INTERNAL_KEYWORDS.some((kw) => text.includes(kw)) || notif.type === 'warning';
};

const NotificationDropdown = () => {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const isCustomer = user?.role === 'customer';

  // Fetch unread count periodically
  useEffect(() => {
    const fetchCount = async () => {
      try {
        const count = await notificationService.getUnreadCount();
        setUnreadCount(count);
      } catch { /* silent */ }
    };
    fetchCount();
    const interval = setInterval(fetchCount, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fetch notifications when opening
  const handleToggle = async () => {
    const newOpen = !open;
    setOpen(newOpen);
    if (newOpen) {
      setLoading(true);
      try {
        let data = await notificationService.getMyNotifications();
        // Filter out internal farm notifications for customers
        if (isCustomer) {
          data = data.filter((n) => !isInternalNotification(n));
        }
        setNotifications(data);
      } catch { /* silent */ }
      finally { setLoading(false); }
    }
  };

  // Close on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch { /* silent */ }
  };

  const handleClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await notificationService.markAsRead(notif._id);
        setNotifications((prev) => prev.map((n) => n._id === notif._id ? { ...n, isRead: true } : n));
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch { /* silent */ }
    }
    if (notif.link) {
      navigate(notif.link);
      setOpen(false);
    }
  };

  return (
    <div ref={dropdownRef} className="relative">
      {/* Bell Button */}
      <button
        onClick={handleToggle}
        className="relative w-9 h-9 rounded-xl flex items-center justify-center hover:bg-surface-100 text-surface-500 transition-colors"
        aria-label="Notifications"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Dropdown Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-surface-200 shadow-xl shadow-surface-900/10 z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-surface-100">
              <h3 className="text-sm font-bold text-surface-800">Notifications</h3>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[10px] text-primary-600 font-semibold hover:text-primary-700"
                >
                  Mark all read
                </button>
              )}
            </div>

            {/* List */}
            <div className="max-h-80 overflow-y-auto">
              {loading ? (
                <div className="py-8 text-center text-surface-400 text-sm">Loading...</div>
              ) : notifications.length === 0 ? (
                <div className="py-10 text-center">
                  <span className="text-4xl block mb-2">🔔</span>
                  <p className="text-sm font-medium text-surface-600">{isCustomer ? 'No notifications yet' : 'All caught up!'}</p>
                  <p className="text-xs text-surface-400 mt-1">{isCustomer ? 'Order updates will appear here' : 'New order & system alerts will appear here'}</p>
                </div>
              ) : (
                notifications.slice(0, 20).map((notif) => (
                  <button
                    key={notif._id}
                    onClick={() => handleClick(notif)}
                    className={`w-full text-left px-4 py-3 border-b border-surface-50 hover:bg-surface-50 transition-colors ${
                      !notif.isRead ? 'bg-primary-50/40' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className={`w-8 h-8 rounded-lg ${typeColors[notif.type] || typeColors.info} border flex items-center justify-center text-sm shrink-0`}>
                        {typeIcons[notif.type] || typeIcons.info}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className={`text-xs font-semibold truncate ${!notif.isRead ? 'text-surface-800' : 'text-surface-600'}`}>
                            {notif.title}
                          </p>
                          {!notif.isRead && <span className="w-2 h-2 bg-primary-500 rounded-full shrink-0" />}
                        </div>
                        <p className="text-[11px] text-surface-500 mt-0.5 line-clamp-2">{notif.message}</p>
                        <p className="text-[10px] text-surface-400 mt-1">{relativeTime(notif.createdAt)}</p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationDropdown;
