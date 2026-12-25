const express = require('express');
const menuController = require('../controllers/menu.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { uploadFoodImage } = require('../middleware/upload');
const {
  createFoodItemSchema,
  updateFoodItemSchema,
  createCategorySchema,
} = require('../validators/menu.validator');

const router = express.Router();

router.get('/', menuController.getMenu);
router.get('/categories', menuController.getCategories);
router.post('/categories', authenticate, authorize('ADMIN'), validate(createCategorySchema), menuController.createCategory);
router.get('/stations', menuController.getStations);
router.get('/:id', menuController.getMenuItemById);

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  uploadFoodImage.single('image'),
  validate(createFoodItemSchema),
  menuController.createMenuItem
);

router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  uploadFoodImage.single('image'),
  validate(updateFoodItemSchema),
  menuController.updateMenuItem
);

router.delete('/:id', authenticate, authorize('ADMIN'), menuController.deleteMenuItem);

module.exports = router;
