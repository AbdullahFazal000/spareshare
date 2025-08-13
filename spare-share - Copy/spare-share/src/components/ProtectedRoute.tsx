import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  role?: 'donor' | 'ngo' | 'admin';
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, role }) => {
  const { user, loading } = useAuth();

  console.log('ProtectedRoute - User:', user, 'Loading:', loading, 'Required role:', role);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    console.log('No user found, redirecting to login');
    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    console.log(`User role ${user.role} doesn't match required role ${role}, redirecting to home`);
    return <Navigate to="/" replace />;
  }

  if (user.role === 'ngo' && user.isApproved === false) {
    console.log('NGO user not approved, showing pending message');
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md text-center max-w-md">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Account Pending Approval</h2>
          <p className="text-gray-600 mb-4">
            Your NGO account is currently being reviewed by our admin team.
            You'll receive access once approved.
          </p>
          <div className="text-sm text-gray-500">
            <p>Organization: {user.organizationName || 'N/A'}</p>
            <p>Email: {user.email}</p>
          </div>
        </div>
      </div>
    );
  }

  console.log('Access granted to protected route');
  return <>{children}</>;
};

export default ProtectedRoute;