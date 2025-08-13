import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { toast } from '../components/ui/Toaster';
import axios from 'axios';
import { Users, Building, Package, Clock, CheckCircle, XCircle, Eye, UserCheck, UserX } from 'lucide-react';

interface DashboardStats {
  totalUsers: number;
  totalDonors: number;
  totalNGOs: number;
  pendingNGOs: number;
  approvedNGOs: number;
  totalDonations: number;
  availableDonations: number;
  claimedDonations: number;
  completedDonations: number;
}

interface NGO {
  _id: string;
  name: string;
  email: string;
  phone: string;
  organizationName: string;
  registrationNumber: string;
  address: string;
  isApproved: boolean;
  createdAt: string;
}

interface Donation {
  _id: string;
  title: string;
  type: string;
  status: string;
  createdBy: {
    name: string;
    email: string;
  };
  createdAt: string;
}

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalDonors: 0,
    totalNGOs: 0,
    pendingNGOs: 0,
    approvedNGOs: 0,
    totalDonations: 0,
    availableDonations: 0,
    claimedDonations: 0,
    completedDonations: 0
  });
  const [pendingNGOs, setPendingNGOs] = useState<NGO[]>([]);
  const [recentDonations, setRecentDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('/admin/dashboard');
      setStats(response.data.stats);
      setPendingNGOs(response.data.pendingNGOsList);
      setRecentDonations(response.data.recentDonations);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      toast.error('Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveNGO = async (ngoId: string) => {
    try {
      await axios.put(`/ngos/${ngoId}/approve`);
      toast.success('NGO approved successfully!');
      fetchDashboardData();
    } catch (error) {
      toast.error('Failed to approve NGO');
    }
  };

  const handleRejectNGO = async (ngoId: string) => {
    if (!confirm('Are you sure you want to reject this NGO?')) return;

    try {
      await axios.put(`/ngos/${ngoId}/reject`);
      toast.success('NGO rejected successfully!');
      fetchDashboardData();
    } catch (error) {
      toast.error('Failed to reject NGO');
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
        <h1 className="text-3xl font-bold text-gray-800">Admin Dashboard</h1>
        <p className="text-gray-600 mt-2">Manage users, NGOs, and donations</p>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow-lg mb-8">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'dashboard'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('ngos')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'ngos'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              NGO Approvals ({stats.pendingNGOs})
            </button>
          </nav>
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Users</p>
                  <p className="text-2xl font-bold text-blue-600">{stats.totalUsers}</p>
                </div>
                <Users className="w-8 h-8 text-blue-600" />
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Donors</p>
                  <p className="text-2xl font-bold text-green-600">{stats.totalDonors}</p>
                </div>
                <Users className="w-8 h-8 text-green-600" />
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Approved NGOs</p>
                  <p className="text-2xl font-bold text-purple-600">{stats.approvedNGOs}</p>
                </div>
                <Building className="w-8 h-8 text-purple-600" />
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pending NGOs</p>
                  <p className="text-2xl font-bold text-orange-600">{stats.pendingNGOs}</p>
                </div>
                <Clock className="w-8 h-8 text-orange-600" />
              </div>
            </div>
          </div>

          {/* Donation Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Donations</p>
                  <p className="text-2xl font-bold text-gray-800">{stats.totalDonations}</p>
                </div>
                <Package className="w-8 h-8 text-gray-600" />
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Available</p>
                  <p className="text-2xl font-bold text-green-600">{stats.availableDonations}</p>
                </div>
                <Package className="w-8 h-8 text-green-600" />
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Claimed</p>
                  <p className="text-2xl font-bold text-yellow-600">{stats.claimedDonations}</p>
                </div>
                <Clock className="w-8 h-8 text-yellow-600" />
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Completed</p>
                  <p className="text-2xl font-bold text-blue-600">{stats.completedDonations}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-blue-600" />
              </div>
            </div>
          </div>

          {/* Recent Donations */}
          <div className="bg-white rounded-lg shadow-lg">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-800">Recent Donations</h2>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {recentDonations.map((donation) => (
                  <div key={donation._id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <Package className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-800">{donation.title}</h3>
                        <p className="text-sm text-gray-600">
                          by {donation.createdBy.name} • {new Date(donation.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        donation.status === 'available'
                          ? 'bg-green-100 text-green-800'
                          : donation.status === 'claimed'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {donation.status}
                      </span>
                      <span className="text-xs text-gray-500 capitalize">{donation.type}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'ngos' && (
        <div className="bg-white rounded-lg shadow-lg">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-800">Pending NGO Approvals</h2>
          </div>
          <div className="p-6">
            {pendingNGOs.length === 0 ? (
              <div className="text-center py-8">
                <Building className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No pending NGO approvals</p>
              </div>
            ) : (
              <div className="space-y-6">
                {pendingNGOs.map((ngo) => (
                  <div key={ngo._id} className="border border-gray-200 rounded-lg p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-800 mb-2">
                          {ngo.organizationName}
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                          <div>
                            <p><strong>Contact Person:</strong> {ngo.name}</p>
                            <p><strong>Email:</strong> {ngo.email}</p>
                            <p><strong>Phone:</strong> {ngo.phone}</p>
                          </div>
                          <div>
                            <p><strong>Registration Number:</strong> {ngo.registrationNumber}</p>
                            <p><strong>Address:</strong> {ngo.address}</p>
                            <p><strong>Applied:</strong> {new Date(ngo.createdAt).toLocaleDateString()}</p>
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-2 ml-4">
                        <button
                          onClick={() => handleApproveNGO(ngo._id)}
                          className="flex items-center space-x-1 bg-green-600 text-white px-3 py-2 rounded-lg hover:bg-green-700 transition-colors"
                        >
                          <UserCheck className="w-4 h-4" />
                          <span>Approve</span>
                        </button>
                        <button
                          onClick={() => handleRejectNGO(ngo._id)}
                          className="flex items-center space-x-1 bg-red-600 text-white px-3 py-2 rounded-lg hover:bg-red-700 transition-colors"
                        >
                          <UserX className="w-4 h-4" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;