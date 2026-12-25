const jwt = require('jsonwebtoken');
const config = require('../config/env');
const prisma = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');

/**
 * Extract Bearer token from Authorization header.
 */
function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

/**
 * Require valid JWT and active user account.
 */
const authenticate = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw new AppError('Authentication required. Please provide a valid Bearer token.', 401, 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Session expired. Please log in again.', 401, 'TOKEN_EXPIRED');
    }
    throw new AppError('Invalid authentication token.', 401, 'INVALID_TOKEN');
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    include: { role: true },
  });

  if (!user) {
    throw new AppError('User account no longer exists.', 401, 'USER_NOT_FOUND');
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact administrator.', 403, 'ACCOUNT_DEACTIVATED');
  }

  req.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role.name,
    roleId: user.roleId,
    organizationId: user.organizationId,
    customerCategory: user.customerCategory,
    idProofUrl: user.idProofUrl,
    idProofStatus: user.idProofStatus,
    isIdVerified: Boolean(user.isIdVerified),
    verifiedIdCode: user.verifiedIdCode || null,
    isVip: Boolean(user.isVip),
    loyaltyPoints: Number(Number(user.loyaltyPoints || 0).toFixed(2)),
  };

  next();
});

/**
 * Optional authentication: attaches req.user when a Bearer token is supplied,
 * otherwise leaves req.user = null for guest workflows.
 */
const optionalAuthenticate = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    req.user = null;
    return next();
  }

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Session expired. Please log in again.', 401, 'TOKEN_EXPIRED');
    }
    throw new AppError('Invalid authentication token.', 401, 'INVALID_TOKEN');
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    include: { role: true },
  });

  if (!user) {
    throw new AppError('User account no longer exists.', 401, 'USER_NOT_FOUND');
  }
  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact administrator.', 403, 'ACCOUNT_DEACTIVATED');
  }

  req.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role.name,
    roleId: user.roleId,
    organizationId: user.organizationId,
    customerCategory: user.customerCategory,
    idProofUrl: user.idProofUrl,
    idProofStatus: user.idProofStatus,
    isIdVerified: Boolean(user.isIdVerified),
    verifiedIdCode: user.verifiedIdCode || null,
    isVip: Boolean(user.isVip),
    loyaltyPoints: Number(Number(user.loyaltyPoints || 0).toFixed(2)),
  };

  next();
});

/**
 * Enforce role-based access control.
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Role '${req.user.role}' is not authorized for this resource.`,
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}

/**
 * Allow guest (unauthenticated) callers OR specific authenticated roles.
 */
function authorizeOptional(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next();
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Role '${req.user.role}' is not authorized for this resource.`,
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}

module.exports = { authenticate, optionalAuthenticate, authorize, authorizeOptional };
