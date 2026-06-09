const express = require('express');
const router = express.Router();
const reservasiController = require('../controllers/reservasiController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const pelangganMiddleware = require('../middleware/pelangganMiddleware');

// GET /api/reservasi - admin: semua, pelanggan: milik sendiri
router.get('/', authMiddleware, (req, res, next) => {
  if (req.user.role === 'admin') {
    return reservasiController.getAllReservasi(req, res, next);
  }
  return reservasiController.getMyReservasi(req, res, next);
});

// GET /api/reservasi/:id
router.get('/:id', authMiddleware, reservasiController.getReservasiById);

// POST /api/reservasi - pelanggan only
router.post('/', authMiddleware, pelangganMiddleware, reservasiController.createReservasi);

// PATCH /api/reservasi/:id/cancel - admin atau pelanggan (pemilik)
router.patch('/:id/cancel', authMiddleware, reservasiController.cancelReservasi);

// PATCH /api/reservasi/:id/confirm - admin only
router.patch('/:id/confirm', authMiddleware, adminMiddleware, reservasiController.confirmReservasi);

// PATCH /api/reservasi/:id/complete - admin only
router.patch('/:id/complete', authMiddleware, adminMiddleware, reservasiController.completeReservasi);

module.exports = router;
