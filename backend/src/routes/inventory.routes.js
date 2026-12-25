const express = require('express');
const controller = require('../controllers/inventory.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createInventorySchema,
  updateInventorySchema,
  adjustStockSchema,
} = require('../validators/inventory.validator');

const router = express.Router();

router.get(
  '/',
  authenticate,
  authorize('ADMIN', 'KITCHEN_STAFF'),
  controller.getInventory
);

router.get(
  '/analytics',
  authenticate,
  authorize('ADMIN'),
  controller.getInventoryAnalytics
);

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(createInventorySchema),
  controller.createInventoryItem
);

router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(updateInventorySchema),
  controller.updateInventoryItem
);

router.post(
  '/:id/adjust',
  authenticate,
  authorize('ADMIN', 'KITCHEN_STAFF'),
  validate(adjustStockSchema),
  controller.adjustInventoryStock
);

module.exports = router;
