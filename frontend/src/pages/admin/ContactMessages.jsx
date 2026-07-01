/**
 * ContactMessages - Admin inbox to view and reply to customer inquiries
 */
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import api from '../../services/api';

const getInitial = (name) => name?.charAt(0)?.toUpperCase() || '?';

const formatDate = (value) => (
  value
    ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '-'
);

const formatDateTime = (value) => (
  value
    ? new Date(value).toLocaleString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    : '-'
);

const ContactMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('all');
  const [deleteId, setDeleteId] = useState(null);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replySubject, setReplySubject] = useState('');
  const [replyText, setReplyText] = useState('');
  const [replySending, setReplySending] = useState(false);

  const selectedId = selected?._id;
  const selectedSubject = selected?.subject || '';
  const selectedSavedReplySubject = selected?.replySubject || '';

  useEffect(() => {
    fetchMessages();
  }, []);

  useEffect(() => {
    setReplyOpen(false);
    setReplySubject(selectedId ? selectedSavedReplySubject || `Re: ${selectedSubject}` : '');
    setReplyText('');
  }, [selectedId, selectedSavedReplySubject, selectedSubject]);

  const fetchMessages = async () => {
    try {
      const { data } = await api.get('/contact');
      setMessages(data);
      setSelected((prev) => {
        if (!prev) return prev;
        return data.find((message) => message._id === prev._id) || prev;
      });
      return data;
    } catch {
      toast.error('Failed to load inquiries');
      return [];
    } finally {
      setLoading(false);
    }
  };

  const syncMessage = (updated) => {
    setMessages((prev) => prev.map((message) => (
      message._id === updated._id ? updated : message
    )));
    setSelected((prev) => (prev?._id === updated._id ? updated : prev));
  };

  const handleMarkRead = async (id) => {
    try {
      const { data } = await api.put(`/contact/${id}/read`, null, { skipErrorToast: true });
      syncMessage(data);
      return data;
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Could not update read status');
      return null;
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/contact/${deleteId}`);
      setMessages((prev) => prev.filter((message) => message._id !== deleteId));
      if (selected?._id === deleteId) setSelected(null);
      toast.success('Message deleted');
    } catch {
      toast.error('Failed to delete');
    } finally {
      setDeleteId(null);
    }
  };

  const handleSelect = async (msg) => {
    setSelected(msg);
    if (!msg.isRead) {
      const updated = await handleMarkRead(msg._id);
      if (updated) setSelected(updated);
    }
  };

  const handleReply = async () => {
    if (!selected) return;
    const trimmedReply = replyText.trim();
    const trimmedSubject = replySubject.trim();
    if (!trimmedSubject) {
      toast.error('Please enter a reply subject');
      return;
    }
    if (!trimmedReply) {
      toast.error('Please write a reply before sending');
      return;
    }

    setReplySending(true);
    try {
      const { data } = await api.post(
        `/contact/${selected._id}/reply`,
        { replySubject: trimmedSubject, replyMessage: trimmedReply },
        { skipErrorToast: true }
      );
      syncMessage(data);
      setReplyOpen(false);
      setReplyText('');
      toast.success('Reply sent and saved');
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to send reply');
      await fetchMessages();
    } finally {
      setReplySending(false);
    }
  };

  const openReplyComposer = () => {
    if (!selected) return;
    setReplySubject(selected.replySubject || `Re: ${selected.subject}`);
    setReplyText(selected.replyMessage || '');
    setReplyOpen(true);
  };

  const toggleReplyComposer = () => {
    if (replyOpen) {
      setReplyOpen(false);
      return;
    }
    openReplyComposer();
  };

  const filtered = useMemo(() => messages.filter((message) => {
    if (filter === 'unread') return !message.isRead;
    if (filter === 'read') return message.isRead;
    if (filter === 'replied') return message.status === 'replied' || message.replyEmailSent;
    return true;
  }), [messages, filter]);

  const unreadCount = messages.filter((message) => !message.isRead).length;

  if (loading) return <LoadingSpinner fullPage />;

  return (
    <>
      <div className="space-y-5 animate-fade-in-up">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-surface-800 flex items-center gap-2">
              Customer Inquiries
              {unreadCount > 0 && (
                <span className="text-sm px-2.5 py-0.5 bg-red-50 text-red-600 rounded-full font-semibold border border-red-200">
                  {unreadCount} new
                </span>
              )}
            </h1>
            <p className="text-sm text-surface-500 mt-1">Messages from the public contact form</p>
          </div>
          <div className="flex items-center gap-1 bg-surface-100 rounded-xl p-1">
            {[
              { id: 'all', label: 'All' },
              { id: 'unread', label: 'Unread' },
              { id: 'read', label: 'Read' },
              { id: 'replied', label: 'Replied' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setFilter(item.id)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filter === item.id
                    ? 'bg-white text-surface-800 shadow-sm'
                    : 'text-surface-500 hover:text-surface-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 min-h-[60vh]">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-surface-200 shadow-sm overflow-hidden flex flex-col">
            <div className="p-3 border-b border-surface-100 text-xs text-surface-400 font-medium">
              {filtered.length} message{filtered.length !== 1 ? 's' : ''}
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-surface-100">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <p className="text-surface-500 text-sm">No messages found</p>
                </div>
              ) : (
                filtered.map((msg, idx) => {
                  const isReplied = msg.status === 'replied' || msg.replyEmailSent;
                  return (
                    <motion.button
                      key={msg._id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      onClick={() => handleSelect(msg)}
                      className={`w-full text-left p-4 transition-all hover:bg-surface-50 ${
                        selected?._id === msg._id ? 'bg-primary-50/50 border-l-2 border-primary-500' : ''
                      } ${!msg.isRead ? 'bg-blue-50/30' : ''}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                          msg.isRead
                            ? 'bg-surface-100 text-surface-500'
                            : 'bg-gradient-to-br from-primary-500 to-emerald-500 text-white'
                        }`}
                        >
                          {getInitial(msg.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className={`text-sm truncate ${!msg.isRead ? 'font-bold text-surface-800' : 'font-medium text-surface-600'}`}>
                              {msg.name}
                            </p>
                            <span className="text-[10px] text-surface-400 shrink-0">
                              {formatDate(msg.createdAt)}
                            </span>
                          </div>
                          <p className={`text-xs truncate mt-0.5 ${!msg.isRead ? 'font-semibold text-surface-700' : 'text-surface-500'}`}>
                            {msg.subject}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            {isReplied && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-semibold">
                                Replied
                              </span>
                            )}
                            {!msg.isRead && (
                              <span className="px-2 py-0.5 rounded-full bg-primary-50 text-primary-700 border border-primary-100 text-[10px] font-semibold">
                                New
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-surface-400 truncate mt-1">{msg.message}</p>
                        </div>
                      </div>
                    </motion.button>
                  );
                })
              )}
            </div>
          </div>

          <div className="lg:col-span-3 bg-white rounded-2xl border border-surface-200 shadow-sm overflow-hidden flex flex-col">
            <AnimatePresence mode="wait">
              {selected ? (
                <motion.div
                  key={selected._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 flex flex-col"
                >
                  <div className="p-5 border-b border-surface-100">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-bold text-surface-800">{selected.subject}</h3>
                        <div className="flex items-center gap-3 mt-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-emerald-500 text-white flex items-center justify-center text-xs font-bold">
                            {getInitial(selected.name)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-surface-700">{selected.name}</p>
                            <a href={`mailto:${selected.email}`} className="text-xs text-primary-600 hover:text-primary-700">
                              {selected.email}
                            </a>
                          </div>
                        </div>
                      </div>
                      <span className="text-xs text-surface-400 text-right">
                        {formatDateTime(selected.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 p-5 space-y-5 overflow-y-auto">
                    <p className="text-sm text-surface-700 leading-relaxed whitespace-pre-wrap">
                      {selected.message}
                    </p>

                    {selected.replyMessage && (
                      <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                        <div className="flex items-center justify-between gap-3 mb-2">
                          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Reply Sent</p>
                          <p className="text-[11px] text-emerald-700">
                            {formatDateTime(selected.repliedAt)}
                          </p>
                        </div>
                        {selected.replySubject && (
                          <p className="text-xs font-semibold text-surface-600 mb-2">
                            Subject: {selected.replySubject}
                          </p>
                        )}
                        <p className="text-sm text-surface-700 leading-relaxed whitespace-pre-wrap">{selected.replyMessage}</p>
                        {selected.repliedBy?.name && (
                          <p className="text-[11px] text-surface-500 mt-3">By {selected.repliedBy.name}</p>
                        )}
                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                          {selected.replyEmailAccepted?.length > 0 && (
                            <p className="text-emerald-700 bg-white/70 rounded-lg px-3 py-2 border border-emerald-100">
                              Email accepted for delivery
                            </p>
                          )}
                          {selected.replyLastAttemptAt && (
                            <p className="text-surface-500 bg-white/70 rounded-lg px-3 py-2 border border-emerald-100">
                              Last checked {formatDateTime(selected.replyLastAttemptAt)}
                            </p>
                          )}
                        </div>
                        {(selected.replyEmailMessageId || selected.replyEmailResponse) && (
                          <details className="mt-3 text-[11px] text-surface-500">
                            <summary className="cursor-pointer font-semibold text-surface-500 hover:text-surface-700">
                              Technical delivery details
                            </summary>
                            <div className="mt-2 rounded-lg border border-emerald-100 bg-white/70 px-3 py-2 space-y-1">
                              {selected.replyEmailMessageId && (
                                <p className="break-all">Message ID: {selected.replyEmailMessageId}</p>
                              )}
                              {selected.replyEmailResponse && (
                                <p className="break-words">Mail response: {selected.replyEmailResponse}</p>
                              )}
                            </div>
                          </details>
                        )}
                      </div>
                    )}

                    {selected.replyDeliveryStatus === 'failed' || selected.replyDeliveryStatus === 'rejected' ? (
                      <div className="rounded-xl border border-red-100 bg-red-50 p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-red-700 mb-2">Reply Not Sent</p>
                        <p className="text-sm text-red-700">
                          {selected.replyFailureReason || 'The reply could not be delivered to this customer address.'}
                        </p>
                      </div>
                    ) : null}

                    {replyOpen && (
                      <div className="rounded-xl border border-primary-100 bg-gradient-to-b from-primary-50/70 to-white p-4 shadow-sm">
                        <div className="flex items-center justify-between gap-3 mb-4">
                          <div>
                            <p className="text-sm font-bold text-surface-800">Email Reply</p>
                            <p className="text-xs text-surface-500 mt-0.5">To: {selected.email}</p>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-white text-[11px] font-semibold text-primary-700 border border-primary-100">
                            Ready
                          </span>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <label className="block text-xs font-semibold text-surface-600 mb-1.5" htmlFor="inquiry-reply-subject">
                              Subject
                            </label>
                            <input
                              id="inquiry-reply-subject"
                              value={replySubject}
                              onChange={(event) => setReplySubject(event.target.value)}
                              className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 placeholder-surface-400 transition-all outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                              placeholder="Reply subject"
                            />
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="block text-xs font-semibold text-surface-600" htmlFor="inquiry-reply">
                                Message
                              </label>
                              <span className={`text-[11px] ${replyText.length > 3800 ? 'text-red-600' : 'text-surface-400'}`}>
                                {replyText.length}/4000
                              </span>
                            </div>
                            <textarea
                              id="inquiry-reply"
                              rows={8}
                              maxLength={4000}
                              value={replyText}
                              onChange={(event) => setReplyText(event.target.value)}
                              className="w-full px-4 py-3 rounded-xl border border-surface-300 bg-white text-surface-800 placeholder-surface-400 transition-all outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 resize-y min-h-44"
                              placeholder="Write your response..."
                            />
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
                          <p className="text-[11px] text-surface-500">
                            The reply is saved after the customer email is accepted for delivery.
                          </p>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={handleReply}
                              disabled={replySending || !replySubject.trim() || !replyText.trim()}
                              className="px-5 py-2 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60 transition-colors"
                            >
                              {replySending ? 'Sending...' : 'Send Email'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReplyOpen(false);
                                setReplySubject(selected.replySubject || `Re: ${selected.subject}`);
                                setReplyText(selected.replyMessage || '');
                              }}
                              className="px-4 py-2 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-white transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-4 border-t border-surface-100 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={toggleReplyComposer}
                      className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all"
                    >
                      {replyOpen ? 'Close Reply' : 'Compose Reply'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(selected._id)}
                      className="flex items-center gap-1.5 px-4 py-2 text-red-600 bg-red-50 rounded-xl text-sm font-medium hover:bg-red-100 transition-all border border-red-200"
                    >
                      Delete
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-center p-8">
                  <p className="text-surface-500 text-sm">Select a message to view</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Message?"
        message="This message will be permanently removed."
      />
    </>
  );
};

export default ContactMessages;
