import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

interface InvitationDetails {
  id: number;
  email: string;
  name: string;
  group_name: string;
  group_id: number;
  role_in_group: string;
  invited_by: string;
  expires_at: string;
  professional_type: string;
  specialty?: string;
  years_experience?: number;
  supervising_provider: boolean;
}

const InvitationAcceptancePage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [userExisted, setUserExisted] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');

  useEffect(() => {
    if (token) {
      loadInvitation(token);
    }
  }, [token]);

  const loadInvitation = async (invitationToken: string) => {
    try {
      const response = await fetch(`/api/invitations/${invitationToken}`);
      const data = await response.json();

      if (response.ok) {
        setInvitation(data.invitation);
      } else {
        setError(data.message || 'Invalid invitation');
      }
    } catch (error) {
      setError('Failed to load invitation details');
      console.error('Error loading invitation:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password !== passwordConfirmation) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    setAccepting(true);
    setError(null);

    try {
      const response = await fetch(`/api/invitations/${token}/accept`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          password,
          password_confirmation: passwordConfirmation,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setAccepted(true);
        setUserExisted(data.user_existed || false);
      } else {
        setError(data.message || 'Failed to accept invitation');
      }
    } catch (error) {
      setError('An error occurred while accepting the invitation');
      console.error('Error accepting invitation:', error);
    } finally {
      setAccepting(false);
    }
  };

  const getProfessionalTypeLabel = (type: string) => {
    switch (type) {
      case 'md': return 'MD';
      case 'app': return 'APP (NP/PA)';
      case 'rn': return 'RN';
      default: return 'Other';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading invitation...</p>
        </div>
      </div>
    );
  }

  if (error && !invitation) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white shadow rounded-lg p-6">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
              <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h3 className="mt-2 text-sm font-medium text-gray-900">Invalid Invitation</h3>
            <p className="mt-1 text-sm text-gray-500">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (accepted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white shadow rounded-lg p-6">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100">
              <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              {userExisted ? 'Added to Group!' : 'Account Created!'}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {userExisted 
                ? `You have been successfully added to ${invitation?.group_name}. You can now log in to access the system.`
                : `Your account has been created and you've been added to ${invitation?.group_name}. You can now log in with your email and password.`
              }
            </p>
            <div className="mt-5">
              <a
                href="/login"
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                Go to Login
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Accept Invitation
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            You've been invited to join a call schedule group
          </p>
        </div>

        {invitation && (
          <div className="bg-white shadow rounded-lg p-6 space-y-4">
            <div className="border-b border-gray-200 pb-4">
              <h3 className="text-lg font-medium text-gray-900">Invitation Details</h3>
            </div>
            
            <div className="space-y-3 text-sm">
              <div>
                <span className="font-medium text-gray-700">Your Name:</span>
                <span className="ml-2 text-gray-900">{invitation.name}</span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Email:</span>
                <span className="ml-2 text-gray-900">{invitation.email}</span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Group:</span>
                <span className="ml-2 text-gray-900">{invitation.group_name}</span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Role:</span>
                <span className="ml-2 text-gray-900 capitalize">{invitation.role_in_group}</span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Professional Type:</span>
                <span className="ml-2 text-gray-900">{getProfessionalTypeLabel(invitation.professional_type)}</span>
              </div>
              {invitation.specialty && (
                <div>
                  <span className="font-medium text-gray-700">Specialty:</span>
                  <span className="ml-2 text-gray-900">{invitation.specialty}</span>
                </div>
              )}
              <div>
                <span className="font-medium text-gray-700">Invited by:</span>
                <span className="ml-2 text-gray-900">{invitation.invited_by}</span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Expires:</span>
                <span className="ml-2 text-gray-900">{invitation.expires_at}</span>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleAcceptInvitation} className="bg-white shadow rounded-lg p-6 space-y-6">
          <div className="border-b border-gray-200 pb-4">
            <h3 className="text-lg font-medium text-gray-900">Create Your Password</h3>
            <p className="mt-1 text-sm text-gray-500">
              Set a secure password for your account
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter a secure password (min 8 characters)"
              />
            </div>

            <div>
              <label htmlFor="password_confirmation" className="block text-sm font-medium text-gray-700">
                Confirm Password
              </label>
              <input
                id="password_confirmation"
                name="password_confirmation"
                type="password"
                required
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Confirm your password"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={accepting || !password || !passwordConfirmation}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {accepting ? 'Creating Account...' : 'Accept Invitation & Create Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default InvitationAcceptancePage;
