const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const { AppError, asyncHandler, sendSuccess } = require('../utils/errors');
const { logAuditEvent } = require('../utils/audit');

const getCustomers = asyncHandler(async (req, res) => {
  const { search = '', page = '1', limit = '25' } = req.query;
  const where = {
    role: { name: 'CUSTOMER' },
  };

  if (req.user.organizationId) {
    where.organizationId = req.user.organizationId;
  }

  if (search.trim()) {
    where.OR = [
      { name: { contains: search.trim(), mode: 'insensitive' } },
      { email: { contains: search.trim(), mode: 'insensitive' } },
      { phone: { contains: search.trim(), mode: 'insensitive' } },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));

  const [customers, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        customerCategory: true,
        idProofUrl: true,
        idProofStatus: true,
        isIdVerified: true,
        verifiedIdCode: true,
        idRejectionReason: true,
        idVerifiedAt: true,
        isVip: true,
        isEmailVerified: true,
        isActive: true,
        createdAt: true,
        organization: { select: { id: true, name: true, code: true } },
        _count: { select: { ordersPlaced: true } },
        ordersPlaced: {
          select: { totalAmount: true, status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    }),
    prisma.user.count({ where }),
  ]);

  const formatted = customers.map((c) => {
    const totalSpent = c.ordersPlaced
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((sum, o) => sum + Number(o.totalAmount), 0);
    return {
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      customerCategory: c.customerCategory,
      idProofUrl: c.idProofUrl,
      idProofStatus: c.idProofStatus || 'PENDING',
      isIdVerified: Boolean(c.isIdVerified),
      verifiedIdCode: c.verifiedIdCode || null,
      idRejectionReason: c.idRejectionReason || null,
      idVerifiedAt: c.idVerifiedAt || null,
      isVip: Boolean(c.isVip),
      isEmailVerified: Boolean(c.isEmailVerified),
      isActive: c.isActive,
      organization: c.organization,
      createdAt: c.createdAt,
      orderCount: c._count.ordersPlaced,
      totalSpent: Number(totalSpent.toFixed(2)),
    };
  });

  sendSuccess(res, formatted, 'Customers fetched.', 200, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

const getCustomerById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const customer = await prisma.user.findUnique({
    where: { id },
    include: {
      role: true,
      ordersPlaced: {
        orderBy: { createdAt: 'desc' },
        include: { items: true, payment: true },
      },
    },
  });

  if (!customer || customer.role.name !== 'CUSTOMER') {
    throw new AppError('Customer not found.', 404, 'CUSTOMER_NOT_FOUND');
  }

  sendSuccess(res, {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    customerCategory: customer.customerCategory,
    idProofUrl: customer.idProofUrl,
    idProofStatus: customer.idProofStatus || 'PENDING',
    isIdVerified: Boolean(customer.isIdVerified),
    verifiedIdCode: customer.verifiedIdCode || null,
    idRejectionReason: customer.idRejectionReason || null,
    isVip: Boolean(customer.isVip),
    isActive: customer.isActive,
    createdAt: customer.createdAt,
    orders: customer.ordersPlaced.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      orderType: o.orderType,
      status: o.status,
      totalAmount: Number(o.totalAmount),
      createdAt: o.createdAt,
      paymentStatus: o.payment?.status || 'PENDING',
      itemsCount: o.items.length,
    })),
  }, 'Customer details fetched.');
});

const updateCustomerStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing || existing.role.name !== 'CUSTOMER') {
    throw new AppError('Customer account not found.', 404, 'CUSTOMER_NOT_FOUND');
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { isActive },
    select: { id: true, name: true, email: true, isActive: true },
  });

  await logAuditEvent({
    userId: req.user.id,
    action: isActive ? 'CUSTOMER_ACTIVATED' : 'CUSTOMER_DEACTIVATED',
    entityType: 'User',
    entityId: id,
    ipAddress: req.ip,
  });

  sendSuccess(res, updated, `Customer account ${isActive ? 'activated' : 'deactivated'}.`);
});

