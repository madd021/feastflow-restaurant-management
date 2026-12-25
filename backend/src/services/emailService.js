const nodemailer = require('nodemailer');

function hasResendConfig() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim());
}

function hasRealSmtpConfig() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getEmailMode() {
  if (process.env.NODE_ENV === 'test') return 'local-preview';
  if (hasResendConfig()) return 'resend';
  if (hasRealSmtpConfig()) return 'smtp';
  return 'local-preview';
}

function createTransporter() {
  if (process.env.NODE_ENV !== 'test' && hasRealSmtpConfig()) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return nodemailer.createTransport({ jsonTransport: true });
}

async function sendViaResend({ from, to, subject, text, html, attachments = [] }) {
  const payload = {
    from,
    to: Array.isArray(to) ? to : [to],
    subject,
    text,
    html,
    ...(attachments.length > 0
      ? {
          attachments: attachments.map((att) => ({
            filename: att.filename,
            content: Buffer.isBuffer(att.content) ? att.content.toString('base64') : att.content,
          })),
        }
      : {}),
  };

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.error?.message || `Resend API error (${res.status})`);
  }
  return { messageId: data.id || null };
}

async function dispatchEmail({ fromName, fromEmail, to, subject, text, html, attachments = [], logLabel }) {
  const from = fromName ? `"${fromName}" <${fromEmail}>` : fromEmail;
  const mode = getEmailMode();

  if (mode === 'resend') {
    const { messageId } = await sendViaResend({ from, to, subject, text, html, attachments });
    return { sent: true, to, mode: 'resend', messageId };
  }

  const transporter = createTransporter();
  const info = await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
    attachments,
  });

  if (mode === 'local-preview' && process.env.NODE_ENV !== 'test') {
    console.log(`[EmailService:${logLabel}] Preview mode (no RESEND_API_KEY / SMTP_* set) -> ${to} | ${subject}`);
  }

  return {
    sent: true,
    to,
    mode,
    messageId: info.messageId,
  };
}

async function sendRegistrationOtpEmail({ email, otp, name = 'Guest' }) {
  const fromEmail = process.env.SMTP_FROM || process.env.SMTP_USER || 'onboarding@resend.dev';

  return dispatchEmail({
    fromName: 'FeastFlow Artisan Restaurant',
    fromEmail,
    to: email,
    subject: `Your FeastFlow Verification OTP: ${otp}`,
    text: `Hello ${name},\n\nYour 6-digit email verification OTP is: ${otp}\nThis code expires in 10 minutes.\n\nFeastFlow Artisan Restaurant`,
    html: `
      <div style="font-family:'Times New Roman',Georgia,serif;max-width:520px;margin:auto;border:1px solid #e5d4c3;border-radius:12px;overflow:hidden;background:#fffaf5;color:#2a1a12">
        <div style="background:#2a1a12;color:#fffaf5;padding:20px 24px">
          <h2 style="margin:0;font-size:20px">FeastFlow Artisan Restaurant</h2>
          <p style="margin:4px 0 0;color:#f2a431;font-size:12px">Email Verification Code</p>
        </div>
        <div style="padding:24px">
          <p>Hello <strong>${name}</strong>,</p>
          <p>Use the 6-digit verification OTP below to complete your account registration:</p>
          <div style="margin:20px 0;padding:16px;text-align:center;background:#f1d6c1;border:1px dashed #b8343a;border-radius:10px;font-size:28px;font-weight:bold;letter-spacing:6px;color:#b8343a">
            ${otp}
          </div>
          <p style="font-size:12px;color:#6e5648">This OTP is valid for 10 minutes. If you did not request this, please ignore this email.</p>
        </div>
      </div>
    `,
    logLabel: 'OTP',
  });
}

