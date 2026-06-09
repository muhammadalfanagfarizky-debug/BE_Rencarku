const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// Semua route dashboard butuh auth + admin
router.use(authMiddleware, adminMiddleware);

// GET /api/dashboard/statistik
router.get('/statistik', dashboardController.getStatistik);

// GET /api/dashboard/reservasi-bulanan
router.get('/reservasi-bulanan', dashboardController.getReservasiBulanan);

// GET /api/dashboard/pendapatan-bulanan
router.get('/pendapatan-bulanan', dashboardController.getPendapatanBulanan);

// GET /api/dashboard/status-reservasi
router.get('/status-reservasi', dashboardController.getStatusReservasi);

// GET /api/dashboard/mobil-terlaris
router.get('/mobil-terlaris', dashboardController.getMobilTerlaris);

module.exports = router;
