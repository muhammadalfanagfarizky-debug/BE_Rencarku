const express = require('express');
const multer = require('multer');
const router = express.Router();
const mobilController = require('../controllers/mobilController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const { uploadMobil } = require('../middleware/uploadMiddleware');

// Helper: wrap multer agar error bisa ditangkap
const uploadSingle = (req, res, next) => {
  uploadMobil.single('foto_mobil')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ message: `Upload error: ${err.message}` });
    } else if (err) {
      return res.status(400).json({ message: err.message });
    }
    next();
  });
};

// GET /api/mobil - public
router.get('/', mobilController.getAllMobil);

// GET /api/mobil/:id - public
router.get('/:id', mobilController.getMobilById);

// POST /api/mobil - admin only
router.post('/', authMiddleware, adminMiddleware, uploadSingle, mobilController.createMobil);

// PUT /api/mobil/:id - admin only
router.put('/:id', authMiddleware, adminMiddleware, uploadSingle, mobilController.updateMobil);

// DELETE /api/mobil/:id - admin only
router.delete('/:id', authMiddleware, adminMiddleware, mobilController.deleteMobil);

module.exports = router;
