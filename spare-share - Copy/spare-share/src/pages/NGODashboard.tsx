import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { toast } from '../components/ui/Toaster';
import axios from 'axios';
import { Search, Filter, MapPin, Clock, Package, Heart, User, Phone, Mail } from 'lucide-react';

interface Donation {
  _id: string;
  title: string;
  description: string;
  type: 'food' | 'clothes' | 'books';
  quantity: number;
  unit: string;
  condition: 'new' | 'good' | 'fair';
  status: 'available' | 'claimed' | 'completed';
  urgency: 'low' | 'medium' | 'high';
  location: string;
  expiryDate?: string;
  createdAt: string;
  createdBy: {
    _id: string;
    name: string;
    email: string;
    phone: string;
  };
  pickupInstructions?: string;
}

const NGODashboard = () => {
  const { user } = useAuth();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [filteredDonations, setFilteredDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    type: '',
    urgency: '',
    search: ''
  });

  useEffect(() => {
    fetchDonations();
  }, []);

  useEffect(() => {
    filterDonations();
  }, [donations, filters]);

  const fetchDonations = async () => {
    try {
      setLoading(true);
      console.log('Fetching all available donations...');

      // Fetch all available donations without location constraints
      const response = await axios.get('/donations/available', {
        params: {
          limit: 100 // Get more donations
        },
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      console.log('Available donations response:', response.data);

      // Handle both response formats
      const donationsData = response.data.donations || response.data;
      setDonations(donationsData);

      if (donationsData.length === 0) {
        toast.info('No donations available at the moment. New donations will appear here when posted.');
      } else {
        console.log(`Successfully loaded ${donationsData.length} donations`);
      }

    } catch (error: any) {
      console.error('Fetch donations error:', error);

      if (error.response?.status === 401) {
        toast.error('Please log in again');
      } else if (error.response?.status === 403) {
        toast.error('Your NGO account needs approval to view donations');
      } else if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error('Failed to fetch donations. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const filterDonations = () => {
    let filtered = [...donations];

    if (filters.type) {
      filtered = filtered.filter(donation => donation.type === filters.type);
    }

    if (filters.urgency) {
      filtered = filtered.filter(donation => donation.urgency === filters.urgency);
    }

    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(donation =>
        donation.title.toLowerCase().includes(searchTerm) ||
        donation.description.toLowerCase().includes(searchTerm) ||
        donation.location.toLowerCase().includes(searchTerm)
      );
    }

    setFilteredDonations(filtered);
  };

  const handleClaimDonation = async (donationId: string) => {
    if (!confirm('Are you sure you want to claim this donation?')) return;

    try {
      await axios.post(`/donations/${donationId}/claim`);
      toast.success('Donation claimed successfully!');
      fetchDonations();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to claim donation');
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'food':
        return '🍽️';
      case 'clothes':
        return '👕';
      case 'books':
        return '📚';
      default:
        return '📦';
    }
  };

  const isExpiringSoon = (expiryDate: string) => {
    if (!expiryDate) return false;
    const expiry = new Date(expiryDate);
    const now = new Date();
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 2 && diffDays >= 0;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">NGO Dashboard</h1>
        <p className="text-gray-600 mt-2">Find and claim donations in your area</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Search className="w-4 h-4 inline mr-1" />
              Search
            </label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder="Search donations..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Filter className="w-4 h-4 inline mr-1" />
              Type
            </label>
            <select
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Types</option>
              <option value="food">Food</option>
              <option value="clothes">Clothes</option>
              <option value="books">Books</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Priority
            </label>
            <select
              value={filters.urgency}
              onChange={(e) => handleFilterChange('urgency', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={() => setFilters({ type: '', urgency: '', search: '' })}
              className="w-full px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Available Donations</p>
              <p className="text-2xl font-bold text-blue-600">{filteredDonations.length}</p>
            </div>
            <Package className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">High Priority</p>
              <p className="text-2xl font-bold text-red-600">
                {filteredDonations.filter(d => d.urgency === 'high').length}
              </p>
            </div>
            <Clock className="w-8 h-8 text-red-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Your Claims</p>
              <p className="text-2xl font-bold text-green-600">{user?.totalReceived || 0}</p>
            </div>
            <Heart className="w-8 h-8 text-green-600" />
          </div>
        </div>
      </div>

      {/* Donations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDonations.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No donations found matching your criteria</p>
          </div>
        ) : (
          filteredDonations.map((donation) => (
            <div key={donation._id} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <span className="text-3xl">{getTypeIcon(donation.type)}</span>
                    <div>
                      <h3 className="font-semibold text-gray-800">{donation.title}</h3>
                      <p className="text-sm text-gray-600">{donation.quantity} {donation.unit}</p>
                    </div>
                  </div>
                  <div className="flex flex-col space-y-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getUrgencyColor(donation.urgency)}`}>
                      {donation.urgency.charAt(0).toUpperCase() + donation.urgency.slice(1)}
                    </span>
                    {donation.expiryDate && isExpiringSoon(donation.expiryDate) && (
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
                        Expires Soon
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-gray-700 mb-4">{donation.description}</p>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <MapPin className="w-4 h-4 mr-2" />
                    {donation.location}
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Clock className="w-4 h-4 mr-2" />
                    Posted {new Date(donation.createdAt).toLocaleDateString()}
                  </div>
                  {donation.expiryDate && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Package className="w-4 h-4 mr-2" />
                      Expires {new Date(donation.expiryDate).toLocaleDateString()}
                    </div>
                  )}
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-medium text-gray-800 mb-2">Donor Information</h4>
                  <div className="space-y-1">
                    <div className="flex items-center text-sm text-gray-600">
                      <User className="w-4 h-4 mr-2" />
                      {donation.createdBy.name}
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Mail className="w-4 h-4 mr-2" />
                      {donation.createdBy.email}
                    </div>
                    {donation.createdBy.phone && (
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone className="w-4 h-4 mr-2" />
                        {donation.createdBy.phone}
                      </div>
                    )}
                  </div>
                </div>

                {donation.pickupInstructions && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-700">
                      <strong>Pickup Instructions:</strong> {donation.pickupInstructions}
                    </p>
                  </div>
                )}

                <button
                  onClick={() => handleClaimDonation(donation._id)}
                  className="w-full mt-4 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Claim Donation
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NGODashboard;