import express from 'express';
import { protect, authorize, approvedNGO } from '../middleware/auth.js';
import {
  createDonation,
  getDonations,
  getUserDonations,
  updateDonation,
  deleteDonation,
  claimDonation,
  getNearbyDonations,
  getAvailableDonations
} from '../controllers/donations.js';

const router = express.Router();

// Public routes (for approved NGOs)
router.get('/nearby', protect, authorize('ngo'), approvedNGO, getNearbyDonations);
router.get('/available', protect, authorize('ngo'), approvedNGO, getAvailableDonations);

// Protected routes
router.post('/', protect, authorize('donor'), createDonation);
router.get('/', protect, getDonations);
router.get('/user', protect, getUserDonations);
router.put('/:id', protect, updateDonation);
router.delete('/:id', protect, deleteDonation);
router.post('/:id/claim', protect, authorize('ngo'), approvedNGO, claimDonation);

export default router;