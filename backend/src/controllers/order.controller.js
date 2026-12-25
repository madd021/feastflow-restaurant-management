const crypto = require('crypto');
const prisma = require('../config/db');
const { AppError, asyncHandler, sendSuccess } = require('../utils/errors');
const { pushReversibleAction } = require('../services/dsaService');
const { emitOrderCreated, emitOrderUpdated } = require('../sockets/socketHandler');
const { generateOrderBillPdfBuffer } = require('../services/pdfService');
const { sendOrderBillEmail } = require('../services/emailService');
const { resolvePizzaCustomization } = require('../config/pizzaCatalog');
const { resolveDrinkCustomization } = require('../config/drinkCatalog');

const PRIORITY_MAP = {
  VIP: 1,
  EXPRESS: 2,
  NORMAL: 3,
};

const ONLINE_PAYMENT_METHODS = ['UPI', 'DEBIT_CARD', 'CREDIT_CARD', 'NET_BANKING'];

const VALID_TRANSITIONS = {
  PENDING: ['PREPARING'],
  PREPARING: ['READY'],
  READY: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

function sanitizePaymentMeta(method, paymentDetails = {}) {
  const gatewayMeta = {
    ...(paymentDetails.razorpayPaymentId ? { razorpayPaymentId: paymentDetails.razorpayPaymentId } : {}),
    ...(paymentDetails.razorpayOrderId ? { razorpayOrderId: paymentDetails.razorpayOrderId } : {}),
  };
  if (method === 'UPI') {
    return { upiId: paymentDetails.upiId, ...gatewayMeta };
  }
  if (method === 'DEBIT_CARD' || method === 'CREDIT_CARD') {
    const clean = String(paymentDetails.cardNumber || '').replace(/\s+/g, '');
    return {
      cardLast4: clean.slice(-4),
      cardHolder: paymentDetails.cardHolder,
      cardExpiry: paymentDetails.cardExpiry,
      ...gatewayMeta,
    };
  }
  if (method === 'NET_BANKING') {
    return { bankName: paymentDetails.bankName, ...gatewayMeta };
  }
  return Object.keys(gatewayMeta).length > 0 ? gatewayMeta : null;
}

function formatOrder(order) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerId: order.customerId,
    createdById: order.createdById,
    organizationId: order.organizationId || null,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    orderType: order.orderType,
    priority: order.priority,
    status: order.status,
    cancelReason: order.cancelReason,
    subtotal: Number(order.subtotal),
    gstRate: Number(order.gstRate),
    gstAmount: Number(order.gstAmount),
    pointsRedeemed: Number(order.pointsRedeemed || 0),
    pointsDiscount: Number(order.pointsDiscount || 0),
    pointsEarned: Number(order.pointsEarned || 0),
    totalAmount: Number(order.totalAmount),
    notes: order.notes,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: (order.items || []).map((it) => ({
      id: it.id,
      foodItemId: it.foodItemId,
      itemName: it.itemName,
      itemCategory: it.itemCategory,
      stationName: it.stationName,
      unitPrice: Number(it.unitPrice),
      quantity: it.quantity,
      subtotal: Number(it.subtotal),
    })),
    payment: order.payment
      ? {
          id: order.payment.id,
          method: order.payment.method,
          status: order.payment.status,
          amount: Number(order.payment.amount),
          transactionRef: order.payment.transactionRef || null,
          paymentMeta: order.payment.paymentMeta || null,
          paidAt: order.payment.paidAt,
        }
      : null,
    statusHistory: order.statusHistory || [],
  };
}

