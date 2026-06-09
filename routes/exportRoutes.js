const express = require('express');
const router = express.Router();
const exportController = require('../controllers/exportController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// Semua route export butuh auth + admin
router.use(authMiddleware, adminMiddleware);

// GET /api/export/excel
router.get('/excel', exportController.exportExcel);

// GET /api/export/pdf
router.get('/pdf', exportController.exportPDF);

module.exports = router;
