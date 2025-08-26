import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ScheduleBoard from './pages/ScheduleBoard';
import RulesPage from './pages/RulesPage';
import './styles.css';

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Navigate to="/groups/1/schedule" />} />
      <Route path="/groups/:groupId/schedule" element={<ScheduleBoard />} />
      <Route path="/groups/:groupId/rules" element={<RulesPage />} />
    </Routes>
  </BrowserRouter>
);

createRoot(document.getElementById('app')!).render(<App />);
