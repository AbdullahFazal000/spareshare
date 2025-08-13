import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { getNGOs, approveNGO, rejectNGO } from '../controllers/ngos.js';

const router = express.Router();

router.get('/', protect, authorize('admin'), getNGOs);
router.put('/:id/approve', protect, authorize('admin'), approveNGO);
router.put('/:id/reject', protect, authorize('admin'), rejectNGO);

export default router;