const createOrder = asyncHandler(async (req, res) => {
  const {
    customerName,
    customerPhone,
    customerEmail,
    orderType,
    paymentMethod,
    paymentDetails,
    notes,
    redeemPoints = 0,
    idempotencyKey,
    items,
  } = req.body;

  // Enforce Cashier POS payment rule: only Cash at Counter allowed
  if (req.user.role === 'CASHIER' && paymentMethod !== 'CASH_AT_COUNTER') {
    throw new AppError(
      'Cashier POS terminal accepts Cash at Counter payments only.',
      400,
      'CASHIER_CASH_ONLY'
    );
  }

  // Enforce Admin ID Proof verification before Customer can order
  if (req.user.role === 'CUSTOMER' && !req.user.isIdVerified) {
    throw new AppError(
      req.user.idProofStatus === 'REJECTED'
        ? 'Your ID proof was rejected by Admin. Please upload a valid ID proof in your profile.'
        : 'Your ID proof is pending Admin verification. Your official Canteen ID will be issued and ordering unlocked once approved.',
      403,
      'ID_NOT_VERIFIED'
    );
  }

  // Enforce VIP eligibility for Customer accounts
  if (req.user.role === 'CUSTOMER' && orderType === 'VIP' && !req.user.isVip) {
    throw new AppError(
      'VIP priority lane is restricted to VIP-assigned customers only. Please select Normal or Express.',
      403,
      'VIP_NOT_ASSIGNED'
    );
  }

  // Duplicate submission guard
  if (idempotencyKey) {
    const duplicate = await prisma.order.findUnique({
      where: { idempotencyKey },
      include: { items: true, payment: true, statusHistory: true },
    });
    if (duplicate) {
      return sendSuccess(res, formatOrder(duplicate), 'Order already recorded (idempotent replay).', 200);
    }
  }

  // Merge identical line items cleanly while preserving distinct custom pizzas/drinks
  const lineMap = new Map();
  for (const it of items) {
    let customSpec = null;
    if (it.customization?.type === 'PIZZA') {
      customSpec = resolvePizzaCustomization(it.customization);
    } else if (it.customization?.type === 'DRINK') {
      customSpec = resolveDrinkCustomization(it.customization);
    }
    if (customSpec?.error) {
      throw new AppError(customSpec.error, 400, 'INVALID_CUSTOMIZATION');
    }
    const lineKey = customSpec ? `${it.foodItemId}::${customSpec.signature}` : it.foodItemId;
    const prev = lineMap.get(lineKey);
    if (prev) {
      prev.quantity += it.quantity;
    } else {
      lineMap.set(lineKey, {
        foodItemId: it.foodItemId,
        quantity: it.quantity,
        customSpec,
      });
    }
  }
  const uniqueFoodIds = Array.from(new Set(items.map((it) => it.foodItemId)));

  const { order: createdOrder, settings, updatedLoyaltyPoints } = await prisma.$transaction(async (tx) => {
    const sysSettings = await tx.systemSetting.findUnique({ where: { key: 'DEFAULT' } });
    if (sysSettings && !sysSettings.isAcceptingOrders) {
      throw new AppError('The canteen is currently not accepting new orders.', 400, 'CANTEEN_CLOSED');
    }

    const gstRate = sysSettings ? Number(sysSettings.gstRate) : 5.0;

    const foodRecords = await tx.foodItem.findMany({
      where: { id: { in: uniqueFoodIds } },
      include: { category: true, station: true },
    });

    if (foodRecords.length !== uniqueFoodIds.length) {
      throw new AppError('One or more selected food items do not exist.', 400, 'INVALID_FOOD_ITEM');
    }

    const foodById = new Map(foodRecords.map((f) => [f.id, f]));
    let subtotal = 0;
    const orderItemsData = [];

    for (const line of lineMap.values()) {
      const food = foodById.get(line.foodItemId);
      if (!food.isAvailable) {
        throw new AppError(`'${food.name}' is currently unavailable.`, 400, 'ITEM_UNAVAILABLE');
      }
      const quantity = line.quantity;
      const unitPrice = line.customSpec ? Number(line.customSpec.unitPrice) : Number(food.price);
      const itemName = line.customSpec ? line.customSpec.displayName : food.name;
      const lineSubtotal = Number((unitPrice * quantity).toFixed(2));
      subtotal += lineSubtotal;

      orderItemsData.push({
        foodItemId: food.id,
        itemName,
        itemCategory: food.category.name,
        stationName: food.station.name,
        unitPrice,
        quantity,
        subtotal: lineSubtotal,
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    const gstAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
    const grossTotal = Number((subtotal + gstAmount).toFixed(2));
    const priority = PRIORITY_MAP[orderType] || 3;

    const customerId = req.user.role === 'CUSTOMER' ? req.user.id : null;
    let pointsRedeemed = 0;
    let pointsDiscount = 0;
    let pointsEarned = 0;
    let updatedLoyaltyPoints = null;

    if (customerId) {
      const dbUser = await tx.user.findUnique({
        where: { id: customerId },
        select: { loyaltyPoints: true },
      });
      const availablePoints = Number(Number(dbUser?.loyaltyPoints || 0).toFixed(2));
      const requestedRedeem = Number(Number(redeemPoints || 0).toFixed(2));

      if (requestedRedeem > availablePoints + 0.001) {
        throw new AppError(
          `Insufficient loyalty points. You have ${availablePoints.toFixed(2)} pts available.`,
          400,
          'INSUFFICIENT_POINTS'
        );
      }

      pointsRedeemed = Number(Math.min(requestedRedeem, availablePoints, grossTotal).toFixed(2));
      pointsDiscount = pointsRedeemed;
    }

    const totalAmount = Number(Math.max(0, grossTotal - pointsDiscount).toFixed(2));

    // Award 10% of the net bill amount as loyalty points for the next bill
    if (customerId) {
      pointsEarned = Number((totalAmount * 0.1).toFixed(2));
      const dbUser = await tx.user.findUnique({
        where: { id: customerId },
        select: { loyaltyPoints: true },
      });
      const currentPts = Number(dbUser?.loyaltyPoints || 0);
      updatedLoyaltyPoints = Number(Math.max(0, currentPts - pointsRedeemed + pointsEarned).toFixed(2));
      await tx.user.update({
        where: { id: customerId },
        data: { loyaltyPoints: updatedLoyaltyPoints },
      });
    }

    const isOnlinePaid = ONLINE_PAYMENT_METHODS.includes(paymentMethod);
    const paymentStatus = totalAmount === 0 ? 'PAID' : isOnlinePaid ? 'PAID' : 'PENDING';
    const transactionRef = paymentDetails?.razorpayPaymentId
      ? paymentDetails.razorpayPaymentId
      : isOnlinePaid
      ? `TXN-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
      : totalAmount === 0
      ? `PTS-${Date.now().toString(36).toUpperCase()}`
      : null;
    const paymentMeta = sanitizePaymentMeta(paymentMethod, paymentDetails);

    const order = await tx.order.create({
      data: {
        customerId,
        createdById: req.user.id,
        organizationId: req.user.organizationId || null,
        customerName,
        customerPhone,
        orderType,
        priority,
        status: 'PENDING',
        subtotal,
        gstRate,
        gstAmount,
        pointsRedeemed,
        pointsDiscount,
        pointsEarned,
        totalAmount,
        notes: notes || null,
        idempotencyKey: idempotencyKey || null,
        items: { create: orderItemsData },
        payment: {
          create: {
            method: paymentMethod,
            status: paymentStatus,
            amount: totalAmount,
            transactionRef,
            paymentMeta,
            paidAt: isOnlinePaid || totalAmount === 0 ? new Date() : null,
            updatedById: isOnlinePaid || totalAmount === 0 ? req.user.id : null,
          },
        },
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: 'PENDING',
            changedById: req.user.id,
            note: `Order created (${orderType}) via ${req.user.role}${isOnlinePaid ? ` • Paid (${paymentMethod})` : ''}`,
          },
        },
      },
      include: {
        items: true,
        payment: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    await tx.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'ORDER_CREATED',
        entityType: 'Order',
        entityId: order.id,
        details: {
          orderNumber: order.orderNumber,
          totalAmount,
          orderType,
          paymentMethod,
          paymentStatus,
          transactionRef,
        },
        ipAddress: req.ip,
      },
    });

    return { order, settings: sysSettings, updatedLoyaltyPoints };
  });

  const formatted = formatOrder(createdOrder);

  pushReversibleAction({
    actionType: 'ORDER_CREATED',
    orderId: formatted.id,
    orderNumber: formatted.orderNumber,
    isFinancial: false,
    description: `Placed Order #${formatted.orderNumber} (${formatted.customerName})`,
  });

  emitOrderCreated(formatted);

  // Generate PDF Tax Bill & automatically email it to customer
  const recipientEmail =
    (customerEmail && customerEmail.trim()) ||
    (req.user.role === 'CUSTOMER' ? req.user.email : null);

  let billEmailStatus = { sent: false, reason: 'NO_RECIPIENT_EMAIL' };
  if (recipientEmail) {
    try {
      const pdfBuffer = await generateOrderBillPdfBuffer(formatted, settings || {});
      billEmailStatus = await sendOrderBillEmail({
        recipientEmail,
        order: formatted,
        pdfBuffer,
        settings: settings || {},
      });
    } catch (emailErr) {
      billEmailStatus = { sent: false, reason: emailErr.message };
    }
  }

  sendSuccess(
    res,
    { ...formatted, billEmailStatus, ...(updatedLoyaltyPoints !== null ? { updatedLoyaltyPoints } : {}) },
    `Order #${formatted.orderNumber} placed successfully.`,
    201
  );
});

const getOrders = asyncHandler(async (req, res) => {
  const {
    status = '',
    orderType = '',
    station = '',
    search = '',
    dateFrom = '',
    dateTo = '',
    sortBy = 'priority_fifo',
    page = '1',
    limit = '50',
  } = req.query;

  const where = {};

  if (req.user.role === 'CUSTOMER') {
    where.customerId = req.user.id;
  } else if (req.user.organizationId) {
    where.OR = [{ organizationId: req.user.organizationId }, { organizationId: null }];
  }

  if (status.trim()) {
    const statuses = status.split(',').map((s) => s.trim().toUpperCase());
    where.status = { in: statuses };
  }

  if (orderType.trim()) {
    where.orderType = orderType.trim().toUpperCase();
  }

  if (station.trim()) {
    where.items = { some: { stationName: { equals: station.trim(), mode: 'insensitive' } } };
  }

  if (search.trim()) {
    const q = search.trim();
    const numQ = Number(q.replace('#', ''));
    const searchClause = [
      { customerName: { contains: q, mode: 'insensitive' } },
      { customerPhone: { contains: q, mode: 'insensitive' } },
      ...(!Number.isNaN(numQ) && Number.isInteger(numQ) ? [{ orderNumber: numQ }] : []),
    ];
    if (where.OR) {
      where.AND = [{ OR: where.OR }, { OR: searchClause }];
      delete where.OR;
    } else {
      where.OR = searchClause;
    }
  }

  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) where.createdAt.gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  let orderBy = [{ priority: 'asc' }, { createdAt: 'asc' }];
  if (sortBy === 'newest') orderBy = [{ createdAt: 'desc' }];
  else if (sortBy === 'oldest') orderBy = [{ createdAt: 'asc' }];
  else if (sortBy === 'amount_desc') orderBy = [{ totalAmount: 'desc' }];
  else if (sortBy === 'amount_asc') orderBy = [{ totalAmount: 'asc' }];

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        items: true,
        payment: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
      orderBy,
      skip,
      take: limitNum,
    }),
    prisma.order.count({ where }),
  ]);

  sendSuccess(
    res,
    orders.map(formatOrder),
    'Orders fetched.',
    200,
    { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) }
  );
});

