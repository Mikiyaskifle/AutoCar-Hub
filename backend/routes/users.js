import express from 'express';
import { User } from '../models/User.js';
import { authenticateAdmin } from '../middleware/auth.js';

const router = express.Router();

// Admin routes for user management
router.get('/', authenticateAdmin, async (req, res) => {
    try {
        const users = await User.findAll();
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching users', error: error.message });
    }
});

export default router;