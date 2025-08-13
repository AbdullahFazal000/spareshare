import User from '../models/User.js';

// Get all NGOs
export const getNGOs = async (req, res) => {
  try {
    const { status } = req.query;
    
    const filter = { role: 'ngo' };
    if (status === 'pending') {
      filter.isApproved = false;
    } else if (status === 'approved') {
      filter.isApproved = true;
    }
    
    const ngos = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 });
    
    res.json(ngos);
  } catch (error) {
    console.error('Get NGOs error:', error);
    res.status(500).json({ message: 'Failed to get NGOs' });
  }
};

// Approve NGO
export const approveNGO = async (req, res) => {
  try {
    const { id } = req.params;
    
    const ngo = await User.findById(id);
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }
    
    if (ngo.role !== 'ngo') {
      return res.status(400).json({ message: 'User is not an NGO' });
    }
    
    const updatedNGO = await User.findByIdAndUpdate(
      id,
      { isApproved: true },
      { new: true }
    ).select('-password');
    
    res.json({
      message: 'NGO approved successfully',
      ngo: updatedNGO
    });
  } catch (error) {
    console.error('Approve NGO error:', error);
    res.status(500).json({ message: 'Failed to approve NGO' });
  }
};

// Reject NGO
export const rejectNGO = async (req, res) => {
  try {
    const { id } = req.params;
    
    const ngo = await User.findById(id);
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }
    
    if (ngo.role !== 'ngo') {
      return res.status(400).json({ message: 'User is not an NGO' });
    }
    
    // For now, just set isApproved to false
    // In a real app, you might want to delete the account or mark it as rejected
    const updatedNGO = await User.findByIdAndUpdate(
      id,
      { isApproved: false },
      { new: true }
    ).select('-password');
    
    res.json({
      message: 'NGO rejected successfully',
      ngo: updatedNGO
    });
  } catch (error) {
    console.error('Reject NGO error:', error);
    res.status(500).json({ message: 'Failed to reject NGO' });
  }
};