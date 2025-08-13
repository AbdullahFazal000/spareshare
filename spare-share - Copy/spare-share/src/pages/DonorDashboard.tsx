import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { toast } from '../components/ui/Toaster';
import axios from 'axios';
import { Plus, Edit, Trash2, Package, Clock, CheckCircle, Heart } from 'lucide-react';

interface Donation {
  _id: string;
  title: string;
  description: string;
  type: 'food' | 'clothes' | 'books';
  quantity: number;
  unit: string;
  status: 'available' | 'claimed' | 'completed';
  urgency: 'low' | 'medium' | 'high';
  location: string;
  expiryDate?: string;
  createdAt: string;
  claimedBy?: {
    name: string;
    email: string;
    organizationName: string;
  };
}

const DonorDashboard = () => {
  const { user } = useAuth();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    available: 0,
    claimed: 0,
    completed: 0
  });

  useEffect(() => {
    fetchDonations();
  }, []);

  const fetchDonations = async () => {
    try {
      const response = await axios.get('/donations/user', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setDonations(response.data);
      
      // Calculate stats
      const total = response.data.length;
      const available = response.data.filter((d: Donation) => d.status === 'available').length;
      const claimed = response.data.filter((d: Donation) => d.status === 'claimed').length;
      const completed = response.data.filter((d: Donation) => d.status === 'completed').length;
      
      setStats({ total, available, claimed, completed });
    } catch (error) {
      toast.error('Failed to fetch donations');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDonation = async (id: string) => {
    if (!confirm('Are you sure you want to delete this donation?')) return;

    try {
      await axios.delete(`/donations/${id}`);
      toast.success('Donation deleted successfully');
      fetchDonations();
    } catch (error) {
      toast.error('Failed to delete donation');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-100 text-green-800';
      case 'claimed':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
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
        <h1 className="text-3xl font-bold text-gray-800">Donor Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome back, {user?.name}!</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Donations</p>
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
            </div>
            <Package className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Available</p>
              <p className="text-2xl font-bold text-green-600">{stats.available}</p>
            </div>
            <Heart className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Claimed</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.claimed}</p>
            </div>
            <Clock className="w-8 h-8 text-yellow-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-blue-600">{stats.completed}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-blue-600" />
          </div>
        </div>
      </div>

      {/* Action Button */}
      <div className="mb-8">
        <Link
          to="/create-donation"
          className="inline-flex items-center bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5 mr-2" />
          Create New Donation
        </Link>
      </div>

      {/* Donations List */}
      <div className="bg-white rounded-lg shadow-lg">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">Your Donations</h2>
        </div>
        <div className="p-6">
          {donations.length === 0 ? (
            <div className="text-center py-8">
              <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No donations yet. Create your first donation!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {donations.map((donation) => (
                <div
                  key={donation._id}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="text-2xl">{getTypeIcon(donation.type)}</span>
                        <h3 className="text-lg font-semibold text-gray-800">{donation.title}</h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(donation.status)}`}>
                          {donation.status.charAt(0).toUpperCase() + donation.status.slice(1)}
                        </span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getUrgencyColor(donation.urgency)}`}>
                          {donation.urgency.charAt(0).toUpperCase() + donation.urgency.slice(1)} Priority
                        </span>
                      </div>
                      <p className="text-gray-600 mb-2">{donation.description}</p>
                      <div className="text-sm text-gray-500 space-y-1">
                        <p>Quantity: {donation.quantity} {donation.unit}</p>
                        <p>Location: {donation.location}</p>
                        {donation.expiryDate && (
                          <p>Expires: {new Date(donation.expiryDate).toLocaleDateString()}</p>
                        )}
                        <p>Created: {new Date(donation.createdAt).toLocaleDateString()}</p>
                        {donation.claimedBy && (
                          <p className="text-blue-600">
                            Claimed by: {donation.claimedBy.organizationName || donation.claimedBy.name}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleDeleteDonation(donation._id)}
                        className="text-red-600 hover:text-red-800 p-2"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DonorDashboard;