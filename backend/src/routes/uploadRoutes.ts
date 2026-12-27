import { Router } from 'express';
import multer from 'multer';
import { env } from '../config/env';
import { requireAdminUploadToken } from '../middleware/adminAuth';
import { AppError } from '../middleware/errorHandler';
import * as ctrl from '../controllers/uploadController';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.UPLOAD_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const isCsv =
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.originalname.toLowerCase().endsWith('.csv');
    if (isCsv) {
      cb(null, true);
    } else {
      cb(new AppError(400, 'INVALID_FILE_TYPE', 'Only .csv files are allowed'));
    }
  },
});

router.post('/csv', requireAdminUploadToken, upload.single('csvFile'), ctrl.uploadCsv);

export default router;
