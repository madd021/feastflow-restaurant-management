const express = require('express');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { uploadIdProof } = require('../middleware/upload');
const {
  sendOtpSchema,
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  idProofCategorySchema,
} = require('../validators/auth.validator');

const router = express.Router();

router.get('/organizations', authController.getPublicOrganizations);
router.post('/send-otp', validate(sendOtpSchema), authController.sendOtp);
router.post('/register', uploadIdProof.single('idProof'), validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);
router.put('/profile', authenticate, validate(updateProfileSchema), authController.updateProfile);
router.post('/id-proof', authenticate, uploadIdProof.single('idProof'), validate(idProofCategorySchema), authController.uploadMyIdProof);
router.post('/change-password', authenticate, validate(changePasswordSchema), authController.changePassword);
router.post('/forgot-password', validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);

module.exports = router;
