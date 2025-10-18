import express from 'express';
import { 
    createMessage, 
    getAllMessages, 
    getUserMessages, 
    updateMessageStatus 
} from '../controllers/messageController.js';
import { authenticateToken, authenticateAdmin } from '../middleware/auth.js';

const router = express.Router();

// User routes
router.post('/', authenticateToken, createMessage);
router.get('/my-messages', authenticateToken, getUserMessages);

// Admin routes
router.get('/all', authenticateAdmin, getAllMessages);
router.put('/:messageId/status', authenticateAdmin, updateMessageStatus);

export default router;