/**
 * Notification Service — API calls for notifications
 */
import api from './api';

const notificationService = {
  getMyNotifications: async () => {
    const { data } = await api.get('/notifications/my');
    return data;
  },
  getUnreadCount: async () => {
    const { data } = await api.get('/notifications/unread-count', { skipErrorToast: true });
    return data.count;
  },
  markAsRead: async (id) => {
    const { data } = await api.put(`/notifications/${id}`, { isRead: true });
    return data;
  },
  markAllRead: async () => {
    const { data } = await api.put('/notifications/mark-all-read');
    return data;
  },
  getAll: async () => {
    const { data } = await api.get('/notifications');
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/notifications/${id}`);
    return data;
  },
};

export default notificationService;
