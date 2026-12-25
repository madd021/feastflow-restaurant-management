const express = require('express');
const orderController = require('../controllers/order.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createOrderSchema,
  updateOrderStatusSchema,
  updateOrderPrioritySchema,
  cancelOrderSchema,
} = require('../validators/order.validator');

const router = express.Router();

// Sign-in required for all order & tax bill operations
router.use(authenticate);

router.post('/', authorize('CUSTOMER', 'CASHIER', 'ADMIN'), validate(createOrderSchema), orderController.createOrder);
router.get('/', orderController.getOrders);
router.get('/:id/bill', orderController.downloadOrderBillPdf);
router.post('/:id/email-bill', orderController.emailOrderBill);
router.get('/:id', orderController.getOrderById);
router.patch('/:id/status', authorize('KITCHEN_STAFF', 'ADMIN'), validate(updateOrderStatusSchema), orderController.updateOrderStatus);
router.patch('/:id/priority', authorize('KITCHEN_STAFF', 'ADMIN'), validate(updateOrderPrioritySchema), orderController.updateOrderPriority);
router.post('/:id/cancel', authorize('CUSTOMER', 'CASHIER', 'ADMIN'), validate(cancelOrderSchema), orderController.cancelOrder);

module.exports = router;
