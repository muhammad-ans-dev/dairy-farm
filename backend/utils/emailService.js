const nodemailer = require('nodemailer');

/**
 * Email Utility
 * Sends transactional emails using Nodemailer with Gmail SMTP
 * Configure SMTP settings in .env
 *
 * Gmail App Password Setup:
 *   1. Enable 2-Step Verification on your Google account
 *   2. Go to https://myaccount.google.com/apppasswords
 *   3. Generate an App Password for "Mail"
 *   4. Use that 16-character password as SMTP_PASS in .env
 */

let transporter = null;
let transporterVerified = false;
let lastTransporterError = null;

const boolFromEnv = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  return ['1', 'true', 'yes'].includes(String(value).toLowerCase());
};

const maskEmail = (email = '') => {
  const [name, domain] = String(email).split('@');
  if (!name || !domain) return '';
  return `${name.slice(0, 2)}***@${domain}`;
};

const getSmtpConfig = () => {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number.parseInt(process.env.SMTP_PORT || '587', 10);
  const secure = boolFromEnv(process.env.SMTP_SECURE, port === 465);
  const useGmailService = !process.env.SMTP_HOST || host === 'smtp.gmail.com';

  return {
    host,
    port,
    secure,
    useGmailService,
    fromName: process.env.SMTP_FROM_NAME || 'Abdullah Dairy Farm',
    fromEmail: process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER,
  };
};

/**
 * Create and verify the SMTP transporter
 * Uses lazy initialization — only creates the transporter when first needed
 */
