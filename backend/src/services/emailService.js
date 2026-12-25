const nodemailer = require('nodemailer');

function hasRealSmtpConfig() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function createTransporter() {
  if (hasRealSmtpConfig()) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return nodemailer.createTransport({ jsonTransport: true });
}

async function sendRegistrationOtpEmail({ email, otp, name = 'Customer' }) {
  const transporter = createTransporter();
  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@canteen.local';

  const info = await transporter.sendMail({
    from: `"Campus Food Court" <${fromAddress}>`,
    to: email,
    subject: `Your Canteen Account Verification OTP: ${otp}`,
    text: `Hello ${name},\n\nYour 6-digit email verification OTP is: ${otp}\nThis code expires in 10 minutes.\n\nCampus Food Court & Canteen`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
        <div style="background:#0f172a;color:#fff;padding:20px 24px">
          <h2 style="margin:0;font-size:18px">Campus Food Court & Canteen</h2>
          <p style="margin:4px 0 0;color:#cbd5e1;font-size:12px">Email Verification Code</p>
        </div>
        <div style="padding:24px;color:#0f172a">
          <p>Hello <strong>${name}</strong>,</p>
          <p>Use the 6-digit verification OTP below to complete your account registration:</p>
          <div style="margin:20px 0;padding:16px;text-align:center;background:#fff7ed;border:1px dashed #ea580c;border-radius:10px;font-size:28px;font-weight:bold;letter-spacing:6px;color:#ea580c">
            ${otp}
          </div>
          <p style="font-size:12px;color:#64748b">This OTP is valid for 10 minutes. If you did not request this, please ignore this email.</p>
        </div>
      </div>
    `,
  });

  if (!hasRealSmtpConfig() && process.env.NODE_ENV !== 'test') {
    console.log(`[EmailService:OTP] Sent OTP ${otp} to ${email}`);
  }

  return {
    sent: true,
    mode: hasRealSmtpConfig() ? 'smtp' : 'local-preview',
    messageId: info.messageId,
  };
}

async function sendOrderBillEmail({ recipientEmail, order, pdfBuffer, settings = {} }) {
  if (!recipientEmail) {
    return { sent: false, reason: 'NO_EMAIL' };
  }

  const transporter = createTransporter();
  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER || settings?.contactEmail || 'billing@canteen.local';
  const canteenName = settings?.canteenName || 'Campus Food Court & Canteen';

  const itemsHtml = (order.items || [])
    .map(
      (it) =>
        `<tr>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0">${it.itemName} (${it.stationName})</td>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center">${it.quantity}</td>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right">Rs. ${Number(it.subtotal).toFixed(2)}</td>
        </tr>`
    )
    .join('');

  const info = await transporter.sendMail({
    from: `"${canteenName}" <${fromAddress}>`,
    to: recipientEmail,
    subject: `Order #${order.orderNumber} Confirmed — Tax Bill Attached (${canteenName})`,
    text: `Thank you ${order.customerName}! Order #${order.orderNumber} (${order.orderType}) total Rs. ${Number(order.totalAmount).toFixed(2)} is confirmed. Your PDF bill is attached.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:580px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
        <div style="background:#0f172a;color:#fff;padding:20px 24px">
          <h2 style="margin:0;font-size:18px">${canteenName}</h2>
          <p style="margin:4px 0 0;color:#fb923c;font-size:13px">Order #${order.orderNumber} · Tax Invoice Attached</p>
        </div>
        <div style="padding:22px;color:#0f172a;font-size:13px">
          <p>Hi <strong>${order.customerName}</strong>,</p>
          <p>Your order has been placed with <strong>${order.orderType}</strong> priority. Payment: <strong>${(order.payment?.method || 'CASH_AT_COUNTER').replace(/_/g, ' ')} (${order.payment?.status || 'PENDING'})</strong>.</p>
          <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:12px">
            <thead>
              <tr style="background:#f8fafc;color:#475569">
                <th style="padding:8px;text-align:left">Item</th>
                <th style="padding:8px;text-align:center">Qty</th>
                <th style="padding:8px;text-align:right">Amount</th>
              </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <p style="text-align:right;margin:4px 0">Subtotal: Rs. ${Number(order.subtotal).toFixed(2)}</p>
          <p style="text-align:right;margin:4px 0">GST (${order.gstRate}%): Rs. ${Number(order.gstAmount).toFixed(2)}</p>
          <p style="text-align:right;font-size:16px;font-weight:bold;color:#ea580c">Grand Total: Rs. ${Number(order.totalAmount).toFixed(2)}</p>
          <p style="font-size:12px;color:#64748b">Your official GST bill PDF is attached to this email.</p>
        </div>
      </div>
    `,
    attachments: pdfBuffer
      ? [
          {
            filename: `Canteen_Bill_Order_${order.orderNumber}.pdf`,
            content: pdfBuffer,
            contentType: 'application/pdf',
          },
        ]
      : [],
  });

  if (!hasRealSmtpConfig() && process.env.NODE_ENV !== 'test') {
    console.log(`[EmailService:Bill] Dispatched PDF bill for Order #${order.orderNumber} to ${recipientEmail}`);
  }

  return {
    sent: true,
    to: recipientEmail,
    mode: hasRealSmtpConfig() ? 'smtp' : 'local-preview',
    messageId: info.messageId,
  };
}

module.exports = {
  hasRealSmtpConfig,
  sendRegistrationOtpEmail,
  sendOrderBillEmail,
};
