import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import GroupsPage from './pages/GroupsPage';
import GroupDetailPage from './pages/GroupDetailPage';
import ScheduleBoard from './pages/ScheduleBoard';
import RulesPage from './pages/RulesPage';
import PreferencesPage from './pages/PreferencesPage';
import GroupAdminPage from './pages/GroupAdminPage';
import ProfessionalProfilePage from './pages/ProfessionalProfilePage';
import ScheduleDiscoveryPage from './pages/ScheduleDiscoveryPage';
import TimeOffPage from './pages/TimeOffPage';
import UserRolePreferences from './components/UserRolePreferences';
import '../css/app.css';
import './styles.css';

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />
        <Route path="/profile" element={
          <ProtectedRoute>
            <ProfessionalProfilePage />
          </ProtectedRoute>
        } />
        <Route path="/discover" element={
          <ProtectedRoute>
            <ScheduleDiscoveryPage />
          </ProtectedRoute>
        } />
        <Route path="/time-off" element={
          <ProtectedRoute>
            <TimeOffPage />
          </ProtectedRoute>
        } />
        <Route path="/groups" element={
          <ProtectedRoute>
            <GroupsPage />
          </ProtectedRoute>
        } />
        <Route path="/groups/:groupId" element={
          <ProtectedRoute>
            <GroupDetailPage />
          </ProtectedRoute>
        } />
        <Route path="/groups/:groupId/schedule" element={
          <ProtectedRoute>
            <ScheduleBoard />
          </ProtectedRoute>
        } />
        <Route path="/groups/:groupId/rules" element={
          <ProtectedRoute>
            <RulesPage />
          </ProtectedRoute>
        } />
        <Route path="/groups/:groupId/preferences" element={
          <ProtectedRoute>
            <PreferencesPage />
          </ProtectedRoute>
        } />
        <Route path="/groups/:groupId/admin" element={
          <ProtectedRoute>
            <GroupAdminPage />
          </ProtectedRoute>
        } />
        <Route path="/groups/:groupId/role-preferences" element={
          <ProtectedRoute>
            <UserRolePreferences groupId={0} groupName="" />
          </ProtectedRoute>
        } />
      </Routes>
    </AuthProvider>
  </BrowserRouter>
);

createRoot(document.getElementById('root')!).render(<App />);
