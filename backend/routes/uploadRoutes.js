const express = require('express');
const multer = require('multer');
const env = require('../config/env');
const { requireAdminUploadToken } = require('../middleware/adminAuth');
const { AppError } = require('../middleware/errorHandler');
const ctrl = require('../controllers/uploadController');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.UPLOAD_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const isCsv = file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.originalname.toLowerCase().endsWith('.csv');
    if (isCsv) {
      cb(null, true);
    } else {
      cb(new AppError(400, 'INVALID_FILE_TYPE', 'Only .csv files are allowed'), false);
    }
  },
});

router.post('/csv', requireAdminUploadToken, upload.single('csvFile'), ctrl.uploadCsv);

module.exports = router;
