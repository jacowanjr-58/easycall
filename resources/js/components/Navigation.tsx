import React from 'react';
import { useAuth } from '../contexts/AuthContext';

interface NavigationProps {
  showUserInfo?: boolean;
  currentPage?: string;
}

const Navigation: React.FC<NavigationProps> = ({ showUserInfo = true, currentPage }) => {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <header className="header-enhanced">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-6">
          <div className="flex items-center">
            <div className="flex items-center">
              {/* Medical Calendar Icon */}
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mr-3 shadow-lg">
                <svg width="32" height="32" viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
                  {/* Calendar body (white/light gray) */}
                  <rect x="20" y="40" width="135" height="115" rx="12" fill="#f8f9fa"/>
                  
                  {/* Calendar top section (blue) */}
                  <rect x="20" y="25" width="135" height="35" rx="12" fill="#5ba3d4"/>
                  <rect x="20" y="45" width="135" height="15" fill="#5ba3d4"/>
                  
                  {/* Calendar binding rings (darker blue) */}
                  <ellipse cx="50" cy="35" rx="6" ry="12" fill="#4a8bb8"/>
                  <ellipse cx="130" cy="35" rx="6" ry="12" fill="#4a8bb8"/>
                  
                  {/* Medical cross (red) */}
                  <rect x="75" y="90" width="30" height="8" rx="4" fill="#dc3545"/>
                  <rect x="86" y="79" width="8" height="30" rx="4" fill="#dc3545"/>
                  
                  {/* Calendar grid lines (subtle) */}
                  <line x1="30" y1="75" x2="145" y2="75" stroke="#dee2e6" strokeWidth="1"/>
                  <line x1="30" y1="95" x2="145" y2="95" stroke="#dee2e6" strokeWidth="1"/>
                  <line x1="30" y1="115" x2="145" y2="115" stroke="#dee2e6" strokeWidth="1"/>
                  <line x1="30" y1="135" x2="145" y2="135" stroke="#dee2e6" strokeWidth="1"/>
                  
                  <line x1="55" y1="65" x2="55" y2="145" stroke="#dee2e6" strokeWidth="1"/>
                  <line x1="80" y1="65" x2="80" y2="145" stroke="#dee2e6" strokeWidth="1"/>
                  <line x1="105" y1="65" x2="105" y2="145" stroke="#dee2e6" strokeWidth="1"/>
                  <line x1="130" y1="65" x2="130" y2="145" stroke="#dee2e6" strokeWidth="1"/>
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">EasyCall</h1>
                <p className="text-sm text-gray-500">Medical Scheduling Made Simple</p>
              </div>
            </div>
          </div>
          
          {showUserInfo && user && (
            <div className="flex items-center space-x-4">
              <div className="hidden md:flex items-center space-x-3">
                <div className="status-online"></div>
                <span className="text-gray-700">Welcome back, <span className="font-semibold">{user?.name}</span></span>
              </div>
              <button
                onClick={handleLogout}
                className="btn-danger-enhanced"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navigation;