const getTransporter = async () => {
  if (transporter && transporterVerified) return transporter;

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log('⚠️  Email not configured (SMTP_USER / SMTP_PASS missing).');
    return null;
  }

  try {
    const smtp = getSmtpConfig();
    transporter = nodemailer.createTransport({
      ...(smtp.useGmailService ? { service: 'gmail' } : {}),
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      tls: {
        rejectUnauthorized: false,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    // Verify the connection configuration
    await transporter.verify();
    transporterVerified = true;
    lastTransporterError = null;
    console.log(`✅ SMTP transporter verified — ${smtp.host}:${smtp.port} ready`);
    return transporter;
  } catch (error) {
    console.error('❌ SMTP verification failed:', error.message);
    console.error('   Make sure you are using a Gmail App Password (not your regular password).');
    console.error('   Steps: Google Account → Security → 2-Step Verification → App Passwords');
    transporter = null;
    transporterVerified = false;
    lastTransporterError = error.message;
    return null;
  }
};

/**
 * Send an email
 * @param {Object} options - { to, subject, html, text }
 * @returns {Object|null} - nodemailer info object or null on failure
 */
const sendEmail = async ({ to, subject, html, text, replyTo, cc, bcc }) => {
  const mailer = await getTransporter();

  if (!mailer) {
    console.log(`⚠️  Email skipped (SMTP not configured/verified). Would have sent to: ${to} | Subject: ${subject}`);
    return null;
  }

  try {
    const info = await mailer.sendMail({
      from: `"${getSmtpConfig().fromName}" <${getSmtpConfig().fromEmail}>`,
      to,
      cc,
      bcc,
      replyTo,
      subject,
      text: text || '',
      html: html || '',
    });
    console.log(`📧 Email sent successfully: ${info.messageId} → ${to}`);
    return info;
  } catch (error) {
    console.error(`❌ Email send failed to ${to}:`, error.message);

    // If auth failed, reset transporter so it re-verifies next time
    if (error.code === 'EAUTH' || error.responseCode === 535) {
      console.error('   Authentication error — check SMTP_USER and SMTP_PASS in .env');
      console.error('   For Gmail: Use an App Password, not your regular Google password');
      transporter = null;
      transporterVerified = false;
    }
    lastTransporterError = error.message;

    return null;
  }
};

const getEmailServiceStatus = async () => {
  const smtp = getSmtpConfig();
  const configured = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

  if (!configured) {
    return {
      configured: false,
      verified: false,
      reason: 'SMTP_USER and SMTP_PASS are required.',
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
    };
  }

  const mailer = await getTransporter();

  return {
    configured: true,
    verified: Boolean(mailer && transporterVerified),
    reason: mailer ? null : lastTransporterError,
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    user: maskEmail(process.env.SMTP_USER),
    fromEmail: maskEmail(smtp.fromEmail),
  };
};

/**
 * Password reset email template
 */
const sendPasswordResetEmail = async (email, otp) => {
  const html = `
    <div style="font-family:'Inter',Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;border-radius:16px;overflow:hidden">
      <div style="background:linear-gradient(135deg,#059669,#047857);padding:32px 24px;text-align:center">
        <h1 style="color:#fff;margin:0;font-size:24px">🔐 Password Reset</h1>
        <p style="color:#d1fae5;margin:8px 0 0;font-size:14px">Abdullah Dairy Farm</p>
      </div>
      <div style="padding:24px">
        <p style="color:#1e293b;font-size:16px;margin:0 0 16px">Hello,</p>
        <p style="color:#475569;font-size:14px;line-height:1.7;margin:0 0 24px">
          We received a request to reset your password. Use the verification code below to securely reset your password.
          This code will expire in <strong>5 minutes</strong>.
        </p>
        <div style="text-align:center;margin:32px 0">
          <div style="display:inline-block;padding:16px 36px;background:#f1f5f9;color:#0f172a;font-size:32px;font-weight:800;letter-spacing:8px;border-radius:12px;border:2px dashed #cbd5e1">
            ${otp}
          </div>
        </div>
        <div style="border-top:1px solid #e2e8f0;padding-top:16px">
          <p style="color:#94a3b8;font-size:12px;line-height:1.6;margin:0">
            If you didn't request a password reset, you can safely ignore this email.
            Your password will remain unchanged.
          </p>
        </div>
      </div>
      <div style="background:#1e293b;padding:20px 24px;text-align:center">
        <p style="color:#94a3b8;font-size:12px;margin:0">© ${new Date().getFullYear()} Abdullah Dairy Farm · Pure & Fresh Every Day</p>
      </div>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: 'Your Password Reset Code — Abdullah Dairy Farm',
    html,
  });
};

/**
 * Order confirmation email template
 */
const sendOrderConfirmation = async (order) => {
  const itemsHtml = order.items
    .map(
      (item) =>
        `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0">${item.product}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;text-align:center">${item.qty}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;text-align:right">PKR ${(item.price * item.qty).toLocaleString()}</td>
        </tr>`
    )
    .join('');

  const paymentLabel = {
    cod: 'Cash on Delivery',
    bank_transfer: 'Bank Transfer',
    online: 'Online Payment',
  }[order.paymentMethod] || order.paymentMethod;

  const html = `
    <div style="font-family:'Inter',Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;border-radius:16px;overflow:hidden">
      <div style="background:linear-gradient(135deg,#059669,#047857);padding:32px 24px;text-align:center">
        <h1 style="color:#fff;margin:0;font-size:24px">🥛 Abdullah Dairy Farm</h1>
        <p style="color:#d1fae5;margin:8px 0 0;font-size:14px">Order Confirmation</p>
      </div>
      <div style="padding:24px">
        <p style="color:#1e293b;font-size:16px;margin:0 0 16px">Dear <strong>${order.customer}</strong>,</p>
        <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 20px">
          Thank you for your order! We have received it and will process it shortly.
        </p>
        <div style="background:#fff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;margin-bottom:20px">
          <table style="width:100%;border-collapse:collapse;font-size:14px">
            <thead>
              <tr style="background:#f1f5f9">
                <th style="padding:10px 12px;text-align:left;color:#64748b;font-size:12px;text-transform:uppercase">Product</th>
                <th style="padding:10px 12px;text-align:center;color:#64748b;font-size:12px;text-transform:uppercase">Qty</th>
                <th style="padding:10px 12px;text-align:right;color:#64748b;font-size:12px;text-transform:uppercase">Subtotal</th>
              </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
            <tfoot>
              <tr style="background:#f0fdf4">
                <td colspan="2" style="padding:12px;font-weight:bold;color:#065f46">Total</td>
                <td style="padding:12px;text-align:right;font-weight:bold;color:#065f46;font-size:18px">PKR ${order.total.toLocaleString()}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div style="background:#fff;border-radius:12px;border:1px solid #e2e8f0;padding:16px;margin-bottom:20px">
          <h3 style="margin:0 0 12px;color:#1e293b;font-size:14px">Order Details</h3>
          <p style="color:#475569;font-size:13px;margin:4px 0"><strong>Payment:</strong> ${paymentLabel}</p>
          ${order.deliveryAddress ? `<p style="color:#475569;font-size:13px;margin:4px 0"><strong>Delivery:</strong> ${order.deliveryAddress}</p>` : ''}
          ${order.phone ? `<p style="color:#475569;font-size:13px;margin:4px 0"><strong>Phone:</strong> ${order.phone}</p>` : ''}
          ${order.comments ? `<p style="color:#475569;font-size:13px;margin:4px 0"><strong>Notes:</strong> ${order.comments}</p>` : ''}
        </div>
        <p style="color:#64748b;font-size:13px;line-height:1.6">
          We will notify you when your order is being prepared and dispatched. If you have any questions, please don't hesitate to contact us.
        </p>
      </div>
      <div style="background:#1e293b;padding:20px 24px;text-align:center">
        <p style="color:#94a3b8;font-size:12px;margin:0">© ${new Date().getFullYear()} Abdullah Dairy Farm · Pure & Fresh Every Day</p>
      </div>
    </div>
  `;

  return sendEmail({
    to: order.email,
    subject: `Order Confirmed — Abdullah Dairy Farm #${order._id}`,
    html,
  });
};

