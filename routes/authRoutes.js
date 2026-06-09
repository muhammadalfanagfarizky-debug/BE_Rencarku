const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

// POST /api/auth/register
router.post('/register', authController.register);

// POST /api/auth/login
router.post('/login', authController.login);

// POST /api/auth/logout (protected)
router.post('/logout', authMiddleware, authController.logout);

// GET /api/auth/profile (protected)
router.get('/profile', authMiddleware, authController.getProfile);

// PUT /api/auth/profile (protected)
router.put('/profile', authMiddleware, authController.updateProfile);

// PUT /api/auth/change-password (protected)
router.put('/change-password', authMiddleware, authController.changePassword);

module.exports = router;
