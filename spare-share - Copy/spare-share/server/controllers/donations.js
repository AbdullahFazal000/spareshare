import Donation from '../models/Donation.js';
import User from '../models/User.js';

// Create donation
export const createDonation = async (req, res) => {
  try {
    const donationData = {
      ...req.body,
      createdBy: req.user.id
    };
    
    const donation = await Donation.create(donationData);
    
    // Update user's total donations
    await User.findByIdAndUpdate(req.user.id, {
      $inc: { totalDonations: 1 }
    });
    
    res.status(201).json({
      message: 'Donation created successfully',
      donation
    });
  } catch (error) {
    console.error('Create donation error:', error);
    res.status(500).json({ message: 'Failed to create donation' });
  }
};

// Get all donations (for admin)
export const getDonations = async (req, res) => {
  try {
    const { type, status, urgency, page = 1, limit = 10 } = req.query;
    
    const filter = {};
    if (type) filter.type = type;
    if (status) filter.status = status;
    if (urgency) filter.urgency = urgency;
    
    const donations = await Donation.find(filter)
      .populate('createdBy', 'name email phone')
      .populate('claimedBy', 'name email phone organizationName')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Donation.countDocuments(filter);
    
    res.json({
      donations,
      total,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Get donations error:', error);
    res.status(500).json({ message: 'Failed to get donations' });
  }
};

// Get user's donations
export const getUserDonations = async (req, res) => {
  try {
    const donations = await Donation.find({ createdBy: req.user.id })
      .populate('claimedBy', 'name email phone organizationName')
      .sort({ createdAt: -1 });
    
    res.json(donations);
  } catch (error) {
    console.error('Get user donations error:', error);
    res.status(500).json({ message: 'Failed to get user donations' });
  }
};

// Update donation
export const updateDonation = async (req, res) => {
  try {
    const { id } = req.params;
    
    const donation = await Donation.findById(id);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }
    
    // Check ownership
    if (donation.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this donation' });
    }
    
    const updatedDonation = await Donation.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email phone');
    
    res.json({
      message: 'Donation updated successfully',
      donation: updatedDonation
    });
  } catch (error) {
    console.error('Update donation error:', error);
    res.status(500).json({ message: 'Failed to update donation' });
  }
};

// Delete donation
export const deleteDonation = async (req, res) => {
  try {
    const { id } = req.params;
    
    const donation = await Donation.findById(id);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }
    
    // Check ownership
    if (donation.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this donation' });
    }
    
    await Donation.findByIdAndDelete(id);
    
    res.json({ message: 'Donation deleted successfully' });
  } catch (error) {
    console.error('Delete donation error:', error);
    res.status(500).json({ message: 'Failed to delete donation' });
  }
};

// Claim donation (NGO only)
export const claimDonation = async (req, res) => {
  try {
    const { id } = req.params;
    
    const donation = await Donation.findById(id);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }
    
    if (donation.status !== 'available') {
      return res.status(400).json({ message: 'Donation is not available' });
    }
    
    const updatedDonation = await Donation.findByIdAndUpdate(
      id,
      {
        claimedBy: req.user.id,
        status: 'claimed'
      },
      { new: true }
    ).populate('createdBy', 'name email phone');
    
    // Update NGO's total received
    await User.findByIdAndUpdate(req.user.id, {
      $inc: { totalReceived: 1 }
    });
    
    res.json({
      message: 'Donation claimed successfully',
      donation: updatedDonation
    });
  } catch (error) {
    console.error('Claim donation error:', error);
    res.status(500).json({ message: 'Failed to claim donation' });
  }
};

// Get nearby donations (for NGOs)
export const getNearbyDonations = async (req, res) => {
  try {
    const { lat, lng, radius = 10, type, urgency } = req.query;

    console.log('getNearbyDonations called with params:', { lat, lng, radius, type, urgency });

    if (!lat || !lng) {
      return res.status(400).json({
        message: 'Latitude and longitude are required',
        received: { lat, lng }
      });
    }

    // Validate coordinates
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const searchRadius = parseFloat(radius);

    if (isNaN(latitude) || isNaN(longitude) || isNaN(searchRadius)) {
      return res.status(400).json({
        message: 'Invalid coordinates or radius',
        received: { lat, lng, radius }
      });
    }

    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return res.status(400).json({
        message: 'Coordinates out of valid range',
        received: { latitude, longitude }
      });
    }

    // Build filter for available donations
    const filter = {
      status: 'available'
    };

    if (type) filter.type = type;
    if (urgency) filter.urgency = urgency;

    console.log('Base filter:', filter);

    let donations;

    try {
      // Try geospatial query first
      const geoFilter = {
        ...filter,
        coordinates: {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [longitude, latitude]
            },
            $maxDistance: searchRadius * 1000 // Convert km to meters
          }
        }
      };

      console.log('Attempting geospatial query with filter:', JSON.stringify(geoFilter, null, 2));

      donations = await Donation.find(geoFilter)
        .populate('createdBy', 'name email phone')
        .sort({ createdAt: -1 })
        .limit(100); // Limit results for performance

      console.log(`Geospatial query successful, found ${donations.length} donations`);

    } catch (geoError) {
      console.warn('Geospatial query failed, falling back to basic query:', geoError.message);

      // Fallback to basic query without geospatial filtering
      donations = await Donation.find(filter)
        .populate('createdBy', 'name email phone')
        .sort({ createdAt: -1 })
        .limit(100);

      console.log(`Fallback query successful, found ${donations.length} donations`);
    }

    // If no donations found, provide helpful message
    if (donations.length === 0) {
      console.log('No donations found with current filters');
      return res.json({
        donations: [],
        message: 'No donations found in your area',
        searchParams: { latitude, longitude, radius: searchRadius, type, urgency }
      });
    }

    console.log(`Returning ${donations.length} donations`);
    res.json(donations);

  } catch (error) {
    console.error('Get nearby donations error:', error);

    // Provide more specific error messages
    if (error.name === 'CastError') {
      return res.status(400).json({
        message: 'Invalid data format in request',
        error: error.message
      });
    }

    if (error.message.includes('2dsphere')) {
      return res.status(500).json({
        message: 'Geospatial index not available. Please contact administrator.',
        error: 'Database configuration issue'
      });
    }

    res.status(500).json({
      message: 'Failed to get nearby donations',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Get all available donations (for NGOs - fallback route)
export const getAvailableDonations = async (req, res) => {
  try {
    const { type, urgency, page = 1, limit = 50 } = req.query;

    console.log('getAvailableDonations called with params:', { type, urgency, page, limit });

    const filter = {
      status: 'available'
    };

    if (type) filter.type = type;
    if (urgency) filter.urgency = urgency;

    console.log('Filter for available donations:', filter);

    const donations = await Donation.find(filter)
      .populate('createdBy', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Donation.countDocuments(filter);

    console.log(`Found ${donations.length} available donations (total: ${total})`);

    res.json({
      donations,
      total,
      pages: Math.ceil(total / limit),
      currentPage: parseInt(page)
    });

  } catch (error) {
    console.error('Get available donations error:', error);
    res.status(500).json({
      message: 'Failed to get available donations',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};