async function sendWelcomeEmail({ email, name = 'Guest', guestId, phone }) {
  if (!email) {
    return { sent: false, reason: 'NO_EMAIL' };
  }

  const fromEmail = process.env.SMTP_FROM || process.env.SMTP_USER || 'onboarding@resend.dev';
  const loginUrl = `${(process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '')}/login`;

  return dispatchEmail({
    fromName: 'FeastFlow Artisan Restaurant',
    fromEmail,
    to: email,
    subject: `Welcome to FeastFlow Artisan Restaurant — Your Guest ID (${guestId})`,
    text: `Welcome ${name}!\n\nYour FeastFlow Artisan Restaurant account is ready.\n\nGuest ID: ${guestId}\nLogin Email: ${email}\nPhone: ${phone || 'Not provided'}\nPassword: The password you created at sign up (encrypted safely).\n\nEarn 10% loyalty points on every order to redeem on your next bill!\nSign in here: ${loginUrl}\n\nFeastFlow Artisan Restaurant`,
    html: `
      <div style="font-family:'Times New Roman',Georgia,serif;max-width:560px;margin:auto;border:1px solid #e5d4c3;border-radius:14px;overflow:hidden;background:#fffaf5;color:#2a1a12">
        <div style="background:#2a1a12;color:#fffaf5;padding:24px 28px;text-align:center">
          <h2 style="margin:0;font-size:24px;letter-spacing:0.04em">FeastFlow Artisan Restaurant</h2>
          <p style="margin:6px 0 0;color:#f2a431;font-size:13px">Welcome to Our Table · Account Pass</p>
        </div>
        <div style="padding:26px 28px;font-size:14px;line-height:1.6">
          <p style="margin-top:0">Hello <strong>${name}</strong>,</p>
          <p>Welcome to <strong>FeastFlow Artisan Restaurant</strong>! Your guest account is active and ready for immediate ordering — no waiting required.</p>
          <div style="margin:20px 0;padding:18px 20px;background:#f4efe7;border:1px dashed #b8343a;border-radius:12px">
            <p style="margin:0 0 10px;font-size:11px;text-transform:uppercase;letter-spacing:0.16em;color:#b8343a;font-weight:bold">Your Restaurant Guest Pass</p>
            <table style="width:100%;border-collapse:collapse;font-size:13px">
              <tr>
                <td style="padding:5px 0;color:#6e5648">Guest ID:</td>
                <td style="padding:5px 0;text-align:right;font-weight:bold;color:#b8343a;font-size:15px">${guestId}</td>
              </tr>
              <tr>
                <td style="padding:5px 0;color:#6e5648">Login Email (User ID):</td>
                <td style="padding:5px 0;text-align:right;font-weight:bold">${email}</td>
              </tr>
              <tr>
                <td style="padding:5px 0;color:#6e5648">Phone Number:</td>
                <td style="padding:5px 0;text-align:right;font-weight:bold">${phone || '—'}</td>
              </tr>
              <tr>
                <td style="padding:5px 0;color:#6e5648">Password:</td>
                <td style="padding:5px 0;text-align:right;font-style:italic;color:#6e5648">Set securely by you at sign up</td>
              </tr>
            </table>
          </div>
          <p style="font-size:13px;background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:10px 14px;color:#78350f">
            <strong>Welcome Perk:</strong> Earn <strong>10% loyalty points</strong> on every bill and redeem them as instant discounts on your next order!
          </p>
          <div style="text-align:center;margin:22px 0 10px">
            <a href="${loginUrl}" style="display:inline-block;background:#b8343a;color:#fffaf5;text-decoration:none;padding:12px 28px;border-radius:999px;font-weight:bold;font-size:13px">Sign In &amp; Start Ordering</a>
          </div>
          <p style="margin-top:18px;font-size:11px;color:#7a6051;text-align:center">For your security, we never email raw passwords. Forgot it anytime? Use Forgot Password on the sign-in page.</p>
        </div>
      </div>
    `,
    logLabel: 'Welcome',
  });
}

