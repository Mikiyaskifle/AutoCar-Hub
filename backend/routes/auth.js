import express from 'express';
import { registerUser, loginUser, loginAdmin, getProfile, createAdmin } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/admin/login', loginAdmin);

// Temporary route to create admin - REMOVE IN PRODUCTION
router.post('/create-admin', createAdmin);

// Protected routes
router.get('/profile', authenticateToken, getProfile);

export default router;