const { z } = require('zod');

const NAME_REGEX = /^[a-zA-Z\s.'-]{2,100}$/;
const PHONE_REGEX = /^\d{10}$/;
const UPI_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/;

const pizzaCustomizationSchema = z.object({
  type: z.literal('PIZZA'),
  sauceId: z.string().trim().min(1, 'Pizza sauce is required').max(60),
  cheeseIds: z.array(z.string().trim().min(1).max(60)).max(15).optional().default([]),
  toppingIds: z.array(z.string().trim().min(1).max(60)).max(25).optional().default([]),
});

const drinkCustomizationSchema = z.object({
  type: z.literal('DRINK'),
  glassSize: z.enum(['REGULAR', 'TALL']).optional().default('REGULAR'),
  sweetness: z.string().trim().max(30).optional().default('Balanced'),
  picks: z
    .array(
      z.object({
        stepKey: z.string().trim().min(1).max(30),
        name: z.string().trim().min(1).max(60),
      })
    )
    .max(10)
    .optional()
    .default([]),
});

const orderItemInputSchema = z.object({
  foodItemId: z.string().uuid('Valid foodItemId is required'),
  quantity: z.coerce.number().int('Quantity must be an integer').min(1, 'Quantity must be at least 1').max(100),
  customization: z.discriminatedUnion('type', [pizzaCustomizationSchema, drinkCustomizationSchema]).optional(),
});

function isValidExpiry(mmYy) {
  const m = String(mmYy || '').trim().match(/^(\d{2})\/(\d{2})$/);
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const expiryEnd = new Date(year, month, 0, 23, 59, 59);
  return expiryEnd >= now;
}

const paymentDetailsSchema = z
  .object({
    upiId: z.string().trim().optional(),
    cardNumber: z.string().trim().optional(),
    cardHolder: z.string().trim().optional(),
    cardExpiry: z.string().trim().optional(),
    cardCvv: z.string().trim().optional(),
    bankName: z.string().trim().optional(),
    razorpayPaymentId: z.string().trim().max(80).optional(),
    razorpayOrderId: z.string().trim().max(80).optional(),
  })
  .optional();

const createOrderSchema = z
  .object({
    customerName: z
      .string()
      .trim()
      .regex(NAME_REGEX, 'Customer name must contain only letters and spaces (2–100 chars)'),
    customerPhone: z
      .string()
      .trim()
      .regex(PHONE_REGEX, 'Phone number must be exactly 10 numeric digits'),
    customerEmail: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
    orderType: z.enum(['NORMAL', 'EXPRESS', 'VIP']).default('NORMAL'),
    paymentMethod: z
      .enum(['CASH_AT_COUNTER', 'UPI', 'DEBIT_CARD', 'CREDIT_CARD', 'NET_BANKING'])
      .default('CASH_AT_COUNTER'),
    paymentDetails: paymentDetailsSchema,
    notes: z.string().trim().max(300).optional().default(''),
    redeemPoints: z.coerce.number().min(0, 'Points cannot be negative').max(100000).optional().default(0),
    idempotencyKey: z.string().trim().max(100).optional(),
    items: z.array(orderItemInputSchema).min(1, 'At least one food item must be selected'),
  })
  .superRefine((data, ctx) => {
    const details = data.paymentDetails || {};
    if (data.paymentMethod === 'UPI') {
      if (!details.upiId || !UPI_REGEX.test(details.upiId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDetails', 'upiId'],
          message: 'Enter a valid UPI ID (e.g., name@okaxis)',
        });
      }
    } else if (data.paymentMethod === 'DEBIT_CARD' || data.paymentMethod === 'CREDIT_CARD') {
      const cleanCard = String(details.cardNumber || '').replace(/\s+/g, '');
      if (!/^\d{16}$/.test(cleanCard)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDetails', 'cardNumber'],
          message: 'Card number must be exactly 16 digits',
        });
      }
      if (!details.cardHolder || !NAME_REGEX.test(details.cardHolder)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDetails', 'cardHolder'],
          message: 'Enter a valid cardholder name (letters only)',
        });
      }
      if (!isValidExpiry(details.cardExpiry)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDetails', 'cardExpiry'],
          message: 'Enter a valid non-expired MM/YY card expiry',
        });
      }
      if (!details.cardCvv || !/^\d{3,4}$/.test(details.cardCvv)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDetails', 'cardCvv'],
          message: 'CVV must be 3 or 4 numeric digits',
        });
      }
    } else if (data.paymentMethod === 'NET_BANKING') {
      if (!details.bankName || details.bankName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDetails', 'bankName'],
          message: 'Please select your Net Banking bank',
        });
      }
    }
  });

const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'PREPARING', 'READY', 'COMPLETED']),
  note: z.string().trim().max(250).optional().default(''),
});

const updateOrderPrioritySchema = z.object({
  orderType: z.enum(['VIP', 'EXPRESS', 'NORMAL']),
  note: z.string().trim().max(250).optional().default(''),
});

const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3, 'Please provide a cancellation reason').max(250),
});

const updatePaymentStatusSchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'REFUNDED', 'CANCELLED']),
  method: z.enum(['CASH_AT_COUNTER', 'UPI', 'DEBIT_CARD', 'CREDIT_CARD', 'NET_BANKING']).optional(),
});

module.exports = {
  createOrderSchema,
  updateOrderStatusSchema,
  updateOrderPrioritySchema,
  cancelOrderSchema,
  updatePaymentStatusSchema,
};
