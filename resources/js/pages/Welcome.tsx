import React from 'react';
import { AuthProvider } from '../contexts/AuthContext';
import ProtectedRoute from '../components/ProtectedRoute';
import Dashboard from '../pages/Dashboard';

interface WelcomeProps {
  auth?: {
    user?: any;
  };
}

const Welcome: React.FC<WelcomeProps> = ({ auth }) => {
  return (
    <AuthProvider initialUser={auth?.user}>
      <ProtectedRoute>
        <Dashboard />
      </ProtectedRoute>
    </AuthProvider>
  );
};

export default Welcome;
