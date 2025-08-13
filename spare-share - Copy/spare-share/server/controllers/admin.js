import User from '../models/User.js';
import Donation from '../models/Donation.js';

// Get dashboard statistics
export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalDonors,
      totalNGOs,
      pendingNGOs,
      approvedNGOs,
      totalDonations,
      availableDonations,
      claimedDonations,
      completedDonations
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'donor' }),
      User.countDocuments({ role: 'ngo' }),
      User.countDocuments({ role: 'ngo', isApproved: false }),
      User.countDocuments({ role: 'ngo', isApproved: true }),
      Donation.countDocuments(),
      Donation.countDocuments({ status: 'available' }),
      Donation.countDocuments({ status: 'claimed' }),
      Donation.countDocuments({ status: 'completed' })
    ]);
    
    // Get recent donations
    const recentDonations = await Donation.find()
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);
    
    // Get pending NGOs
    const pendingNGOsList = await User.find({ role: 'ngo', isApproved: false })
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(5);
    
    res.json({
      stats: {
        totalUsers,
        totalDonors,
        totalNGOs,
        pendingNGOs,
        approvedNGOs,
        totalDonations,
        availableDonations,
        claimedDonations,
        completedDonations
      },
      recentDonations,
      pendingNGOsList
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ message: 'Failed to get dashboard stats' });
  }
};