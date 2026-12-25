const { z } = require('zod');

const NAME_REGEX = /^[a-zA-Z\s.'-]{2,100}$/;
const PHONE_REGEX = /^\d{10}$/;

const createStaffSchema = z.object({
  name: z.string().trim().regex(NAME_REGEX, 'Name must contain only letters and spaces (2–100 chars)'),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  phone: z.string().trim().regex(PHONE_REGEX, 'Phone must be 10 numeric digits').optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  roleName: z.enum(['ADMIN', 'CASHIER', 'KITCHEN_STAFF']),
  organizationId: z.string().uuid().optional().or(z.literal('')),
});

const updateStaffSchema = z.object({
  name: z.string().trim().regex(NAME_REGEX, 'Name must contain only letters and spaces').optional(),
  phone: z.string().trim().regex(PHONE_REGEX, 'Phone must be 10 numeric digits').optional().or(z.literal('')),
  roleName: z.enum(['ADMIN', 'CASHIER', 'KITCHEN_STAFF', 'CUSTOMER']).optional(),
  isActive: z.boolean().optional(),
});

const updateAccountStatusSchema = z.object({
  isActive: z.boolean(),
});

const updateVipStatusSchema = z.object({
  isVip: z.boolean(),
});

const verifyCustomerIdSchema = z.object({
  status: z.enum(['VERIFIED', 'REJECTED']),
  reason: z.string().trim().max(250).optional().or(z.literal('')),
});

const updateSettingsSchema = z.object({
  canteenName: z.string().trim().min(2).max(120).optional(),
  gstRate: z.coerce.number().min(0, 'GST rate cannot be negative').max(28, 'GST rate cannot exceed 28%').optional(),
  contactPhone: z.string().trim().regex(/^[+\d\s-]{7,20}$/, 'Invalid phone format').optional(),
  contactEmail: z.string().trim().email().optional(),
  address: z.string().trim().min(5).max(250).optional(),
  specialOfferText: z.string().trim().max(300).optional(),
  isAcceptingOrders: z.boolean().optional(),
});

const createOrganizationSchema = z.object({
  name: z.string().trim().min(2, 'Organization name is required').max(120),
  code: z.string().trim().regex(/^[A-Z0-9_-]{2,24}$/, 'Code must be 2–24 uppercase letters/digits/underscore'),
  domain: z.string().trim().max(100).optional().or(z.literal('')),
  contactEmail: z.string().trim().email('Invalid contact email').optional().or(z.literal('')),
  contactPhone: z.string().trim().regex(PHONE_REGEX, 'Contact phone must be 10 digits').optional().or(z.literal('')),
  address: z.string().trim().max(250).optional().or(z.literal('')),
  adminName: z.string().trim().regex(NAME_REGEX).optional().or(z.literal('')),
  adminEmail: z.string().trim().email().optional().or(z.literal('')),
  adminPassword: z.string().min(6).max(100).optional().or(z.literal('')),
});

const updateOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  domain: z.string().trim().max(100).optional().or(z.literal('')),
  contactEmail: z.string().trim().email().optional().or(z.literal('')),
  contactPhone: z.string().trim().regex(PHONE_REGEX, 'Contact phone must be 10 digits').optional().or(z.literal('')),
  address: z.string().trim().max(250).optional().or(z.literal('')),
  isActive: z.boolean().optional(),
});

module.exports = {
  createStaffSchema,
  updateStaffSchema,
  updateAccountStatusSchema,
  updateVipStatusSchema,
  verifyCustomerIdSchema,
  updateSettingsSchema,
  createOrganizationSchema,
  updateOrganizationSchema,
};
