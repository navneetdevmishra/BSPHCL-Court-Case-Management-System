import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ORDERS_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/orders');

fs.mkdirSync(ORDERS_UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, ORDERS_UPLOAD_DIR);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.pdf';
    const base = path
      .basename(file.originalname || 'court-order', ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 64);
    cb(null, `${Date.now()}-${base}${ext}`);
  },
});

function pdfFileFilter(_req, file, cb) {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname || '').toLowerCase() === '.pdf';
  if (!isPdfMime && !isPdfExt) {
    const err = new Error('Only PDF files (.pdf) are permitted for court order uploads.');
    err.statusCode = 400;
    return cb(err);
  }
  cb(null, true);
}

export const uploadPdfMiddleware = multer({
  storage,
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
});
