const prisma = require('../config/db');
const { AppError, asyncHandler, sendSuccess } = require('../utils/errors');
const { emitPaymentUpdated } = require('../sockets/socketHandler');
const { generateOrderBillPdfBuffer } = require('../services/pdfService');
const { sendOrderBillEmail } = require('../services/emailService');
const { formatOrder } = require('./order.controller');

async function emailPaidBillForOrder(orderId, explicitEmail = null) {
  try {
    const [order, settings] = await Promise.all([
      prisma.order.findUnique({
        where: { id: orderId },
        include: {
          items: true,
          payment: true,
          customer: { select: { email: true } },
        },
      }),
      prisma.systemSetting.findUnique({ where: { key: 'DEFAULT' } }),
    ]);

    const recipientEmail = (explicitEmail && explicitEmail.trim()) || order?.customer?.email || null;
    if (!order || !recipientEmail) {
      return { sent: false, reason: 'NO_RECIPIENT_EMAIL' };
    }

    const formatted = formatOrder(order);
    const pdfBuffer = await generateOrderBillPdfBuffer(formatted, settings || {});
    return await sendOrderBillEmail({
      recipientEmail,
      order: formatted,
      pdfBuffer,
      settings: settings || {},
      trigger: 'PAYMENT_COMPLETED',
    });
  } catch (err) {
    return { sent: false, reason: err.message };
  }
}

const recordPayment = asyncHandler(async (req, res) => {
  const { orderId, method = 'CASH_AT_COUNTER', status = 'PAID' } = req.body;

  const updatedPayment = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { payment: true },
    });

    if (!order) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    if (order.status === 'CANCELLED') {
      throw new AppError('Cannot process payment for a cancelled order.', 400, 'ORDER_CANCELLED');
    }

    if (order.payment && order.payment.status === 'PAID' && status === 'PAID') {
      throw new AppError('Payment has already been completed for this order.', 409, 'DUPLICATE_PAYMENT');
    }

    const payment = await tx.payment.upsert({
      where: { orderId },
      update: {
        method,
        status,
        paidAt: status === 'PAID' ? new Date() : null,
        updatedById: req.user.id,
      },
      create: {
        orderId,
        method,
        status,
        amount: order.totalAmount,
        paidAt: status === 'PAID' ? new Date() : null,
        updatedById: req.user.id,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'PAYMENT_RECORDED',
        entityType: 'Payment',
        entityId: payment.id,
        details: { orderId, orderNumber: order.orderNumber, status, method, amount: Number(payment.amount) },
        ipAddress: req.ip,
      },
    });

    return { payment, customerId: order.customerId, orderNumber: order.orderNumber };
  });

  emitPaymentUpdated({
    orderId,
    customerId: updatedPayment.customerId,
    payment: {
      ...updatedPayment.payment,
      amount: Number(updatedPayment.payment.amount),
    },
  });

  const billEmailStatus =
    status === 'PAID'
      ? await emailPaidBillForOrder(orderId, req.body?.customerEmail)
      : { sent: false, reason: 'PAYMENT_NOT_PAID' };

  sendSuccess(res, {
    ...updatedPayment.payment,
    amount: Number(updatedPayment.payment.amount),
    billEmailStatus,
  }, 'Payment status updated.');
});

const updatePaymentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, method } = req.body;

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.payment.findUnique({
      where: { id },
      include: { order: true },
    });

    if (!existing) {
      throw new AppError('Payment record not found.', 404, 'PAYMENT_NOT_FOUND');
    }

    if (existing.status === 'PAID' && status === 'PAID') {
      throw new AppError('Payment is already marked as PAID. Duplicate payment prevented.', 409, 'DUPLICATE_PAYMENT');
    }

    if (existing.order.status === 'CANCELLED' && status === 'PAID') {
      throw new AppError('Cannot mark a cancelled order as PAID.', 400, 'INVALID_PAYMENT_STATE');
    }

    const updated = await tx.payment.update({
      where: { id },
      data: {
        status,
        ...(method ? { method } : {}),
        paidAt: status === 'PAID' ? new Date() : existing.paidAt,
        updatedById: req.user.id,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'PAYMENT_STATUS_UPDATED',
        entityType: 'Payment',
        entityId: id,
        details: {
          orderNumber: existing.order.orderNumber,
          from: existing.status,
          to: status,
          amount: Number(updated.amount),
        },
        ipAddress: req.ip,
      },
    });

    return { updated, customerId: existing.order.customerId, orderId: existing.orderId };
  });

  emitPaymentUpdated({
    orderId: result.orderId,
    customerId: result.customerId,
    payment: {
      ...result.updated,
      amount: Number(result.updated.amount),
    },
  });

  const billEmailStatus =
    status === 'PAID'
      ? await emailPaidBillForOrder(result.orderId, req.body?.customerEmail)
      : { sent: false, reason: 'PAYMENT_NOT_PAID' };

  sendSuccess(res, {
    ...result.updated,
    amount: Number(result.updated.amount),
    billEmailStatus,
  }, `Payment marked as ${status}.`);
});

module.exports = { recordPayment, updatePaymentStatus };