/**
 * Order status update email
 */
const sendOrderStatusUpdate = async (order) => {
  const statusMessages = {
    confirmed: 'Your order has been confirmed and is being prepared.',
    processing: 'Your order is now being processed.',
    shipped: 'Your order has been shipped and is on its way!',
    delivered: 'Your order has been delivered. Enjoy your fresh dairy products!',
    cancelled: 'Your order has been cancelled. If this was a mistake, please contact us.',
  };

  const html = `
    <div style="font-family:'Inter',Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;border-radius:16px;overflow:hidden">
      <div style="background:linear-gradient(135deg,#059669,#047857);padding:32px 24px;text-align:center">
        <h1 style="color:#fff;margin:0;font-size:24px">🥛 Abdullah Dairy Farm</h1>
        <p style="color:#d1fae5;margin:8px 0 0;font-size:14px">Order Update</p>
      </div>
      <div style="padding:24px">
        <p style="color:#1e293b;font-size:16px;margin:0 0 16px">Dear <strong>${order.customer}</strong>,</p>
        <div style="background:#fff;border-radius:12px;border:1px solid #e2e8f0;padding:20px;text-align:center;margin-bottom:20px">
          <p style="color:#059669;font-size:14px;font-weight:bold;text-transform:uppercase;letter-spacing:1px;margin:0 0 8px">
            Status: ${order.status}
          </p>
          <p style="color:#475569;font-size:14px;margin:0">
            ${statusMessages[order.status] || 'Your order status has been updated.'}
          </p>
        </div>
        <p style="color:#64748b;font-size:13px">Order ID: <strong>#${order._id}</strong></p>
      </div>
      <div style="background:#1e293b;padding:20px 24px;text-align:center">
        <p style="color:#94a3b8;font-size:12px;margin:0">© ${new Date().getFullYear()} Abdullah Dairy Farm</p>
      </div>
    </div>
  `;

  if (order.email) {
    return sendEmail({
      to: order.email,
      subject: `Order ${order.status.charAt(0).toUpperCase() + order.status.slice(1)} — Abdullah Dairy Farm`,
      html,
    });
  }
};

module.exports = {
  sendEmail,
  sendPasswordResetEmail,
  sendOrderConfirmation,
  sendOrderStatusUpdate,
  getEmailServiceStatus,
};