const updateCustomerVip = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isVip } = req.body;

  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing || existing.role.name !== 'CUSTOMER') {
    throw new AppError('Customer account not found.', 404, 'CUSTOMER_NOT_FOUND');
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { isVip },
    select: { id: true, name: true, email: true, isVip: true },
  });

  await logAuditEvent({
    userId: req.user.id,
    action: isVip ? 'CUSTOMER_VIP_ASSIGNED' : 'CUSTOMER_VIP_REVOKED',
    entityType: 'User',
    entityId: id,
    ipAddress: req.ip,
  });

  sendSuccess(res, updated, `VIP priority access ${isVip ? 'assigned to' : 'removed from'} ${updated.name}.`);
});

const CATEGORY_PREFIX = {
  STUDENT: 'STU',
  TEACHER: 'TEA',
  PROFESSOR: 'PRO',
  VISITOR: 'VIS',
};

const verifyCustomerId = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, reason } = req.body;

  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing || existing.role.name !== 'CUSTOMER') {
    throw new AppError('Customer account not found.', 404, 'CUSTOMER_NOT_FOUND');
  }

  if (status === 'VERIFIED' && !existing.idProofUrl) {
    throw new AppError('Cannot verify customer ID before an ID proof is uploaded.', 400, 'ID_PROOF_MISSING');
  }

  let verifiedIdCode = null;
  if (status === 'VERIFIED') {
    if (existing.verifiedIdCode) {
      verifiedIdCode = existing.verifiedIdCode;
    } else {
      const prefix = CATEGORY_PREFIX[existing.customerCategory] || 'CUS';
      const verifiedCount = await prisma.user.count({ where: { isIdVerified: true } });
      let seq = verifiedCount + 1;
      verifiedIdCode = `${prefix}-${String(seq).padStart(4, '0')}`;
      while (await prisma.user.findUnique({ where: { verifiedIdCode } })) {
        seq += 1;
        verifiedIdCode = `${prefix}-${String(seq).padStart(4, '0')}`;
      }
    }
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      idProofStatus: status,
      isIdVerified: status === 'VERIFIED',
      verifiedIdCode,
      idRejectionReason: status === 'REJECTED' ? reason || 'Uploaded ID proof could not be verified.' : null,
      idVerifiedAt: status === 'VERIFIED' ? new Date() : null,
      idVerifiedById: status === 'VERIFIED' ? req.user.id : null,
    },
    select: {
      id: true,
      name: true,
      email: true,
      idProofStatus: true,
      isIdVerified: true,
      verifiedIdCode: true,
      idRejectionReason: true,
      idVerifiedAt: true,
    },
  });

  await logAuditEvent({
    userId: req.user.id,
    action: status === 'VERIFIED' ? 'CUSTOMER_ID_VERIFIED' : 'CUSTOMER_ID_REJECTED',
    entityType: 'User',
    entityId: id,
    details: { status, verifiedIdCode, reason: reason || null },
    ipAddress: req.ip,
  });

  sendSuccess(
    res,
    updated,
    status === 'VERIFIED'
      ? `Customer ID verified and issued (${verifiedIdCode}).`
      : `Customer ID proof rejected.`
  );
});

const getStaff = asyncHandler(async (req, res) => {
  const allowedRoleNames = ['ADMIN', 'CASHIER', 'KITCHEN_STAFF'];

  const where = { role: { name: { in: allowedRoleNames } } };
  if (req.user.organizationId) {
    where.organizationId = req.user.organizationId;
  }

  const staff = await prisma.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      isActive: true,
      organizationId: true,
      organization: { select: { id: true, name: true, code: true } },
      createdAt: true,
      role: { select: { name: true, description: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  sendSuccess(
    res,
    staff.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      phone: s.phone,
      isActive: s.isActive,
      role: s.role.name,
      organizationId: s.organizationId,
      organization: s.organization,
      createdAt: s.createdAt,
    })),
    'Staff list fetched.'
  );
});

