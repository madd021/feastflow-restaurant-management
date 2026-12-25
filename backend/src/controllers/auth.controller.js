const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const prisma = require('../config/db');
const config = require('../config/env');
const { AppError, asyncHandler, sendSuccess } = require('../utils/errors');
const { logAuditEvent } = require('../utils/audit');
const { hasRealSmtpConfig, getEmailMode, sendRegistrationOtpEmail, sendWelcomeEmail } = require('../services/emailService');

async function generateGuestIdCode(tx) {
  for (let i = 0; i < 8; i++) {
    const code = `GST-${crypto.randomInt(1000, 9999)}`;
    const exists = await tx.user.findUnique({ where: { verifiedIdCode: code }, select: { id: true } });
    if (!exists) return code;
  }
  return `GST-${Date.now().toString().slice(-6)}`;
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role?.name || user.roleName,
    organizationId: user.organizationId || null,
    organization: user.organization
      ? { id: user.organization.id, name: user.organization.name, code: user.organization.code }
      : null,
    customerCategory: user.customerCategory || null,
    idProofUrl: user.idProofUrl || null,
    idProofStatus: user.idProofStatus || 'PENDING',
    isIdVerified: Boolean(user.isIdVerified),
    verifiedIdCode: user.verifiedIdCode || null,
    idRejectionReason: user.idRejectionReason || null,
    idVerifiedAt: user.idVerifiedAt || null,
    isVip: Boolean(user.isVip),
    loyaltyPoints: Number(Number(user.loyaltyPoints || 0).toFixed(2)),
    isEmailVerified: Boolean(user.isEmailVerified),
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

function generateToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role?.name || user.roleName,
      organizationId: user.organizationId || null,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

const getPublicOrganizations = asyncHandler(async (req, res) => {
  const organizations = await prisma.organization.findMany({
    where: { isActive: true },
    select: { id: true, name: true, code: true, domain: true, address: true },
    orderBy: { name: 'asc' },
  });
  sendSuccess(res, organizations, 'Active organizations fetched.');
});

const sendOtp = asyncHandler(async (req, res) => {
  const { email, name } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError('An account with this email already exists. Please sign in.', 409, 'EMAIL_EXISTS');
  }

  const rawOtp = String(crypto.randomInt(100000, 999999));
  const otpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.emailOtp.deleteMany({ where: { email, purpose: 'REGISTER', verified: false } });
  await prisma.emailOtp.create({
    data: { email, otpHash, purpose: 'REGISTER', expiresAt },
  });

  const emailResult = await sendRegistrationOtpEmail({ email, otp: rawOtp, name });

  sendSuccess(
    res,
    {
      sent: true,
      mode: emailResult.mode,
      expiresInSeconds: 600,
      ...(getEmailMode() === 'local-preview' && config.nodeEnv !== 'production' ? { devOtp: rawOtp } : {}),
    },
    `Verification OTP sent to ${email}.`
  );
});

const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, customerCategory = 'VISITOR', organizationId, otp, idProofUrl } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  // Verify Email OTP
  const otpHash = crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
  const otpRecord = await prisma.emailOtp.findFirst({
    where: { email, purpose: 'REGISTER', verified: false },
    orderBy: { createdAt: 'desc' },
  });

  if (!otpRecord || otpRecord.otpHash !== otpHash) {
    throw new AppError('Invalid email verification OTP. Please check or resend code.', 400, 'INVALID_OTP');
  }

  if (new Date() > otpRecord.expiresAt) {
    throw new AppError('Verification OTP has expired. Please request a new OTP.', 400, 'OTP_EXPIRED');
  }

  const resolvedProofUrl = req.file ? `/uploads/id-proofs/${req.file.filename}` : idProofUrl || null;

  const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER' } });
  if (!customerRole) {
    throw new AppError('System roles not initialized. Run database seed.', 500, 'ROLE_MISSING');
  }

  let resolvedOrgId = organizationId || null;
  if (resolvedOrgId) {
    const org = await prisma.organization.findFirst({ where: { id: resolvedOrgId, isActive: true } });
    if (!org) {
      throw new AppError('Selected organization is invalid or inactive.', 400, 'INVALID_ORGANIZATION');
    }
  } else {
    const defaultOrg = await prisma.organization.findFirst({ where: { isActive: true }, orderBy: { createdAt: 'asc' } });
    resolvedOrgId = defaultOrg?.id || null;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.$transaction(async (tx) => {
    await tx.emailOtp.update({ where: { id: otpRecord.id }, data: { verified: true } });
    const guestIdCode = await generateGuestIdCode(tx);
    return tx.user.create({
      data: {
        name,
        email,
        phone,
        passwordHash,
        roleId: customerRole.id,
        organizationId: resolvedOrgId,
        customerCategory,
        idProofUrl: resolvedProofUrl,
        idProofStatus: 'VERIFIED',
        isIdVerified: true,
        verifiedIdCode: guestIdCode,
        idVerifiedAt: new Date(),
        isVip: false,
        isEmailVerified: true,
        isActive: true,
      },
      include: {
        role: true,
        organization: { select: { id: true, name: true, code: true } },
      },
    });
  });

  await logAuditEvent({
    userId: user.id,
    action: 'USER_REGISTER',
    entityType: 'User',
    entityId: user.id,
    details: { email: user.email, role: 'CUSTOMER', guestId: user.verifiedIdCode, organizationId: resolvedOrgId },
    ipAddress: req.ip,
  });

  let welcomeEmailStatus = { sent: false };
  try {
    welcomeEmailStatus = await sendWelcomeEmail({
      email: user.email,
      name: user.name,
      guestId: user.verifiedIdCode,
      phone: user.phone,
    });
  } catch (mailErr) {
    welcomeEmailStatus = { sent: false, reason: mailErr.message };
  }

  const token = generateToken(user);
  sendSuccess(
    res,
    { token, user: sanitizeUser(user), welcomeEmailStatus },
    `Welcome to FeastFlow! Your Guest ID (${user.verifiedIdCode}) has been emailed to ${user.email}.`,
    201
  );
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      role: true,
      organization: { select: { id: true, name: true, code: true } },
    },
  });

  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Please contact an administrator.', 403, 'ACCOUNT_DEACTIVATED');
  }

  if (user.organizationId) {
    const org = await prisma.organization.findUnique({ where: { id: user.organizationId } });
    if (org && !org.isActive) {
      throw new AppError('Your organization portal is currently suspended. Contact Super Admin.', 403, 'ORGANIZATION_INACTIVE');
    }
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  await logAuditEvent({
    userId: user.id,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user.id,
    details: { role: user.role.name },
    ipAddress: req.ip,
  });

  const token = generateToken(user);
  sendSuccess(res, { token, user: sanitizeUser(user) }, 'Login successful.');
});

