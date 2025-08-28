import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Navigation from '../components/Navigation';
import axios from 'axios';

interface Group {
  id: number;
  name: string;
  user_role: 'admin' | 'member' | 'readonly';
}

interface Role {
  id: number;
  name: string;
}

interface RolePreferenceData {
  role_id: number;
  role_name: string;
  preferences: any;
  has_preferences: boolean;
}

interface PreferencesApiResponse {
  group_id: number;
  group_name: string;
  general_preferences: any;
  role_preferences: RolePreferenceData[];
}

const RoleSpecificPreferencesPage: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  // State Management
  const [group, setGroup] = useState<Group | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [rolePreferences, setRolePreferences] = useState<RolePreferenceData[]>([]);
  const [generalPreferences, setGeneralPreferences] = useState<any>({});
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'general' | 'role_specific'>('overview');
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Fetch data on component mount
  useEffect(() => {
    if (groupId && user) {
      fetchGroupAndPreferences();
    }
  }, [groupId, user]);

  const fetchGroupAndPreferences = async () => {
    try {
      setError(null);
      setLoading(true);

      // Fetch group details and roles
      const [groupResponse, preferencesResponse] = await Promise.all([
        axios.get(`/api/groups/${groupId}`),
        axios.get(`/api/groups/${groupId}/preferences`)
      ]);

      setGroup(groupResponse.data.group);
      
      const prefsData: PreferencesApiResponse = preferencesResponse.data;
      setGeneralPreferences(prefsData.general_preferences);
      setRolePreferences(prefsData.role_preferences);
      
      // Set first role as selected by default
      if (prefsData.role_preferences.length > 0) {
        setSelectedRoleId(prefsData.role_preferences[0].role_id);
      }

    } catch (error: any) {
      console.error('Error fetching preferences:', error);
      setError(error.response?.data?.message || 'Failed to load preferences');
    } finally {
      setLoading(false);
    }
  };

  const saveRolePreferences = async (roleId: number | null, preferences: any) => {
    try {
      setSaving(true);
      setError(null);

      await axios.post(`/api/groups/${groupId}/preferences`, {
        role_id: roleId,
        preferences: preferences
      });

      setSuccessMessage(roleId ? 'Role preferences saved successfully!' : 'General preferences saved successfully!');
      
      // Refresh data
      await fetchGroupAndPreferences();

    } catch (error: any) {
      console.error('Error saving preferences:', error);
      setError(error.response?.data?.message || 'Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  const getCurrentRolePreferences = () => {
    if (selectedRoleId === null) return generalPreferences;
    
    const roleData = rolePreferences.find(rp => rp.role_id === selectedRoleId);
    return roleData?.preferences || getDefaultRolePreferences();
  };

  const getDefaultRolePreferences = () => {
    return {
      contact_methods: [],
      willing_to_serve: true,
      availability_hours: {
        all_day: true,
        start_time: '07:00',
        end_time: '19:00',
      },
      escalation_rules: {
        max_response_time_minutes: 15,
        escalate_after_attempts: 2,
        preferred_escalation_method: 'phone',
      },
      special_instructions: '',
      workload_preference: 100,
      max_consecutive_days: 3,
      min_hours_between_shifts: 12,
      preferred_shift_length: 24,
      avoid_weekends: false,
      avoid_holidays: true,
      ideal_shifts_per_month: 16,
      preferred_days_of_week: [1, 2, 3, 4, 5],
      willing_to_work_weekends: true,
      willing_to_work_holidays: false,
      ai_optimization_enabled: true,
      notification_preferences: {
        schedule_changes: true,
        assignment_reminders: true,
        conflict_alerts: true,
      },
    };
  };

  const updateCurrentRolePreferences = (updates: any) => {
    const currentPrefs = getCurrentRolePreferences();
    const newPrefs = { ...currentPrefs, ...updates };
    
    if (selectedRoleId === null) {
      setGeneralPreferences(newPrefs);
    } else {
      setRolePreferences(prev => 
        prev.map(rp => 
          rp.role_id === selectedRoleId 
            ? { ...rp, preferences: newPrefs, has_preferences: true }
            : rp
        )
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation showUserInfo={true} currentPage="preferences" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <div className="loading-spinner-enhanced w-8 h-8 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading your preferences...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation showUserInfo={true} currentPage="preferences" />

      {/* Page Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <button
              onClick={() => navigate(`/groups/${groupId}`)}
              className="mr-4 p-2 rounded-lg hover:bg-white/10 transition-colors"
            >
              <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="flex items-center">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl flex items-center justify-center mr-4">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Role-Specific Preferences</h1>
                <p className="text-gray-600">{group?.name}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Notifications */}
      {(error || successMessage) && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl animate-fade-in">
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error}
              </div>
            </div>
          )}
          
          {successMessage && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl animate-fade-in">
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                {successMessage}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="card-enhanced">
          
          {/* Overview Section */}
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Preference Setup Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              
              {/* General Preferences Card */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center mb-3">
                  <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <h3 className="font-medium text-blue-900">General Preferences</h3>
                </div>
                <p className="text-sm text-blue-700 mb-3">Default settings applied to all roles</p>
                <button
                  onClick={() => {
                    setSelectedRoleId(null);
                    setActiveTab('general');
                  }}
                  className="btn-enhanced text-sm"
                >
                  Configure General Settings
                </button>
              </div>

              {/* Role-Specific Cards */}
              {rolePreferences.map((roleData) => (
                <div key={roleData.role_id} className={`border rounded-lg p-4 ${
                  roleData.has_preferences 
                    ? 'bg-green-50 border-green-200' 
                    : 'bg-yellow-50 border-yellow-200'
                }`}>
                  <div className="flex items-center mb-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center mr-3 ${
                      roleData.has_preferences 
                        ? 'bg-green-600' 
                        : 'bg-yellow-600'
                    }`}>
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <h3 className={`font-medium ${
                      roleData.has_preferences ? 'text-green-900' : 'text-yellow-900'
                    }`}>
                      {roleData.role_name}
                    </h3>
                  </div>
                  <p className={`text-sm mb-3 ${
                    roleData.has_preferences ? 'text-green-700' : 'text-yellow-700'
                  }`}>
                    {roleData.has_preferences ? 'Preferences configured' : 'Needs configuration'}
                  </p>
                  <button
                    onClick={() => {
                      setSelectedRoleId(roleData.role_id);
                      setActiveTab('role_specific');
                    }}
                    className={`btn-enhanced text-sm ${
                      roleData.has_preferences 
                        ? 'bg-green-600 hover:bg-green-700' 
                        : 'bg-yellow-600 hover:bg-yellow-700'
                    }`}
                  >
                    {roleData.has_preferences ? 'Edit Preferences' : 'Set Up Preferences'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Preference Configuration Section */}
          {(activeTab === 'general' || activeTab === 'role_specific') && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">
                  {selectedRoleId === null 
                    ? 'General Preferences' 
                    : `${rolePreferences.find(rp => rp.role_id === selectedRoleId)?.role_name} Role Preferences`
                  }
                </h2>
                <button
                  onClick={() => saveRolePreferences(selectedRoleId, getCurrentRolePreferences())}
                  disabled={saving}
                  className="btn-enhanced disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <div className="loading-spinner-enhanced mr-2 w-4 h-4"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Save Preferences
                    </>
                  )}
                </button>
              </div>

              {/* Preference Form would go here */}
              <div className="text-center py-8 bg-gray-50 rounded-lg">
                <p className="text-gray-600">
                  Preference configuration form will be implemented here based on the role selected.
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  Currently configuring: {selectedRoleId === null ? 'General Preferences' : rolePreferences.find(rp => rp.role_id === selectedRoleId)?.role_name}
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default RoleSpecificPreferencesPage;
