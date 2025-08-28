import React, { useState } from 'react';
import LoginForm from '../components/auth/LoginForm';
import RegisterForm from '../components/auth/RegisterForm';

const AuthPage: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 animate-fade-in">
        {/* Header with enhanced styling */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-2xl bg-white shadow-xl mb-6">
            {/* Medical Calendar Icon */}
            <svg width="48" height="48" viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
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
          <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">EasyCall</h1>
          <p className="text-xl text-blue-100 font-light">Intelligent scheduling made simple</p>
          <div className="mt-6 flex items-center justify-center space-x-2">
            <div className="h-1 w-8 bg-white rounded"></div>
            <div className="h-1 w-4 bg-blue-300 rounded"></div>
            <div className="h-1 w-8 bg-white rounded"></div>
          </div>
        </div>
        
        {/* Auth Form Container */}
        <div className="glass rounded-2xl p-8 shadow-2xl">
          {isLogin ? (
            <LoginForm onSwitchToRegister={() => setIsLogin(false)} />
          ) : (
            <RegisterForm onSwitchToLogin={() => setIsLogin(true)} />
          )}
        </div>

        {/* Footer */}
        <div className="text-center">
          <p className="text-sm text-blue-100">
            Streamline your on-call scheduling with AI-powered optimization
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
