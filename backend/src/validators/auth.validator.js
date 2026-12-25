const { z } = require('zod');

const NAME_REGEX = /^[a-zA-Z\s.'-]{2,100}$/;
const PHONE_REGEX = /^\d{10}$/;

const sendOtpSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  name: z.string().trim().max(100).optional().default('Customer'),
});

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .regex(NAME_REGEX, 'Full name must contain only letters, spaces, dots, or hyphens (2–100 chars)'),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Phone number must be exactly 10 digits (no letters or symbols)'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  customerCategory: z.enum(['STUDENT', 'TEACHER', 'PROFESSOR', 'VISITOR']).default('STUDENT'),
  organizationId: z.string().uuid('Invalid organization ID').optional().or(z.literal('')),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit email verification OTP'),
  idProofUrl: z.string().trim().optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .regex(NAME_REGEX, 'Full name must contain only letters, spaces, dots, or hyphens (2–100 chars)'),
  phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Phone number must be exactly 10 digits (no letters or symbols)')
    .optional()
    .or(z.literal('')),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
});

const resetPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  token: z.string().trim().min(4, 'Reset token is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
});

const idProofCategorySchema = z.object({
  customerCategory: z.enum(['STUDENT', 'TEACHER', 'PROFESSOR', 'VISITOR']),
});

module.exports = {
  NAME_REGEX,
  PHONE_REGEX,
  sendOtpSchema,
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  idProofCategorySchema,
};
