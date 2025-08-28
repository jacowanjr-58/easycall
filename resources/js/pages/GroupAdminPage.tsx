import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Navigation from '../components/Navigation';
import GroupRoleManagement from '../components/GroupRoleManagement';
import AdminPreferenceManagement from '../components/AdminPreferenceManagement';
import PairingRuleManagement from '../components/PairingRuleManagement';

interface Group {
  id: number;
  name: string;
  user_role: string;
}

const GroupAdminPage: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const { user } = useAuth();
  const [group, setGroup] = useState<Group | null>(null);
  const [activeTab, setActiveTab] = useState<'roles' | 'preferences' | 'pairing'>('roles');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadGroup();
  }, [groupId]);

  const loadGroup = async () => {
    if (!groupId) return;

    try {
      setLoading(true);
      const response = await fetch(`/api/groups/${groupId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load group');
      }

      const data = await response.json();
      setGroup(data.group);

      // Check if user is admin
      if (data.group.user_role !== 'admin') {
        setError('Admin access required');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load group');
    } finally {
      setLoading(false);
    }
  };

  const handleRoleUpdated = () => {
    // Refresh data when roles are updated
    // This could trigger a refresh in the preference management component
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error || !group) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="bg-red-50 border border-red-200 rounded-md p-4">
            <p className="text-sm text-red-600">{error || 'Group not found'}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Administration: {group.name}
            </h1>
            <p className="text-gray-600 mt-2">
              Manage roles and user preferences for your group
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('roles')}
                className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'roles'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Role Management
              </button>
              <button
                onClick={() => setActiveTab('preferences')}
                className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'preferences'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                User Preferences
              </button>
              <button
                onClick={() => setActiveTab('pairing')}
                className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'pairing'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                APP-MD Pairing
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="mt-6">
            {activeTab === 'roles' && (
              <GroupRoleManagement
                groupId={group.id}
                groupName={group.name}
                onRoleUpdated={handleRoleUpdated}
              />
            )}
            
            {activeTab === 'preferences' && (
              <AdminPreferenceManagement
                groupId={group.id}
                groupName={group.name}
              />
            )}

            {activeTab === 'pairing' && (
              <PairingRuleManagement
                groupId={group.id}
                groupName={group.name}
                onRulesUpdated={handleRoleUpdated}
              />
            )}
          </div>

          {/* Help Section */}
          <div className="bg-blue-50 border border-blue-200 rounded-md p-6 mt-8">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800">
                  Administration Tips
                </h3>
                <div className="mt-2 text-sm text-blue-700">
                  <ul className="list-disc list-inside space-y-1">
                    <li>
                      <strong>Role Management:</strong> Create custom roles for your schedules. 
                      Users can opt out of roles they don't want to serve in.
                    </li>
                    <li>
                      <strong>User Preferences:</strong> View and edit all user preferences. 
                      Green indicates users willing to serve, red shows opted-out users.
                    </li>
                    <li>
                      <strong>APP-MD Pairing:</strong> Configure roles that require supervision 
                      pairing (e.g., APPs in Assistant Call role paired with MDs).
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GroupAdminPage;
