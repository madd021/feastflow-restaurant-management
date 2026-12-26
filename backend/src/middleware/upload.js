const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { AppError } = require('../utils/errors');

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const uploadDir = isServerless ? path.join('/tmp', 'uploads') : path.join(__dirname, '../../uploads');
const idProofDir = path.join(uploadDir, 'id-proofs');
try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  if (!fs.existsSync(idProofDir)) {
    fs.mkdirSync(idProofDir, { recursive: true });
  }
} catch {
  // Read-only environment fallback (uploads handled safely on demand)
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `food_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, safeName);
  },
});

const idProofStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, idProofDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `idproof_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, safeName);
  },
});

const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
const ALLOWED_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.svg'];

const PROOF_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const PROOF_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'];

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_MIMES.includes(file.mimetype) && ALLOWED_EXTS.includes(ext)) {
    cb(null, true);
  } else {
    cb(new AppError('Only JPG, PNG, WEBP, and SVG image files are allowed.', 400, 'INVALID_FILE_TYPE'), false);
  }
};

const proofFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (PROOF_MIMES.includes(file.mimetype) && PROOF_EXTS.includes(ext)) {
    cb(null, true);
  } else {
    cb(new AppError('ID Proof must be JPG, PNG, WEBP, or PDF (max 5MB).', 400, 'INVALID_FILE_TYPE'), false);
  }
};

const uploadFoodImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3 MB limit
});

const uploadIdProof = multer({
  storage: idProofStorage,
  fileFilter: proofFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
});

module.exports = { uploadFoodImage, uploadIdProof };
