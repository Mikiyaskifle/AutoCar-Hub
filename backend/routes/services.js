import express from 'express';
import { 
    calculatePrice, 
    bookService, 
    getUserServices, 
    getAllServices, 
    getServicesByType,
    updateServiceStatus 
} from '../controllers/serviceController.js';
import { authenticateToken, authenticateAdmin } from '../middleware/auth.js';

const router = express.Router();

// Public route
router.post('/calculate-price', calculatePrice);

// User protected routes
router.post('/book', authenticateToken, bookService);
router.get('/my-services', authenticateToken, getUserServices);

// Admin protected routes
router.get('/all', authenticateAdmin, getAllServices);
router.get('/type/:type', authenticateAdmin, getServicesByType);
router.put('/:serviceId/status', authenticateAdmin, updateServiceStatus);

export default router;