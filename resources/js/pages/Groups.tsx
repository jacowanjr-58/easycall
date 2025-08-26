import React from 'react';
import { AuthProvider } from '../contexts/AuthContext';
import ProtectedRoute from '../components/ProtectedRoute';
import GroupsPage from '../pages/GroupsPage';

interface GroupsProps {
  auth?: {
    user?: any;
  };
}

const Groups: React.FC<GroupsProps> = ({ auth }) => {
  return (
    <AuthProvider initialUser={auth?.user}>
      <ProtectedRoute>
        <GroupsPage />
      </ProtectedRoute>
    </AuthProvider>
  );
};

export default Groups;
