const express = require('express');
const adminController = require('../controllers/admin.controller');
const analyticsController = require('../controllers/analytics.controller');
const dsaController = require('../controllers/dsa.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createStaffSchema,
  updateStaffSchema,
  updateAccountStatusSchema,
  updateVipStatusSchema,
  verifyCustomerIdSchema,
  updateSettingsSchema,
} = require('../validators/admin.validator');

const router = express.Router();

// Customers management (Admin & Kitchen can manage VIP/priority access)
router.get('/customers', authenticate, authorize('ADMIN', 'CASHIER', 'KITCHEN_STAFF'), adminController.getCustomers);
router.get('/customers/:id', authenticate, authorize('ADMIN', 'CASHIER', 'KITCHEN_STAFF'), adminController.getCustomerById);
router.patch('/customers/:id/status', authenticate, authorize('ADMIN'), validate(updateAccountStatusSchema), adminController.updateCustomerStatus);
router.patch('/customers/:id/vip', authenticate, authorize('ADMIN', 'KITCHEN_STAFF'), validate(updateVipStatusSchema), adminController.updateCustomerVip);
router.patch('/customers/:id/verify-id', authenticate, authorize('ADMIN'), validate(verifyCustomerIdSchema), adminController.verifyCustomerId);

// Staff management (ADMIN)
router.get('/staff', authenticate, authorize('ADMIN'), adminController.getStaff);
router.post('/staff', authenticate, authorize('ADMIN'), validate(createStaffSchema), adminController.createStaff);
router.put('/staff/:id', authenticate, authorize('ADMIN'), validate(updateStaffSchema), adminController.updateStaff);

// System Settings (GET public for GST & offers; PUT strictly ADMIN)
router.get('/settings', adminController.getSettings);
router.put('/settings', authenticate, authorize('ADMIN'), validate(updateSettingsSchema), adminController.updateSettings);

// Audit Logs (ADMIN)
router.get('/audit-logs', authenticate, authorize('ADMIN'), adminController.getAuditLogs);

// Analytics & Reports (ADMIN)
router.get('/analytics/dashboard', authenticate, authorize('ADMIN'), analyticsController.getDashboardAnalytics);
router.get('/analytics/sales', authenticate, authorize('ADMIN'), analyticsController.getSalesAnalytics);
router.get('/analytics/products', authenticate, authorize('ADMIN'), analyticsController.getProductAnalytics);
router.get('/analytics/categories', authenticate, authorize('ADMIN'), analyticsController.getCategoryAndStatusAnalytics);

router.get('/reports/summary', authenticate, authorize('ADMIN'), analyticsController.getExecutiveSummaryReport);
router.get('/reports/sales', authenticate, authorize('ADMIN'), analyticsController.getSalesReport);
router.get('/reports/orders', authenticate, authorize('ADMIN'), analyticsController.getOrdersReport);
router.get('/reports/products', authenticate, authorize('ADMIN'), analyticsController.getProductsReport);

// Data Structures & Algorithms Lab API (preserved for academic/API verification)
router.get('/dsa/overview', authenticate, authorize('ADMIN'), dsaController.overview);
router.get('/dsa/bst/search/:orderNumber', authenticate, authorize('ADMIN'), dsaController.bstSearch);
router.get('/dsa/graph/traverse', authenticate, authorize('ADMIN'), dsaController.graphTraverse);
router.get('/dsa/graph/shortest-path', authenticate, authorize('ADMIN'), dsaController.graphShortestPath);
router.get('/dsa/search-sort', authenticate, authorize('ADMIN'), dsaController.runSearchSortDemo);
router.post('/dsa/undo', authenticate, authorize('ADMIN'), dsaController.undoLastAction);

module.exports = router;
