import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { getDashboardStats } from '../controllers/admin.js';

const router = express.Router();

router.get('/dashboard', protect, authorize('admin'), getDashboardStats);

export default router;