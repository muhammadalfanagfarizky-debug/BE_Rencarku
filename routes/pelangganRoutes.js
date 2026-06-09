const express = require('express');
const router = express.Router();
const pelangganController = require('../controllers/pelangganController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// Semua route perlu auth + admin
router.use(authMiddleware, adminMiddleware);

// GET /api/pelanggan
router.get('/', pelangganController.getAllPelanggan);

// GET /api/pelanggan/:id
router.get('/:id', pelangganController.getPelangganById);

// PUT /api/pelanggan/:id
router.put('/:id', pelangganController.updatePelanggan);

// DELETE /api/pelanggan/:id
router.delete('/:id', pelangganController.deletePelanggan);

module.exports = router;
