const express = require('express');
const paymentController = require('../controllers/payment.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { updatePaymentStatusSchema } = require('../validators/order.validator');

const router = express.Router();

router.use(authenticate, authorize('CASHIER', 'ADMIN'));

router.post('/', paymentController.recordPayment);
router.patch('/:id/status', validate(updatePaymentStatusSchema), paymentController.updatePaymentStatus);

module.exports = router;