const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await logAuditEvent({
      userId: req.user.id,
      action: 'USER_LOGOUT',
      entityType: 'User',
      entityId: req.user.id,
      ipAddress: req.ip,
    });
  }
  sendSuccess(res, null, 'Logged out successfully.');
});

const getMe = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: {
      role: true,
      organization: { select: { id: true, name: true, code: true } },
    },
  });
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }
  sendSuccess(res, sanitizeUser(user), 'User profile fetched.');
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: { name, phone: phone || null },
    include: {
      role: true,
      organization: { select: { id: true, name: true, code: true } },
    },
  });
  await logAuditEvent({
    userId: req.user.id,
    action: 'PROFILE_UPDATED',
    entityType: 'User',
    entityId: req.user.id,
    ipAddress: req.ip,
  });
  sendSuccess(res, sanitizeUser(updated), 'Profile updated successfully.');
});

const uploadMyIdProof = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please attach an ID proof file (JPG, PNG, WEBP, or PDF).', 400, 'ID_PROOF_REQUIRED');
  }
  const { customerCategory } = req.body;
  const idProofUrl = `/uploads/id-proofs/${req.file.filename}`;

  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      customerCategory,
      idProofUrl,
      idProofStatus: 'PENDING',
      isIdVerified: false,
      verifiedIdCode: null,
      idRejectionReason: null,
      idVerifiedAt: null,
      idVerifiedById: null,
    },
    include: {
      role: true,
      organization: { select: { id: true, name: true, code: true } },
    },
  });

  await logAuditEvent({
    userId: req.user.id,
    action: 'ID_PROOF_UPLOADED',
    entityType: 'User',
    entityId: req.user.id,
    details: { customerCategory, idProofUrl },
    ipAddress: req.ip,
  });

  sendSuccess(res, sanitizeUser(updated), 'ID proof uploaded and saved to your profile.');
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);

  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400, 'INVALID_PASSWORD');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: req.user.id },
    data: { passwordHash },
  });

  await logAuditEvent({
    userId: req.user.id,
    action: 'PASSWORD_CHANGED',
    entityType: 'User',
    entityId: req.user.id,
    ipAddress: req.ip,
  });

  sendSuccess(res, null, 'Password updated successfully.');
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });

  // Do not leak whether email exists in production responses
  if (!user) {
    return sendSuccess(res, { requested: true }, 'If an account exists for this email, a reset token has been generated.');
  }

  const rawToken = crypto.randomBytes(3).toString('hex').toUpperCase(); // 6-char reset code
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  await prisma.user.update({
    where: { id: user.id },
    data: { resetToken: hashedToken, resetTokenExpiresAt: expiresAt },
  });

  await logAuditEvent({
    userId: user.id,
    action: 'PASSWORD_RESET_REQUESTED',
    entityType: 'User',
    entityId: user.id,
    ipAddress: req.ip,
  });

  const responsePayload = {
    requested: true,
    ...(config.nodeEnv !== 'production' ? { devResetCode: rawToken } : {}),
  };

  sendSuccess(res, responsePayload, 'Password reset code generated (valid for 15 minutes).');
});

const resetPassword = asyncHandler(async (req, res) => {
  const { email, token, newPassword } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.resetToken || !user.resetTokenExpiresAt) {
    throw new AppError('Invalid or expired password reset request.', 400, 'INVALID_RESET_TOKEN');
  }

  if (new Date() > user.resetTokenExpiresAt) {
    throw new AppError('Reset token has expired. Please request a new one.', 400, 'RESET_TOKEN_EXPIRED');
  }

  const hashedToken = crypto.createHash('sha256').update(token.trim().toUpperCase()).digest('hex');
  if (hashedToken !== user.resetToken) {
    throw new AppError('Invalid reset code.', 400, 'INVALID_RESET_TOKEN');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetToken: null,
      resetTokenExpiresAt: null,
    },
  });

  await logAuditEvent({
    userId: user.id,
    action: 'PASSWORD_RESET_COMPLETED',
    entityType: 'User',
    entityId: user.id,
    ipAddress: req.ip,
  });

  sendSuccess(res, null, 'Password has been reset successfully. You may now log in.');
});

module.exports = {
  getPublicOrganizations,
  sendOtp,
  register,
  login,
  logout,
  getMe,
  updateProfile,
  uploadMyIdProof,
  changePassword,
  forgotPassword,
  resetPassword,
};