async function sendOrderBillEmail({ recipientEmail, order, pdfBuffer, settings = {}, trigger = 'ORDER_PLACED' }) {
  if (!recipientEmail) {
    return { sent: false, reason: 'NO_EMAIL' };
  }

  const fromEmail =
    process.env.SMTP_FROM ||
    process.env.SMTP_USER ||
    settings?.contactEmail ||
    'onboarding@resend.dev';
  const restaurantName = settings?.canteenName || 'FeastFlow Artisan Restaurant';
  const isPaid = order.payment?.status === 'PAID' || trigger === 'PAYMENT_COMPLETED';
  const subjectPrefix = isPaid ? `Payment Received · Order #${order.orderNumber} Paid` : `Order #${order.orderNumber} Confirmed`;

  const itemsHtml = (order.items || [])
    .map(
      (it) =>
        `<tr>
          <td style="padding:8px;border-bottom:1px solid #eadcc9;color:#2a1a12">${it.itemName}<br/><span style="font-size:11px;color:#7a6051">${it.stationName}</span></td>
          <td style="padding:8px;border-bottom:1px solid #eadcc9;text-align:center;color:#2a1a12">${it.quantity}</td>
          <td style="padding:8px;border-bottom:1px solid #eadcc9;text-align:right;color:#2a1a12">Rs. ${Number(it.subtotal).toFixed(2)}</td>
        </tr>`
    )
    .join('');

  const discountRow =
    Number(order.pointsDiscount || 0) > 0
      ? `<p style="text-align:right;margin:4px 0;color:#15803d;font-weight:bold">Loyalty Points Discount: -Rs. ${Number(order.pointsDiscount).toFixed(2)}</p>`
      : '';
  const earnedRow =
    Number(order.pointsEarned || 0) > 0
      ? `<p style="text-align:right;margin:6px 0 0;color:#b45309;font-size:12px;font-weight:bold">Points Earned (10%): +${Number(order.pointsEarned).toFixed(2)} pts for your next bill</p>`
      : '';

  const paymentLine = `${(order.payment?.method || 'CASH_AT_COUNTER').replace(/_/g, ' ')} (${order.payment?.status || 'PENDING'})`;
  const txRefLine = order.payment?.transactionRef
    ? `<p style="margin:6px 0 0;font-size:12px;color:#6e5648">Transaction Ref: <strong>${order.payment.transactionRef}</strong></p>`
    : '';

  return dispatchEmail({
    fromName: restaurantName,
    fromEmail,
    to: recipientEmail,
    subject: `${subjectPrefix} — Tax Bill Attached (${restaurantName})`,
    text: `Thank you ${order.customerName}! Order #${order.orderNumber} (${order.orderType}) total Rs. ${Number(order.totalAmount).toFixed(2)} — Payment: ${paymentLine}. Your official PDF GST tax bill is attached.`,
    html: `
      <div style="font-family:'Times New Roman',Georgia,serif;max-width:600px;margin:auto;border:1px solid #e5d4c3;border-radius:12px;overflow:hidden;background:#fffaf5;color:#2a1a12">
        <div style="background:#2a1a12;color:#fffaf5;padding:20px 24px">
          <h2 style="margin:0;font-size:20px">${restaurantName}</h2>
          <p style="margin:4px 0 0;color:#f2a431;font-size:13px">${subjectPrefix} · Official GST Tax Invoice Attached</p>
        </div>
        <div style="padding:22px;font-size:13px">
          <p style="margin-top:0">Hi <strong>${order.customerName}</strong>,</p>
          <p>
            ${
              isPaid
                ? 'Your payment is complete and confirmed. Thank you for dining with us!'
                : 'Your order has been received and sent to our kitchen.'
            }
          </p>
          <div style="background:#f4efe7;border-radius:8px;padding:12px 14px;margin:14px 0;font-size:12px">
            <p style="margin:0">Priority: <strong>${order.orderType}</strong> &nbsp;|&nbsp; Payment: <strong style="color:${isPaid ? '#15803d' : '#b45309'}">${paymentLine}</strong></p>
            ${txRefLine}
          </div>
          <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:12px">
            <thead>
              <tr style="background:#f1d6c1;color:#2a1a12">
                <th style="padding:8px;text-align:left">Item</th>
                <th style="padding:8px;text-align:center">Qty</th>
                <th style="padding:8px;text-align:right">Amount</th>
              </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <p style="text-align:right;margin:4px 0">Subtotal: Rs. ${Number(order.subtotal).toFixed(2)}</p>
          <p style="text-align:right;margin:4px 0">GST (${order.gstRate}%): Rs. ${Number(order.gstAmount).toFixed(2)}</p>
          ${discountRow}
          <p style="text-align:right;font-size:18px;font-weight:bold;color:#b8343a;margin:8px 0 2px">Grand Total: Rs. ${Number(order.totalAmount).toFixed(2)}</p>
          ${earnedRow}
          <p style="margin-top:18px;font-size:12px;color:#6e5648;border-top:1px dashed #d8c2ae;padding-top:12px">
            Your official PDF tax invoice (<strong>FeastFlow_Bill_Order_${order.orderNumber}.pdf</strong>) is attached to this email.
          </p>
        </div>
      </div>
    `,
    attachments: pdfBuffer
      ? [
          {
            filename: `FeastFlow_Bill_Order_${order.orderNumber}.pdf`,
            content: pdfBuffer,
            contentType: 'application/pdf',
          },
        ]
      : [],
    logLabel: 'Bill',
  });
}

module.exports = {
  hasResendConfig,
  hasRealSmtpConfig,
  getEmailMode,
  sendRegistrationOtpEmail,
  sendWelcomeEmail,
  sendOrderBillEmail,
};