const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const numericId = Number(id);
  const where = !Number.isNaN(numericId) && Number.isInteger(numericId)
    ? { orderNumber: numericId }
    : { id };

  const order = await prisma.order.findUnique({
    where,
    include: {
      items: true,
      payment: true,
      statusHistory: {
        orderBy: { createdAt: 'asc' },
        include: { changedBy: { select: { id: true, name: true } } },
      },
    },
  });

  if (!order) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }

  if (req.user.role === 'CUSTOMER' && order.customerId !== req.user.id) {
    throw new AppError('You do not have permission to view this order.', 403, 'FORBIDDEN');
  }

  sendSuccess(res, formatOrder(order), 'Order details fetched.');
});

const downloadOrderBillPdf = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const numericId = Number(id);
  const where = !Number.isNaN(numericId) && Number.isInteger(numericId)
    ? { orderNumber: numericId }
    : { id };

  const [order, settings] = await Promise.all([
    prisma.order.findUnique({
      where,
      include: {
        items: true,
        payment: true,
      },
    }),
    prisma.systemSetting.findUnique({ where: { key: 'DEFAULT' } }),
  ]);

  if (!order) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }

  if (req.user.role === 'CUSTOMER' && order.customerId !== req.user.id) {
    throw new AppError('You do not have permission to download this bill.', 403, 'FORBIDDEN');
  }

  const pdfBuffer = await generateOrderBillPdfBuffer(formatOrder(order), settings || {});
  const filename = `Canteen_Bill_Order_${order.orderNumber}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(pdfBuffer);
});

const emailOrderBill = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const requestedEmail = req.body?.email ? String(req.body.email).trim() : '';
  const numericId = Number(id);
  const where = !Number.isNaN(numericId) && Number.isInteger(numericId)
    ? { orderNumber: numericId }
    : { id };

  const [order, settings] = await Promise.all([
    prisma.order.findUnique({
      where,
      include: {
        items: true,
        payment: true,
        customer: { select: { email: true } },
      },
    }),
    prisma.systemSetting.findUnique({ where: { key: 'DEFAULT' } }),
  ]);

  if (!order) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }

  if (req.user.role === 'CUSTOMER' && order.customerId !== req.user.id) {
    throw new AppError('You do not have permission to email this bill.', 403, 'FORBIDDEN');
  }

  const recipientEmail =
    requestedEmail ||
    order.customer?.email ||
    (req.user.role === 'CUSTOMER' ? req.user.email : null);

  if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    throw new AppError('Please provide a valid recipient email address.', 400, 'INVALID_EMAIL');
  }

  const formatted = formatOrder(order);
  const pdfBuffer = await generateOrderBillPdfBuffer(formatted, settings || {});
  const emailStatus = await sendOrderBillEmail({
    recipientEmail,
    order: formatted,
    pdfBuffer,
    settings: settings || {},
    trigger: formatted.payment?.status === 'PAID' ? 'PAYMENT_COMPLETED' : 'MANUAL_SEND',
  });

  sendSuccess(
    res,
    emailStatus,
    emailStatus.mode === 'local-preview'
      ? `Bill prepared for ${recipientEmail} (configure RESEND_API_KEY or SMTP_* in backend/.env for real inbox delivery).`
      : `Tax bill PDF emailed to ${recipientEmail}.`
  );
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status: newStatus, note } = req.body;

  const updatedOrder = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { id },
      include: { payment: true },
    });

    if (!existing) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    if (existing.status === 'COMPLETED' || existing.status === 'CANCELLED') {
      throw new AppError(
        `Order #${existing.orderNumber} is already ${existing.status} and cannot be processed again.`,
        400,
        'IRREVERSIBLE_ORDER_STATUS'
      );
    }

    const allowedNext = VALID_TRANSITIONS[existing.status] || [];
    if (!allowedNext.includes(newStatus)) {
      throw new AppError(
        `Invalid status transition: cannot move from ${existing.status} to ${newStatus}. Expected: ${allowedNext.join(', ') || 'None'}.`,
        400,
        'INVALID_STATUS_TRANSITION'
      );
    }

    const updated = await tx.order.update({
      where: { id },
      data: {
        status: newStatus,
        statusHistory: {
          create: {
            fromStatus: existing.status,
            toStatus: newStatus,
            changedById: req.user.id,
            note: note || `Updated to ${newStatus} by ${req.user.role}`,
          },
        },
      },
      include: {
        items: true,
        payment: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    await tx.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'ORDER_STATUS_UPDATED',
        entityType: 'Order',
        entityId: id,
        details: { orderNumber: existing.orderNumber, from: existing.status, to: newStatus },
        ipAddress: req.ip,
      },
    });

    return { existing, updated };
  });

  const formatted = formatOrder(updatedOrder.updated);

  if (formatted.status !== 'COMPLETED') {
    pushReversibleAction({
      actionType: 'STATUS_CHANGE',
      orderId: formatted.id,
      orderNumber: formatted.orderNumber,
      fromStatus: updatedOrder.existing.status,
      toStatus: formatted.status,
      isFinancial: false,
      description: `Order #${formatted.orderNumber} status ${updatedOrder.existing.status} -> ${formatted.status}`,
    });
  }

  emitOrderUpdated(formatted);

  sendSuccess(res, formatted, `Order #${formatted.orderNumber} updated to ${formatted.status}.`);
});

const cancelOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const cancelled = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { id },
      include: { payment: true },
    });

    if (!existing) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    if (req.user.role === 'CUSTOMER') {
      if (existing.customerId !== req.user.id) {
        throw new AppError('You can only cancel your own orders.', 403, 'FORBIDDEN');
      }
      if (existing.status !== 'PENDING') {
        throw new AppError('Customers can only cancel orders that are still PENDING.', 400, 'CANNOT_CANCEL_ACTIVE_ORDER');
      }
    }

    if (existing.status === 'COMPLETED' || existing.status === 'CANCELLED') {
      throw new AppError(`Order #${existing.orderNumber} is already ${existing.status}.`, 400, 'ORDER_ALREADY_FINALIZED');
    }

    const nextPaymentStatus = existing.payment?.status === 'PAID' ? 'REFUNDED' : 'CANCELLED';

    // Reverse earned points and refund redeemed points on cancellation
    if (existing.customerId && (Number(existing.pointsEarned || 0) > 0 || Number(existing.pointsRedeemed || 0) > 0)) {
      const dbUser = await tx.user.findUnique({
        where: { id: existing.customerId },
        select: { loyaltyPoints: true },
      });
      if (dbUser) {
        const reversed = Number(
          Math.max(
            0,
            Number(dbUser.loyaltyPoints || 0) -
              Number(existing.pointsEarned || 0) +
              Number(existing.pointsRedeemed || 0)
          ).toFixed(2)
        );
        await tx.user.update({
          where: { id: existing.customerId },
          data: { loyaltyPoints: reversed },
        });
      }
    }

    const updated = await tx.order.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelReason: reason,
        ...(existing.payment
          ? {
              payment: {
                update: {
                  status: nextPaymentStatus,
                  updatedById: req.user.id,
                },
              },
            }
          : {}),
        statusHistory: {
          create: {
            fromStatus: existing.status,
            toStatus: 'CANCELLED',
            changedById: req.user.id,
            note: `Cancelled: ${reason}`,
          },
        },
      },
      include: {
        items: true,
        payment: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    await tx.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'ORDER_CANCELLED',
        entityType: 'Order',
        entityId: id,
        details: { orderNumber: existing.orderNumber, reason, paymentStatus: nextPaymentStatus },
        ipAddress: req.ip,
      },
    });

    return updated;
  });

  const formatted = formatOrder(cancelled);
  emitOrderUpdated(formatted);

  sendSuccess(res, formatted, `Order #${formatted.orderNumber} has been cancelled.`);
});

