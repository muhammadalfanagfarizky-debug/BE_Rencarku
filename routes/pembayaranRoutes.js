const express = require('express');
const router = express.Router();
const pembayaranController = require('../controllers/pembayaranController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const { uploadPembayaran } = require('../middleware/uploadMiddleware');

// GET /api/pembayaran - admin only
router.get('/', authMiddleware, adminMiddleware, pembayaranController.getAllPembayaran);

// GET /api/pembayaran/:id
router.get('/:id', authMiddleware, pembayaranController.getPembayaranById);

// POST /api/pembayaran/upload - pelanggan
router.post('/upload', authMiddleware, uploadPembayaran.single('bukti_pembayaran'), pembayaranController.uploadPembayaran);

// PATCH /api/pembayaran/:id/verify - admin only
router.patch('/:id/verify', authMiddleware, adminMiddleware, pembayaranController.verifyPembayaran);

// PATCH /api/pembayaran/:id/reject - admin only
router.patch('/:id/reject', authMiddleware, adminMiddleware, pembayaranController.rejectPembayaran);

module.exports = router;
