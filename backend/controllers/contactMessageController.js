const ContactMessage = require('../models/ContactMessage');
const { sendEmail } = require('../utils/emailService');

const createError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

const escapeHtml = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

const populateMessage = (query) => query.populate('repliedBy', 'name email role');

const normalizeEmail = (email = '') => String(email).trim().toLowerCase();

const getEmailDelivery = (info, recipientEmail) => {
  const accepted = (info?.accepted || []).map(normalizeEmail);
  const rejected = (info?.rejected || []).map(normalizeEmail);
  const recipient = normalizeEmail(recipientEmail);

  return {
    isAccepted: accepted.includes(recipient),
    accepted,
    rejected,
    messageId: info?.messageId || '',
    response: info?.response || '',
  };
};

const buildAdminNotificationHtml = ({ name, email, subject, message }) => {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message);

  return `
    <div style="font-family:'Inter',Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;border-radius:16px;overflow:hidden">
      <div style="background:linear-gradient(135deg,#059669,#047857);padding:32px 24px;text-align:center">
        <h1 style="color:#fff;margin:0;font-size:22px">New Customer Inquiry</h1>
        <p style="color:#d1fae5;margin:8px 0 0;font-size:13px">Abdullah Dairy Farm - Contact Form</p>
      </div>
      <div style="padding:24px">
        <div style="background:#fff;border-radius:12px;border:1px solid #e2e8f0;padding:20px;margin-bottom:16px">
          <table style="width:100%;font-size:14px;color:#334155">
            <tr>
              <td style="padding:8px 0;font-weight:600;width:100px;vertical-align:top;color:#64748b">Name</td>
              <td style="padding:8px 0">${safeName}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-weight:600;vertical-align:top;color:#64748b">Email</td>
              <td style="padding:8px 0"><a href="mailto:${safeEmail}" style="color:#059669">${safeEmail}</a></td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-weight:600;vertical-align:top;color:#64748b">Subject</td>
              <td style="padding:8px 0">${safeSubject}</td>
            </tr>
          </table>
        </div>
        <div style="background:#fff;border-radius:12px;border:1px solid #e2e8f0;padding:20px">
          <p style="font-size:12px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:1px;margin:0 0 10px">Message</p>
          <p style="font-size:14px;color:#1e293b;line-height:1.7;margin:0;white-space:pre-wrap">${safeMessage}</p>
        </div>
      </div>
      <div style="background:#1e293b;padding:16px 24px;text-align:center">
        <p style="color:#94a3b8;font-size:11px;margin:0">&copy; ${new Date().getFullYear()} Abdullah Dairy Farm - Management System</p>
      </div>
    </div>
  `;
};

const buildReplyHtml = ({ customerName, originalSubject, originalMessage, replyMessage, adminName }) => `
  <div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#1f2937;max-width:640px;margin:0 auto;padding:16px">
    <p style="margin:0 0 14px">Dear <strong>${escapeHtml(customerName)}</strong>,</p>
    <div style="white-space:pre-wrap;margin:0 0 18px">${escapeHtml(replyMessage)}</div>
    <p style="margin:0 0 18px">
      Regards,<br />
      <strong>${escapeHtml(adminName || 'Abdullah Dairy Farm Team')}</strong><br />
      Abdullah Dairy Farm
    </p>
    <div style="border-top:1px solid #e5e7eb;padding-top:12px;color:#6b7280;font-size:12px">
      <p style="margin:0 0 6px"><strong>Original inquiry:</strong> ${escapeHtml(originalSubject)}</p>
      <p style="white-space:pre-wrap;margin:0">${escapeHtml(originalMessage)}</p>
    </div>
  </div>
`;

/**
 * @desc    Create a new contact message (public)
 * @route   POST /api/contact
 * @access  Public
 */
