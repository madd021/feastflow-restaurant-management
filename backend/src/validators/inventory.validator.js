const { z } = require('zod');

const createInventorySchema = z.object({
  name: z.string().trim().min(2, 'Ingredient name must be at least 2 characters').max(120),
  sku: z.string().trim().min(2, 'SKU must be at least 2 characters').max(40).toUpperCase(),
  category: z.string().trim().min(2).max(60).optional().default('Ingredients'),
  unit: z.string().trim().min(1).max(20).optional().default('kg'),
  currentStock: z.coerce.number().min(0, 'Stock cannot be negative'),
  minStock: z.coerce.number().min(0, 'Min stock cannot be negative').optional().default(10),
  maxStock: z.coerce.number().positive('Max stock must be positive').optional().default(100),
  unitCost: z.coerce.number().min(0, 'Unit cost cannot be negative').optional().default(0),
  supplierName: z.string().trim().max(120).optional().nullable(),
  expiryDate: z.string().optional().nullable(),
});

const updateInventorySchema = createInventorySchema.partial().extend({
  isActive: z.boolean().optional(),
});

const adjustStockSchema = z.object({
  type: z.enum(['RESTOCK', 'CONSUME', 'ADJUSTMENT', 'WASTAGE']),
  quantity: z.coerce.number().refine((v) => !Number.isNaN(v) && v !== 0, {
    message: 'Quantity must be non-zero',
  }),
  note: z.string().trim().max(250).optional().nullable(),
});

module.exports = {
  createInventorySchema,
  updateInventorySchema,
  adjustStockSchema,
};