const createStaff = asyncHandler(async (req, res) => {
  const { name, email, phone, password, roleName, organizationId } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const role = await prisma.role.findUnique({ where: { name: roleName } });
  if (!role) {
    throw new AppError(`Role '${roleName}' not found.`, 400, 'INVALID_ROLE');
  }

  const resolvedOrgId = organizationId || req.user.organizationId || null;

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await prisma.user.create({
    data: {
      name,
      email,
      phone: phone || null,
      passwordHash,
      roleId: role.id,
      organizationId: resolvedOrgId,
      isEmailVerified: true,
      isActive: true,
    },
    include: {
      role: true,
      organization: { select: { id: true, name: true, code: true } },
    },
  });

  await logAuditEvent({
    userId: req.user.id,
    action: 'STAFF_CREATED',
    entityType: 'User',
    entityId: created.id,
    details: { email, roleName, organizationId: resolvedOrgId },
    ipAddress: req.ip,
  });

  sendSuccess(res, {
    id: created.id,
    name: created.name,
    email: created.email,
    phone: created.phone,
    isActive: created.isActive,
    role: created.role.name,
    organizationId: created.organizationId,
    organization: created.organization,
    createdAt: created.createdAt,
  }, 'Staff account created.', 201);
});

const updateStaff = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, phone, roleName, isActive } = req.body;

  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing) {
    throw new AppError('Staff account not found.', 404, 'USER_NOT_FOUND');
  }

  if (id === req.user.id && isActive === false) {
    throw new AppError('You cannot deactivate your own currently logged-in administrator account.', 400, 'SELF_DEACTIVATE');
  }

  let roleId = existing.roleId;
  if (roleName) {
    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (!role) throw new AppError('Invalid role specified.', 400, 'INVALID_ROLE');
    roleId = role.id;
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(phone !== undefined ? { phone: phone || null } : {}),
      ...(isActive !== undefined ? { isActive } : {}),
      roleId,
    },
    include: { role: true },
  });

  await logAuditEvent({
    userId: req.user.id,
    action: 'STAFF_UPDATED',
    entityType: 'User',
    entityId: id,
    details: { role: updated.role.name, isActive: updated.isActive },
    ipAddress: req.ip,
  });

  sendSuccess(res, {
    id: updated.id,
    name: updated.name,
    email: updated.email,
    phone: updated.phone,
    isActive: updated.isActive,
    role: updated.role.name,
  }, 'Staff member updated.');
});

const getSettings = asyncHandler(async (req, res) => {
  let settings = await prisma.systemSetting.findUnique({ where: { key: 'DEFAULT' } });
  if (!settings) {
    settings = await prisma.systemSetting.create({ data: { key: 'DEFAULT' } });
  }
  sendSuccess(res, {
    ...settings,
    gstRate: Number(settings.gstRate),
  }, 'System settings fetched.');
});

const updateSettings = asyncHandler(async (req, res) => {
  const updated = await prisma.systemSetting.upsert({
    where: { key: 'DEFAULT' },
    update: req.body,
    create: { key: 'DEFAULT', ...req.body },
  });

  await logAuditEvent({
    userId: req.user.id,
    action: 'SETTINGS_UPDATED',
    entityType: 'SystemSetting',
    entityId: updated.id,
    details: req.body,
    ipAddress: req.ip,
  });

  sendSuccess(res, {
    ...updated,
    gstRate: Number(updated.gstRate),
  }, 'System settings updated.');
});

const getAuditLogs = asyncHandler(async (req, res) => {
  const limit = Math.min(100, parseInt(req.query.limit, 10) || 40);
  const logs = await prisma.auditLog.findMany({
    take: limit,
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { name: true, email: true, role: { select: { name: true } } } },
    },
  });
  sendSuccess(res, logs, 'Audit logs fetched.');
});

module.exports = {
  getCustomers,
  getCustomerById,
  updateCustomerStatus,
  updateCustomerVip,
  verifyCustomerId,
  getStaff,
  createStaff,
  updateStaff,
  getSettings,
  updateSettings,
  getAuditLogs,
};
