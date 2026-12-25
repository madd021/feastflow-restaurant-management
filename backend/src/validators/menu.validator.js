const { z } = require('zod');

const createFoodItemSchema = z.object({
  name: z.string().trim().min(2, 'Food name must be at least 2 characters').max(120),
  description: z.string().trim().max(500).optional().default(''),
  price: z.coerce.number().positive('Price must be greater than zero').max(50000),
  categoryId: z.string().uuid('Valid category ID is required'),
  stationId: z.string().uuid('Valid preparation station ID is required'),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  isAvailable: z.coerce.boolean().optional().default(true),
  isVegetarian: z.coerce.boolean().optional().default(true),
  isFeatured: z.coerce.boolean().optional().default(false),
});

const updateFoodItemSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  price: z.coerce.number().positive('Price must be greater than zero').max(50000).optional(),
  categoryId: z.string().uuid().optional(),
  stationId: z.string().uuid().optional(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  isAvailable: z.coerce.boolean().optional(),
  isVegetarian: z.coerce.boolean().optional(),
  isFeatured: z.coerce.boolean().optional(),
});

const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(250).optional().default(''),
  displayOrder: z.coerce.number().int().min(0).optional().default(0),
});

module.exports = {
  createFoodItemSchema,
  updateFoodItemSchema,
  createCategorySchema,
};