const createMessage = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    await ContactMessage.create({ name, email, subject, message });

    const adminEmail = process.env.SMTP_USER || 'abdullahfareed535@gmail.com';
    sendEmail({
      to: adminEmail,
      subject: `New Inquiry: ${subject} - from ${name}`,
      html: buildAdminNotificationHtml({ name, email, subject, message }),
    }).catch((err) => console.error('Admin notification email failed:', err));

    res.status(201).json({ message: 'Your message has been sent successfully! We will get back to you soon.' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all contact messages
 * @route   GET /api/contact
 * @access  Owner / Manager
 */
const getMessages = async (req, res, next) => {
  try {
    const messages = await populateMessage(ContactMessage.find().sort({ createdAt: -1 }));
    res.json(messages);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark message as read
 * @route   PUT /api/contact/:id/read
 * @access  Owner / Manager
 */
const markAsRead = async (req, res, next) => {
  try {
    const msg = await ContactMessage.findById(req.params.id).select('status');
    if (!msg) return res.status(404).json({ message: 'Message not found' });

    const update = { isRead: true };
    if (!msg.status || msg.status === 'new') update.status = 'read';

    const populated = await populateMessage(ContactMessage.findByIdAndUpdate(
      msg._id,
      { $set: update },
      { new: true, runValidators: false }
    ));
    res.json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reply to a contact message
 * @route   POST /api/contact/:id/reply
 * @access  Owner / Manager
 */
const replyToMessage = async (req, res, next) => {
  try {
    const replyMessage = String(req.body.replyMessage || '').trim();
    if (!replyMessage) throw createError('Please write a reply before sending.');
    if (replyMessage.length > 4000) throw createError('Reply cannot exceed 4000 characters.');

    const msg = await ContactMessage.findById(req.params.id);
    if (!msg) return res.status(404).json({ message: 'Message not found' });

    const replySubject = String(req.body.replySubject || `Re: ${msg.subject}`).trim();
    if (!replySubject) throw createError('Reply subject is required.');
    if (replySubject.length > 250) throw createError('Reply subject cannot exceed 250 characters.');

    const emailInfo = await sendEmail({
      to: msg.email,
      subject: replySubject,
      replyTo: process.env.SMTP_USER,
      html: buildReplyHtml({
        customerName: msg.name,
        originalSubject: msg.subject,
        originalMessage: msg.message,
        replyMessage,
        adminName: req.user?.name,
      }),
      text: `Dear ${msg.name},\n\n${replyMessage}\n\nRegards,\n${req.user?.name || 'Abdullah Dairy Farm Team'}`,
    });

    if (!emailInfo) {
      await ContactMessage.findByIdAndUpdate(msg._id, {
        $set: {
          isRead: true,
          status: msg.status === 'replied' ? 'replied' : 'read',
          replySubject,
          replyLastAttemptAt: new Date(),
          replyDeliveryStatus: 'failed',
          replyEmailSent: false,
          replyFailureReason: 'SMTP is not configured or the mail server rejected the connection.',
        },
      }, { runValidators: false });
      throw createError('Reply email could not be sent. Please check SMTP settings.', 503);
    }

    const delivery = getEmailDelivery(emailInfo, msg.email);
    if (!delivery.isAccepted) {
      await ContactMessage.findByIdAndUpdate(msg._id, {
        $set: {
          isRead: true,
          status: msg.status === 'replied' ? 'replied' : 'read',
          replySubject,
          replyLastAttemptAt: new Date(),
          replyDeliveryStatus: 'rejected',
          replyEmailSent: false,
          replyEmailAccepted: delivery.accepted,
          replyEmailRejected: delivery.rejected,
          replyEmailMessageId: delivery.messageId,
          replyEmailResponse: delivery.response,
          replyFailureReason: delivery.rejected.length
            ? `SMTP rejected: ${delivery.rejected.join(', ')}`
            : 'SMTP did not accept the customer email address.',
        },
      }, { runValidators: false });
      throw createError('Reply was not accepted by the email server for this customer address.', 502);
    }

    await ContactMessage.findByIdAndUpdate(msg._id, {
      $set: {
        isRead: true,
        status: 'replied',
        replyMessage,
        replySubject,
        repliedAt: new Date(),
        replyLastAttemptAt: new Date(),
        repliedBy: req.user?._id,
        replyEmailSent: true,
        replyDeliveryStatus: 'accepted',
        replyEmailAccepted: delivery.accepted,
        replyEmailRejected: delivery.rejected,
        replyEmailMessageId: delivery.messageId,
        replyEmailResponse: delivery.response,
        replyFailureReason: '',
      },
    }, { runValidators: true });

    const populated = await populateMessage(ContactMessage.findById(msg._id));
    res.json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a contact message
 * @route   DELETE /api/contact/:id
 * @access  Owner / Manager
 */
const deleteMessage = async (req, res, next) => {
  try {
    const msg = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!msg) return res.status(404).json({ message: 'Message not found' });
    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createMessage, getMessages, markAsRead, replyToMessage, deleteMessage };