const updateOrderPriority = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { orderType, note } = req.body;

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }
    if (existing.status === 'COMPLETED' || existing.status === 'CANCELLED') {
      throw new AppError(`Cannot change priority of a ${existing.status} order.`, 400, 'ORDER_ALREADY_FINALIZED');
    }

    const nextPriority = PRIORITY_MAP[orderType] || 3;
    const saved = await tx.order.update({
      where: { id },
      data: {
        orderType,
        priority: nextPriority,
        statusHistory: {
          create: {
            fromStatus: existing.status,
            toStatus: existing.status,
            changedById: req.user.id,
            note: note || `Priority changed ${existing.orderType} -> ${orderType} by ${req.user.role}`,
          },
        },
      },
      include: {
        items: true,
        payment: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    await tx.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'ORDER_PRIORITY_UPDATED',
        entityType: 'Order',
        entityId: id,
        details: { orderNumber: existing.orderNumber, from: existing.orderType, to: orderType },
        ipAddress: req.ip,
      },
    });

    return saved;
  });

  const formatted = formatOrder(updated);
  emitOrderUpdated(formatted);
  sendSuccess(res, formatted, `Order #${formatted.orderNumber} priority set to ${formatted.orderType}.`);
});

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  downloadOrderBillPdf,
  emailOrderBill,
  updateOrderStatus,
  updateOrderPriority,
  cancelOrder,
  formatOrder,
};
