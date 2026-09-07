/**
 * src/middleware/upload.middleware.js
 *
 * WHY Multer?
 *   HTTP file uploads use multipart/form-data encoding — the browser splits
 *   the request into parts. Multer parses that encoding and makes files available
 *   as req.file (single) or req.files (multiple).
 *
 * STORAGE ABSTRACTION PHILOSOPHY:
 *   Multer writes to local disk in development. In production the storage.service.js
 *   uploads to S3. We keep these concerns separate:
 *     - Multer = receive and temporarily store the file
 *     - storageService = persist the file to its final location
 *
 * SECURITY:
 *   - fileFilter: only JPEG/PNG/WebP allowed — rejects executables, scripts etc.
 *   - limits.fileSize: 5 MB cap — prevents DoS via giant uploads
 */
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const ApiError = require('../utils/ApiError');

// Temp disk storage — files land in src/uploads/tmp before storageService moves them
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads/tmp'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new ApiError(400, 'Only JPEG, PNG, and WebP images are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

module.exports = { upload };
