import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

interface LoginFormProps {
  onSwitchToRegister?: () => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onSwitchToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email, password);
    } catch (error: any) {
      setError(error.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="form-group">
          <label htmlFor="email" className="form-label flex items-center">
            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
            </svg>
            Email Address
          </label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-enhanced"
            placeholder="Enter your email"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password" className="form-label flex items-center">
            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Password
          </label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-enhanced"
            placeholder="Enter your password"
            required
          />
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl animate-fade-in">
            <div className="flex items-center">
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          </div>
        )}

        {/* Test Users Quick Login */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-center mb-3">
            <svg className="w-4 h-4 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm font-medium text-blue-800">Quick Login - Test Users</span>
          </div>
          <div className="space-y-2">
            {[
              {
                name: 'Dr. Sarah Grey',
                email: 'sarah.grey@hospital.com',
                role: 'Admin',
                icon: '👩‍⚕️',
                bgColor: 'bg-red-100 hover:bg-red-200 text-red-800',
              },
              {
                name: 'Dr. Derek Shepherd',
                email: 'derek.shepherd@hospital.com', 
                role: 'Member',
                icon: '👨‍⚕️',
                bgColor: 'bg-green-100 hover:bg-green-200 text-green-800',
              },
              {
                name: 'Alex Thompson PA',
                email: 'alex.thompson@hospital.com',
                role: 'Member', 
                icon: '🩺',
                bgColor: 'bg-blue-100 hover:bg-blue-200 text-blue-800',
              },
              {
                name: 'Meredith Johnson NP',
                email: 'meredith.johnson@hospital.com',
                role: 'Member',
                icon: '👩‍⚕️',
                bgColor: 'bg-purple-100 hover:bg-purple-200 text-purple-800',
              },
            ].map((user) => (
              <button
                key={user.email}
                type="button"
                onClick={() => {
                  setEmail(user.email);
                  setPassword('password');
                }}
                className={`w-full text-left p-2 rounded-lg transition-colors ${user.bgColor}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="text-lg mr-2">{user.icon}</span>
                    <div>
                      <div className="text-sm font-medium">{user.name}</div>
                      <div className="text-xs opacity-75">{user.email}</div>
                    </div>
                  </div>
                  <span className="text-xs px-2 py-1 bg-white rounded-full opacity-75">
                    {user.role}
                  </span>
                </div>
              </button>
            ))}
          </div>
          <div className="mt-3 text-xs text-blue-600 text-center">
            Click any user to auto-fill credentials • Password: "password"
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-enhanced w-full flex items-center justify-center"
        >
          {loading ? (
            <>
              <div className="loading-spinner mr-2"></div>
              Signing in...
            </>
          ) : (
            <>
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
              </svg>
              Sign In
            </>
          )}
        </button>

        {onSwitchToRegister && (
          <div className="text-center">
            <p className="text-sm text-gray-600">
              Don't have an account?{' '}
              <button
                type="button"
                onClick={onSwitchToRegister}
                className="text-blue-600 hover:text-blue-500 font-medium transition-colors"
              >
                Create Account
              </button>
            </p>
          </div>
        )}
      </form>
    </div>
  );
};

export default LoginForm;
