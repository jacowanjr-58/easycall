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
      </Routes>
    </AuthProvider>
  </BrowserRouter>
);

createRoot(document.getElementById('app')!).render(<App />);
