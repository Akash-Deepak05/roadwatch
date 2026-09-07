/**
 * src/services/storage.service.js
 *
 * ABSTRACTION PATTERN:
 * The application never calls `fs.rename` or `s3.upload` directly in controllers.
 * Instead, all storage operations go through this service.
 *
 * WHY? Swapping from local disk to AWS S3 for production requires changing
 * only THIS file — no changes to controllers, routes, or middleware.
 *
 * CURRENT IMPLEMENTATION: local disk (development)
 * PRODUCTION PATH: uncomment the S3 implementation below and set AWS env vars
 *
 * The service returns a URL string that is stored in the database.
 * In development:  /uploads/incidents/<filename>  (served by Express static)
 * In production:   https://<bucket>.s3.<region>.amazonaws.com/<filename>
 */
const fs   = require('fs');
const path = require('path');

const UPLOAD_DIR = path.join(__dirname, '../uploads');
const INCIDENTS_DIR = path.join(UPLOAD_DIR, 'incidents');
const INSPECTIONS_DIR = path.join(UPLOAD_DIR, 'inspections');

// Ensure directories exist at startup
[UPLOAD_DIR, INCIDENTS_DIR, INSPECTIONS_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

/**
 * Move a temp file to its permanent location and return its public URL.
 *
 * @param {object} file      multer file object (req.file)
 * @param {string} category  'incidents' | 'inspections'
 * @returns {string}         Public URL path
 */
const uploadFile = async (file, category = 'incidents') => {
  const destDir  = category === 'inspections' ? INSPECTIONS_DIR : INCIDENTS_DIR;
  const destPath = path.join(destDir, file.filename);

  // Move from tmp → permanent location
  fs.renameSync(file.path, destPath);

  // Return the URL that will be stored in the DB and served to the frontend
  return `/uploads/${category}/${file.filename}`;
};

/**
 * Delete a stored file by its URL path.
 *
 * @param {string} fileUrl  e.g. '/uploads/incidents/uuid.jpg'
 */
const deleteFile = async (fileUrl) => {
  if (!fileUrl) return;
  try {
    const filePath = path.join(__dirname, '..', fileUrl);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    // Log but don't throw — a missing file shouldn't break a delete operation
    console.warn(`Could not delete file ${fileUrl}:`, err.message);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PRODUCTION: AWS S3 implementation (commented out — requires aws-sdk v3)
// ─────────────────────────────────────────────────────────────────────────────
// const { S3Client, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
//
// const s3 = new S3Client({ region: process.env.AWS_REGION });
// const BUCKET = process.env.AWS_S3_BUCKET;
//
// const uploadFile = async (file, category = 'incidents') => {
//   const key = `${category}/${file.filename}`;
//   await s3.send(new PutObjectCommand({
//     Bucket: BUCKET,
//     Key: key,
//     Body: fs.createReadStream(file.path),
//     ContentType: file.mimetype,
//   }));
//   fs.unlinkSync(file.path); // clean up tmp file
//   return `https://${BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
// };
//
// const deleteFile = async (fileUrl) => {
//   const key = fileUrl.split('.amazonaws.com/')[1];
//   await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
// };
// ─────────────────────────────────────────────────────────────────────────────

module.exports = { uploadFile, deleteFile };
