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
  preferences: UserPreferences;
  has_preferences: boolean;
}

interface TimeSlot {
  day: number; // 0-6 (Sunday-Saturday)
  startTime: string; // HH:mm format
  endTime: string; // HH:mm format
}

interface ContactMethod {
  type: 'phone' | 'text' | 'pager' | 'other';
  value: string; // Phone number, pager number, etc.
  description?: string; // For 'other' type
  is_primary: boolean;
}

interface CallRolePreference {
  role: 'primary_call' | 'assistant_call' | 'backup_call';
  willing_to_serve: boolean;
  contact_methods: ContactMethod[];
  availability_hours: {
    start_time: string; // HH:mm
    end_time: string; // HH:mm
    all_day: boolean;
  };
  escalation_rules: {
    max_response_time_minutes: number;
    escalate_after_attempts: number;
    preferred_escalation_method: 'phone' | 'text' | 'pager' | 'other';
  };
  special_instructions: string;
}

interface UserPreferences {
  id?: number;
  user_id: number;
  group_id: number;
  workload_preference: number; // 0-200 scale
  max_consecutive_days: number;
  min_hours_between_shifts: number;
  preferred_shift_length: number;
  avoid_weekends: boolean;
  avoid_holidays: boolean;
  availability_constraints: TimeSlot[];
  ai_optimization_enabled: boolean;
  ai_learning_consent: boolean;
  notification_preferences: {
    schedule_changes: boolean;
    assignment_reminders: boolean;
    conflict_alerts: boolean;
  };
  custom_notes: string;
  // New medical-specific scheduling preferences
  ideal_shifts_per_month: number;
  preferred_days_of_week: number[]; // Array of day numbers (0-6)
  maximum_consecutive_days: number;
  minimum_days_off_between_stretches: number;
  prefer_day_shifts: boolean;
  prefer_night_shifts: boolean;
  willing_to_work_weekends: boolean;
  willing_to_work_holidays: boolean;
  monthly_weekend_limit: number; // Max weekend shifts per month
  call_schedule_preference: 'primary' | 'backup' | 'no_call';
  // Contact and call role preferences
  contact_methods: ContactMethod[];
  call_role_preferences: CallRolePreference[];
}

interface ScheduleMatchAnalysis {
  current_month_shifts: number;
  ideal_shifts_per_month: number;
  preferred_days_matched: number;
  preferred_days_total: number;
  max_consecutive_violations: number;
  weekend_shifts_assigned: number;
  weekend_shifts_limit: number;
  overall_match_percentage: number;
  recommendations: string[];
}

const defaultPreferences: Omit<UserPreferences, 'id' | 'user_id' | 'group_id'> = {
  workload_preference: 100,
  max_consecutive_days: 3,
  min_hours_between_shifts: 12,
  preferred_shift_length: 8,
  avoid_weekends: false,
  avoid_holidays: true,
  availability_constraints: [],
  ai_optimization_enabled: true,
  ai_learning_consent: false,
  notification_preferences: {
    schedule_changes: true,
    assignment_reminders: true,
    conflict_alerts: true,
  },
  custom_notes: '',
  // Medical-specific scheduling defaults
  ideal_shifts_per_month: 16, // Roughly 4 shifts per week
  preferred_days_of_week: [1, 2, 3, 4, 5], // Monday-Friday
  maximum_consecutive_days: 5,
  minimum_days_off_between_stretches: 2,
  prefer_day_shifts: true,
  prefer_night_shifts: false,
  willing_to_work_weekends: true,
  willing_to_work_holidays: false,
  monthly_weekend_limit: 6, // Max 6 weekend shifts per month
  call_schedule_preference: 'primary',
  // Contact and call role defaults
  contact_methods: [],
  call_role_preferences: [],
};

const daysOfWeek = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

const PreferencesPage: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  
  const [group, setGroup] = useState<Group | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [scheduleAnalysis, setScheduleAnalysis] = useState<ScheduleMatchAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'scheduling' | 'contact_call' | 'availability' | 'ai' | 'notifications' | 'analysis'>('general');

  useEffect(() => {
    if (groupId && user) {
      fetchGroupAndPreferences();
    }
  }, [groupId, user]);

  const fetchGroupAndPreferences = async () => {
    try {
      setError(null);
      
      // Fetch group details
      const groupResponse = await axios.get(`/api/groups/${groupId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setGroup(groupResponse.data.group);

      // Fetch user preferences for this group
      try {
        const preferencesResponse = await axios.get(`/api/groups/${groupId}/preferences`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setPreferences(preferencesResponse.data.preferences);
      } catch (prefError: any) {
        // If no preferences exist, create default ones
        if (prefError.response?.status === 404 && user) {
          const newPreferences: UserPreferences = {
            ...defaultPreferences,
            user_id: user.id,
            group_id: parseInt(groupId!)
          };
          setPreferences(newPreferences);
        } else {
          throw prefError;
        }
      }
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to load preferences');
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePreferences = async () => {
    if (!preferences) return;
    
    try {
      setSaving(true);
      setError(null);
      
      await axios.post(`/api/groups/${groupId}/preferences`, preferences, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setSuccessMessage('Preferences saved successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
      
      // Fetch updated schedule analysis after saving preferences
      fetchScheduleAnalysis();
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  const fetchScheduleAnalysis = async () => {
    if (!preferences) return;
    
    try {
      const response = await axios.get(`/api/groups/${groupId}/schedule-analysis`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setScheduleAnalysis(response.data.analysis);
    } catch (error: any) {
      console.error('Failed to fetch schedule analysis:', error);
      // Mock data for development
      setScheduleAnalysis({
        current_month_shifts: 14,
        ideal_shifts_per_month: preferences.ideal_shifts_per_month,
        preferred_days_matched: 8,
        preferred_days_total: 10,
        max_consecutive_violations: 1,
        weekend_shifts_assigned: 4,
        weekend_shifts_limit: preferences.monthly_weekend_limit,
        overall_match_percentage: 78,
        recommendations: [
          'Consider adding 2 more shifts to reach your ideal monthly target',
          'Good alignment with preferred days of the week',
          'One violation of maximum consecutive days - review October 15-18',
          'Weekend shift count is within your preferred limits'
        ]
      });
    }
  };

  useEffect(() => {
    if (preferences && activeTab === 'analysis') {
      fetchScheduleAnalysis();
    }
  }, [preferences, activeTab]);

  const updatePreferences = (updates: Partial<UserPreferences>) => {
    if (preferences) {
      setPreferences({ ...preferences, ...updates });
    }
  };

  const addAvailabilitySlot = () => {
    if (preferences) {
      const newSlot: TimeSlot = {
        day: 1, // Monday
        startTime: '09:00',
        endTime: '17:00'
      };
      updatePreferences({
        availability_constraints: [...preferences.availability_constraints, newSlot]
      });
    }
  };

  // Contact Methods Management
  const addContactMethod = () => {
    if (preferences) {
      const newMethod: ContactMethod = {
        type: 'phone',
        value: '',
        is_primary: preferences.contact_methods.length === 0, // First method is primary
      };
      updatePreferences({
        contact_methods: [...preferences.contact_methods, newMethod]
      });
    }
  };

  const updateContactMethod = (index: number, updates: Partial<ContactMethod>) => {
    if (preferences) {
      const updatedMethods = [...preferences.contact_methods];
      updatedMethods[index] = { ...updatedMethods[index], ...updates };
      updatePreferences({ contact_methods: updatedMethods });
    }
  };

  const removeContactMethod = (index: number) => {
    if (preferences) {
      const updatedMethods = preferences.contact_methods.filter((_, i) => i !== index);
      updatePreferences({ contact_methods: updatedMethods });
    }
  };

  const setPrimaryContactMethod = (index: number) => {
    if (preferences) {
      const updatedMethods = preferences.contact_methods.map((method, i) => ({
        ...method,
        is_primary: i === index
      }));
      updatePreferences({ contact_methods: updatedMethods });
    }
  };

  // Call Role Preferences Management
  const addCallRolePreference = () => {
    if (preferences) {
      const newRole: CallRolePreference = {
        role: 'primary_call',
        willing_to_serve: true,
        contact_methods: [],
        availability_hours: {
          start_time: '07:00',
          end_time: '19:00',
          all_day: false
        },
        escalation_rules: {
          max_response_time_minutes: 15,
          escalate_after_attempts: 3,
          preferred_escalation_method: 'phone'
        },
        special_instructions: ''
      };
      updatePreferences({
        call_role_preferences: [...preferences.call_role_preferences, newRole]
      });
    }
  };

  const updateCallRolePreference = (index: number, updates: Partial<CallRolePreference>) => {
    if (preferences) {
      const updatedRoles = [...preferences.call_role_preferences];
      updatedRoles[index] = { ...updatedRoles[index], ...updates };
      updatePreferences({ call_role_preferences: updatedRoles });
    }
  };

  const removeCallRolePreference = (index: number) => {
    if (preferences) {
      const updatedRoles = preferences.call_role_preferences.filter((_, i) => i !== index);
      updatePreferences({ call_role_preferences: updatedRoles });
    }
  };

  const addContactMethodToCallRole = (roleIndex: number) => {
    if (preferences) {
      const newMethod: ContactMethod = {
        type: 'phone',
        value: '',
        is_primary: false
      };
      const updatedRoles = [...preferences.call_role_preferences];
      updatedRoles[roleIndex].contact_methods.push(newMethod);
      updatePreferences({ call_role_preferences: updatedRoles });
    }
  };

  const updateCallRoleContactMethod = (roleIndex: number, methodIndex: number, updates: Partial<ContactMethod>) => {
    if (preferences) {
      const updatedRoles = [...preferences.call_role_preferences];
      updatedRoles[roleIndex].contact_methods[methodIndex] = { 
        ...updatedRoles[roleIndex].contact_methods[methodIndex], 
        ...updates 
      };
      updatePreferences({ call_role_preferences: updatedRoles });
    }
  };

  const removeCallRoleContactMethod = (roleIndex: number, methodIndex: number) => {
    if (preferences) {
      const updatedRoles = [...preferences.call_role_preferences];
      updatedRoles[roleIndex].contact_methods = updatedRoles[roleIndex].contact_methods.filter((_, i) => i !== methodIndex);
      updatePreferences({ call_role_preferences: updatedRoles });
    }
  };

  const updateAvailabilitySlot = (index: number, updates: Partial<TimeSlot>) => {
    if (preferences) {
      const updatedSlots = preferences.availability_constraints.map((slot, i) =>
        i === index ? { ...slot, ...updates } : slot
      );
      updatePreferences({ availability_constraints: updatedSlots });
    }
  };

  const removeAvailabilitySlot = (index: number) => {
    if (preferences) {
      const updatedSlots = preferences.availability_constraints.filter((_, i) => i !== index);
      updatePreferences({ availability_constraints: updatedSlots });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner-enhanced mb-4"></div>
          <p className="text-gray-600">Loading preferences...</p>
        </div>
      </div>
    );
  }

  if (!preferences || !group) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Failed to load preferences</p>
          <button onClick={() => navigate(`/groups/${groupId}`)} className="btn-enhanced mt-4">
            Back to Group
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">My Preferences</h1>
                <p className="text-gray-600">{group.name}</p>
              </div>
            </div>
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={handleSavePreferences}
              disabled={saving}
              className="btn-enhanced disabled:opacity-50 disabled:cursor-not-allowed"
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

      {/* Tab Navigation */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8" aria-label="Tabs">
            {[
              { id: 'general', name: 'General', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z' },
              { id: 'scheduling', name: 'Schedule Preferences', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
              { id: 'contact_call', name: 'Contact & Call', icon: 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z' },
              { id: 'availability', name: 'Availability', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
              { id: 'ai', name: 'AI Settings', icon: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z' },
              { id: 'notifications', name: 'Notifications', icon: 'M15 17h5l-5 5v-5zM10.97 4.97a.235.235 0 00-.02.022L7.477 9.417 5.384 7.323a.75.75 0 00-1.06 1.061L6.97 11.03a.75.75 0 001.079-.02l3.992-4.99a.75.75 0 00-1.071-1.05z' },
              { id: 'analysis', name: 'Schedule Match', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={tab.icon} />
                </svg>
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-8 sm:px-6 lg:px-8">
        <div className="px-4">
          <div className="card-enhanced">
            <div className="p-6">
              {/* General Tab */}
              {activeTab === 'general' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">General Preferences</h3>
                    
                    {/* Workload Preference */}
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Workload Preference: {preferences.workload_preference}%
                      </label>
                      <div className="relative">
                        <input
                          type="range"
                          min="0"
                          max="200"
                          step="10"
                          value={preferences.workload_preference}
                          onChange={(e) => updatePreferences({ workload_preference: parseInt(e.target.value) })}
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider-enhanced"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>Light (0%)</span>
                          <span>Normal (100%)</span>
                          <span>Heavy (200%)</span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mt-2">
                        {preferences.workload_preference < 50 && "Prefer minimal assignments"}
                        {preferences.workload_preference >= 50 && preferences.workload_preference < 150 && "Normal workload preference"}
                        {preferences.workload_preference >= 150 && "Willing to take extra assignments"}
                      </p>
                    </div>

                    {/* Shift Constraints */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Max Consecutive Days
                        </label>
                        <select
                          value={preferences.max_consecutive_days}
                          onChange={(e) => updatePreferences({ max_consecutive_days: parseInt(e.target.value) })}
                          className="input-enhanced w-full"
                        >
                          {[1, 2, 3, 4, 5, 6, 7].map(days => (
                            <option key={days} value={days}>{days} day{days > 1 ? 's' : ''}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Min Hours Between Shifts
                        </label>
                        <select
                          value={preferences.min_hours_between_shifts}
                          onChange={(e) => updatePreferences({ min_hours_between_shifts: parseInt(e.target.value) })}
                          className="input-enhanced w-full"
                        >
                          {[8, 12, 16, 24, 48].map(hours => (
                            <option key={hours} value={hours}>{hours} hours</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Preferred Shift Length (hours)
                        </label>
                        <select
                          value={preferences.preferred_shift_length}
                          onChange={(e) => updatePreferences({ preferred_shift_length: parseInt(e.target.value) })}
                          className="input-enhanced w-full"
                        >
                          {[4, 6, 8, 10, 12].map(hours => (
                            <option key={hours} value={hours}>{hours} hours</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Preferences Checkboxes */}
                    <div className="space-y-3 mt-6">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={preferences.avoid_weekends}
                          onChange={(e) => updatePreferences({ avoid_weekends: e.target.checked })}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">Avoid weekend assignments when possible</span>
                      </label>
                      
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={preferences.avoid_holidays}
                          onChange={(e) => updatePreferences({ avoid_holidays: e.target.checked })}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">Avoid holiday assignments when possible</span>
                      </label>
                    </div>

                    {/* Custom Notes */}
                    <div className="mt-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Additional Notes
                      </label>
                      <textarea
                        value={preferences.custom_notes}
                        onChange={(e) => updatePreferences({ custom_notes: e.target.value })}
                        placeholder="Any additional preferences or constraints to consider during scheduling..."
                        className="input-enhanced w-full min-h-[100px] resize-y"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Medical Scheduling Preferences Tab */}
              {activeTab === 'scheduling' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Medical Scheduling Preferences</h3>
                    <p className="text-sm text-gray-600 mb-6">
                      Configure your ideal scheduling patterns for optimal work-life balance and patient care coverage.
                    </p>

                    {/* Shifts Per Month */}
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Ideal Shifts Per Month: {preferences.ideal_shifts_per_month}
                      </label>
                      <div className="relative">
                        <input
                          type="range"
                          min="8"
                          max="24"
                          step="1"
                          value={preferences.ideal_shifts_per_month}
                          onChange={(e) => updatePreferences({ ideal_shifts_per_month: parseInt(e.target.value) })}
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider-enhanced"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>Part-time (8)</span>
                          <span>Standard (16)</span>
                          <span>Full+ (24)</span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mt-2">
                        This helps the AI balance your workload with other team members' preferences.
                      </p>
                    </div>

                    {/* Preferred Days of Week */}
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Preferred Days of the Week
                      </label>
                      <div className="grid grid-cols-7 gap-2">
                        {daysOfWeek.map((day, index) => (
                          <button
                            key={index}
                            onClick={() => {
                              const newPreferredDays = preferences.preferred_days_of_week.includes(index)
                                ? preferences.preferred_days_of_week.filter(d => d !== index)
                                : [...preferences.preferred_days_of_week, index];
                              updatePreferences({ preferred_days_of_week: newPreferredDays });
                            }}
                            className={`p-3 text-xs font-medium rounded-lg border transition-colors ${
                              preferences.preferred_days_of_week.includes(index)
                                ? 'bg-blue-100 border-blue-500 text-blue-900'
                                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            {day.slice(0, 3)}
                          </button>
                        ))}
                      </div>
                      <p className="text-sm text-gray-600 mt-2">
                        Select the days you prefer to work. The AI will prioritize these days when building schedules.
                      </p>
                    </div>

                    {/* Maximum Consecutive Days */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Maximum Consecutive Days
                        </label>
                        <select
                          value={preferences.maximum_consecutive_days}
                          onChange={(e) => updatePreferences({ maximum_consecutive_days: parseInt(e.target.value) })}
                          className="input-enhanced w-full"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(days => (
                            <option key={days} value={days}>{days} day{days > 1 ? 's' : ''}</option>
                          ))}
                        </select>
                        <p className="text-sm text-gray-600 mt-1">
                          Hard limit for consecutive workdays to prevent burnout.
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Minimum Days Off Between Stretches
                        </label>
                        <select
                          value={preferences.minimum_days_off_between_stretches}
                          onChange={(e) => updatePreferences({ minimum_days_off_between_stretches: parseInt(e.target.value) })}
                          className="input-enhanced w-full"
                        >
                          {[1, 2, 3, 4, 5].map(days => (
                            <option key={days} value={days}>{days} day{days > 1 ? 's' : ''}</option>
                          ))}
                        </select>
                        <p className="text-sm text-gray-600 mt-1">
                          Minimum recovery time between work stretches.
                        </p>
                      </div>
                    </div>

                    {/* Shift Type Preferences */}
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Shift Type Preferences
                      </label>
                      <div className="space-y-3">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={preferences.prefer_day_shifts}
                            onChange={(e) => updatePreferences({ prefer_day_shifts: e.target.checked })}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="ml-2 text-sm text-gray-700">Prefer day shifts (7 AM - 7 PM)</span>
                        </label>
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={preferences.prefer_night_shifts}
                            onChange={(e) => updatePreferences({ prefer_night_shifts: e.target.checked })}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="ml-2 text-sm text-gray-700">Prefer night shifts (7 PM - 7 AM)</span>
                        </label>
                      </div>
                    </div>

                    {/* Weekend and Holiday Preferences */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div>
                        <label className="flex items-center mb-3">
                          <input
                            type="checkbox"
                            checked={preferences.willing_to_work_weekends}
                            onChange={(e) => updatePreferences({ willing_to_work_weekends: e.target.checked })}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="ml-2 text-sm font-medium text-gray-700">Willing to work weekends</span>
                        </label>
                        {preferences.willing_to_work_weekends && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Maximum Weekend Shifts Per Month
                            </label>
                            <select
                              value={preferences.monthly_weekend_limit}
                              onChange={(e) => updatePreferences({ monthly_weekend_limit: parseInt(e.target.value) })}
                              className="input-enhanced w-full"
                            >
                              {[2, 4, 6, 8, 10, 12].map(limit => (
                                <option key={limit} value={limit}>{limit} weekend shifts</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={preferences.willing_to_work_holidays}
                            onChange={(e) => updatePreferences({ willing_to_work_holidays: e.target.checked })}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="ml-2 text-sm font-medium text-gray-700">Willing to work holidays</span>
                        </label>
                        <p className="text-sm text-gray-600 mt-1">
                          Major holidays: Christmas, New Year's, Thanksgiving, etc.
                        </p>
                      </div>
                    </div>

                    {/* Call Schedule Preference */}
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Call Schedule Preference
                      </label>
                      <select
                        value={preferences.call_schedule_preference}
                        onChange={(e) => updatePreferences({ call_schedule_preference: e.target.value as any })}
                        className="input-enhanced w-full max-w-md"
                      >
                        <option value="primary">Primary call (prefer to take call)</option>
                        <option value="backup">Backup call (available if needed)</option>
                        <option value="no_call">No call (avoid call schedules)</option>
                      </select>
                      <p className="text-sm text-gray-600 mt-1">
                        Your preference for on-call responsibilities.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Contact & Call Preferences Tab */}
              {activeTab === 'contact_call' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Contact Methods & Call Role Preferences</h3>
                    <p className="text-sm text-gray-600 mb-6">
                      Configure how you prefer to be contacted during shifts and your availability for different call roles.
                    </p>

                    {/* Primary Contact Methods */}
                    <div className="mb-8">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-md font-medium text-gray-900">Contact Methods</h4>
                        <button
                          onClick={addContactMethod}
                          className="btn-enhanced bg-blue-600 hover:bg-blue-700 text-sm"
                        >
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                          Add Contact Method
                        </button>
                      </div>

                      {preferences.contact_methods.length === 0 ? (
                        <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                          <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          <h4 className="text-lg font-medium text-gray-900 mb-2">No contact methods configured</h4>
                          <p className="text-gray-600 mb-4">Add your preferred contact methods for when you're on shift.</p>
                          <button
                            onClick={addContactMethod}
                            className="btn-enhanced"
                          >
                            Add Your First Contact Method
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {preferences.contact_methods.map((method, index) => (
                            <div key={index} className="card-enhanced p-4">
                              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                                  <select
                                    value={method.type}
                                    onChange={(e) => updateContactMethod(index, { type: e.target.value as any })}
                                    className="input-enhanced w-full"
                                  >
                                    <option value="phone">Direct Phone Call</option>
                                    <option value="text">Text Message</option>
                                    <option value="pager">Pager</option>
                                    <option value="other">Other</option>
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-2">
                                    {method.type === 'phone' ? 'Phone Number' :
                                     method.type === 'text' ? 'Text Number' :
                                     method.type === 'pager' ? 'Pager Number' : 'Contact Info'}
                                  </label>
                                  <input
                                    type="text"
                                    value={method.value}
                                    onChange={(e) => updateContactMethod(index, { value: e.target.value })}
                                    placeholder={method.type === 'phone' ? '(555) 123-4567' :
                                               method.type === 'text' ? '(555) 123-4567' :
                                               method.type === 'pager' ? 'Pager ID' : 'Contact details'}
                                    className="input-enhanced w-full"
                                  />
                                </div>

                                {method.type === 'other' && (
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                                    <input
                                      type="text"
                                      value={method.description || ''}
                                      onChange={(e) => updateContactMethod(index, { description: e.target.value })}
                                      placeholder="e.g., Hospital intercom, Slack, etc."
                                      className="input-enhanced w-full"
                                    />
                                  </div>
                                )}

                                <div className="flex items-center justify-between space-x-2">
                                  <div>
                                    <label className="flex items-center">
                                      <input
                                        type="radio"
                                        checked={method.is_primary}
                                        onChange={() => setPrimaryContactMethod(index)}
                                        className="text-blue-600 focus:ring-blue-500"
                                      />
                                      <span className="ml-2 text-sm text-gray-700">Primary</span>
                                    </label>
                                  </div>
                                  <button
                                    onClick={() => removeContactMethod(index)}
                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Call Role Preferences */}
                    <div className="mb-8">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-md font-medium text-gray-900">Call Role Preferences</h4>
                        <button
                          onClick={addCallRolePreference}
                          className="btn-enhanced bg-green-600 hover:bg-green-700 text-sm"
                        >
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                          Add Call Role
                        </button>
                      </div>

                      {preferences.call_role_preferences.length === 0 ? (
                        <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                          <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.636 18.364a9 9 0 010-12.728m12.728 0a9 9 0 010 12.728m-9.9-2.829a5 5 0 010-7.07m7.072 0a5 5 0 010 7.07M13 12a1 1 0 11-2 0 1 1 0 012 0z" />
                          </svg>
                          <h4 className="text-lg font-medium text-gray-900 mb-2">No call roles configured</h4>
                          <p className="text-gray-600 mb-4">Configure your availability and preferences for different call roles (Primary, Assistant, Backup).</p>
                          <button
                            onClick={addCallRolePreference}
                            className="btn-enhanced"
                          >
                            Add Your First Call Role
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {preferences.call_role_preferences.map((rolePreference, roleIndex) => (
                            <div key={roleIndex} className="card-enhanced border-l-4 border-blue-500">
                              <div className="p-6">
                                <div className="flex items-center justify-between mb-4">
                                  <h5 className="text-lg font-medium text-gray-900 capitalize">
                                    {rolePreference.role.replace('_', ' ')} Role
                                  </h5>
                                  <button
                                    onClick={() => removeCallRolePreference(roleIndex)}
                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </button>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                                  {/* Role Type and Willingness */}
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Call Role</label>
                                    <select
                                      value={rolePreference.role}
                                      onChange={(e) => updateCallRolePreference(roleIndex, { role: e.target.value as any })}
                                      className="input-enhanced w-full"
                                    >
                                      <option value="primary_call">Primary Call</option>
                                      <option value="assistant_call">Assistant Call</option>
                                      <option value="backup_call">Backup Call</option>
                                    </select>
                                    <label className="flex items-center mt-3">
                                      <input
                                        type="checkbox"
                                        checked={rolePreference.willing_to_serve}
                                        onChange={(e) => updateCallRolePreference(roleIndex, { willing_to_serve: e.target.checked })}
                                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                      />
                                      <span className="ml-2 text-sm text-gray-700">Willing to serve in this role</span>
                                    </label>
                                  </div>

                                  {/* Availability Hours */}
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Availability Hours</label>
                                    <label className="flex items-center mb-3">
                                      <input
                                        type="checkbox"
                                        checked={rolePreference.availability_hours.all_day}
                                        onChange={(e) => updateCallRolePreference(roleIndex, {
                                          availability_hours: { ...rolePreference.availability_hours, all_day: e.target.checked }
                                        })}
                                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                      />
                                      <span className="ml-2 text-sm text-gray-700">Available 24/7</span>
                                    </label>
                                    {!rolePreference.availability_hours.all_day && (
                                      <div className="grid grid-cols-2 gap-3">
                                        <div>
                                          <label className="block text-xs text-gray-600 mb-1">Start Time</label>
                                          <input
                                            type="time"
                                            value={rolePreference.availability_hours.start_time}
                                            onChange={(e) => updateCallRolePreference(roleIndex, {
                                              availability_hours: { ...rolePreference.availability_hours, start_time: e.target.value }
                                            })}
                                            className="input-enhanced w-full"
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-xs text-gray-600 mb-1">End Time</label>
                                          <input
                                            type="time"
                                            value={rolePreference.availability_hours.end_time}
                                            onChange={(e) => updateCallRolePreference(roleIndex, {
                                              availability_hours: { ...rolePreference.availability_hours, end_time: e.target.value }
                                            })}
                                            className="input-enhanced w-full"
                                          />
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Escalation Rules */}
                                <div className="mb-6">
                                  <h6 className="text-md font-medium text-gray-900 mb-3">Escalation Rules</h6>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 mb-2">Max Response Time (minutes)</label>
                                      <input
                                        type="number"
                                        min="1"
                                        max="60"
                                        value={rolePreference.escalation_rules.max_response_time_minutes}
                                        onChange={(e) => updateCallRolePreference(roleIndex, {
                                          escalation_rules: { 
                                            ...rolePreference.escalation_rules, 
                                            max_response_time_minutes: parseInt(e.target.value) || 15 
                                          }
                                        })}
                                        className="input-enhanced w-full"
                                      />
                                    </div>

                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 mb-2">Escalate After Attempts</label>
                                      <select
                                        value={rolePreference.escalation_rules.escalate_after_attempts}
                                        onChange={(e) => updateCallRolePreference(roleIndex, {
                                          escalation_rules: { 
                                            ...rolePreference.escalation_rules, 
                                            escalate_after_attempts: parseInt(e.target.value) 
                                          }
                                        })}
                                        className="input-enhanced w-full"
                                      >
                                        {[1, 2, 3, 4, 5].map(num => (
                                          <option key={num} value={num}>{num} attempt{num > 1 ? 's' : ''}</option>
                                        ))}
                                      </select>
                                    </div>

                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Escalation Method</label>
                                      <select
                                        value={rolePreference.escalation_rules.preferred_escalation_method}
                                        onChange={(e) => updateCallRolePreference(roleIndex, {
                                          escalation_rules: { 
                                            ...rolePreference.escalation_rules, 
                                            preferred_escalation_method: e.target.value as any 
                                          }
                                        })}
                                        className="input-enhanced w-full"
                                      >
                                        <option value="phone">Phone Call</option>
                                        <option value="text">Text Message</option>
                                        <option value="pager">Pager</option>
                                        <option value="other">Other</option>
                                      </select>
                                    </div>
                                  </div>
                                </div>

                                {/* Role-Specific Contact Methods */}
                                <div className="mb-6">
                                  <div className="flex items-center justify-between mb-3">
                                    <h6 className="text-md font-medium text-gray-900">Role-Specific Contact Methods</h6>
                                    <button
                                      onClick={() => addContactMethodToCallRole(roleIndex)}
                                      className="btn-enhanced bg-purple-600 hover:bg-purple-700 text-xs"
                                    >
                                      <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                      </svg>
                                      Add Method
                                    </button>
                                  </div>
                                  
                                  {rolePreference.contact_methods.length === 0 ? (
                                    <p className="text-sm text-gray-600 italic">No specific contact methods for this role. General contact methods will be used.</p>
                                  ) : (
                                    <div className="space-y-3">
                                      {rolePreference.contact_methods.map((method, methodIndex) => (
                                        <div key={methodIndex} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-3 bg-gray-50 rounded-lg">
                                          <select
                                            value={method.type}
                                            onChange={(e) => updateCallRoleContactMethod(roleIndex, methodIndex, { type: e.target.value as any })}
                                            className="input-enhanced w-full text-sm"
                                          >
                                            <option value="phone">Phone</option>
                                            <option value="text">Text</option>
                                            <option value="pager">Pager</option>
                                            <option value="other">Other</option>
                                          </select>
                                          <input
                                            type="text"
                                            value={method.value}
                                            onChange={(e) => updateCallRoleContactMethod(roleIndex, methodIndex, { value: e.target.value })}
                                            placeholder="Contact info"
                                            className="input-enhanced w-full text-sm"
                                          />
                                          {method.type === 'other' && (
                                            <input
                                              type="text"
                                              value={method.description || ''}
                                              onChange={(e) => updateCallRoleContactMethod(roleIndex, methodIndex, { description: e.target.value })}
                                              placeholder="Description"
                                              className="input-enhanced w-full text-sm"
                                            />
                                          )}
                                          <button
                                            onClick={() => removeCallRoleContactMethod(roleIndex, methodIndex)}
                                            className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors text-sm"
                                          >
                                            Remove
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {/* Special Instructions */}
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-2">Special Instructions</label>
                                  <textarea
                                    value={rolePreference.special_instructions}
                                    onChange={(e) => updateCallRolePreference(roleIndex, { special_instructions: e.target.value })}
                                    placeholder="Any special instructions for this role (e.g., 'Text first, then call if urgent', 'Only page for true emergencies', etc.)"
                                    className="input-enhanced w-full min-h-[80px] resize-y"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Call Role Explanation */}
                    <div className="card-enhanced bg-blue-50 border-blue-200">
                      <div className="p-4">
                        <h5 className="text-md font-medium text-blue-900 mb-2">Understanding Call Roles</h5>
                        <div className="text-sm text-blue-800 space-y-2">
                          <div><strong>Primary Call:</strong> First contact for all issues. Expected to respond quickly and handle most situations.</div>
                          <div><strong>Assistant Call:</strong> Secondary contact for complex cases or when primary is unavailable. May be called for specific expertise.</div>
                          <div><strong>Backup Call:</strong> Final escalation point. Contacted when primary and assistant are unavailable or for critical emergencies.</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Availability Tab */}
              {activeTab === 'availability' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Availability Constraints</h3>
                    <p className="text-sm text-gray-600 mb-6">
                      Define your preferred available times. Leave empty if you're available any time.
                    </p>
                    
                    {/* Availability Slots */}
                    <div className="space-y-4">
                      {preferences.availability_constraints.map((slot, index) => (
                        <div key={index} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                          <select
                            value={slot.day}
                            onChange={(e) => updateAvailabilitySlot(index, { day: parseInt(e.target.value) })}
                            className="input-enhanced"
                          >
                            {daysOfWeek.map((day, dayIndex) => (
                              <option key={dayIndex} value={dayIndex}>{day}</option>
                            ))}
                          </select>
                          
                          <div className="flex items-center space-x-2">
                            <input
                              type="time"
                              value={slot.startTime}
                              onChange={(e) => updateAvailabilitySlot(index, { startTime: e.target.value })}
                              className="input-enhanced"
                            />
                            <span className="text-gray-500">to</span>
                            <input
                              type="time"
                              value={slot.endTime}
                              onChange={(e) => updateAvailabilitySlot(index, { endTime: e.target.value })}
                              className="input-enhanced"
                            />
                          </div>
                          
                          <button
                            onClick={() => removeAvailabilitySlot(index)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      ))}
                      
                      <button
                        onClick={addAvailabilitySlot}
                        className="w-full p-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-gray-400 hover:text-gray-700 transition-colors"
                      >
                        <svg className="w-5 h-5 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        Add Availability Window
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* AI Settings Tab */}
              {activeTab === 'ai' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">AI Optimization Settings</h3>
                    
                    <div className="space-y-6">
                      {/* AI Optimization Toggle */}
                      <div className="p-4 border border-gray-200 rounded-lg">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={preferences.ai_optimization_enabled}
                            onChange={(e) => updatePreferences({ ai_optimization_enabled: e.target.checked })}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <div className="ml-3">
                            <span className="text-sm font-medium text-gray-900">Enable AI Optimization</span>
                            <p className="text-sm text-gray-600">
                              Allow AI algorithms to optimize your schedule assignments based on your preferences and historical patterns.
                            </p>
                          </div>
                        </label>
                      </div>

                      {/* AI Learning Consent */}
                      <div className="p-4 border border-gray-200 rounded-lg">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={preferences.ai_learning_consent}
                            onChange={(e) => updatePreferences({ ai_learning_consent: e.target.checked })}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <div className="ml-3">
                            <span className="text-sm font-medium text-gray-900">AI Learning Consent</span>
                            <p className="text-sm text-gray-600">
                              Allow the system to learn from your scheduling patterns and feedback to improve future recommendations.
                              Your data remains private and is only used to enhance your personal experience.
                            </p>
                          </div>
                        </label>
                      </div>

                      {/* AI Features Info */}
                      {preferences.ai_optimization_enabled && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <div className="flex items-start">
                            <svg className="w-5 h-5 text-blue-600 mt-0.5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <div>
                              <h4 className="text-sm font-medium text-blue-900 mb-2">AI Features Enabled</h4>
                              <ul className="text-sm text-blue-800 space-y-1">
                                <li>• Smart scheduling based on your availability and preferences</li>
                                <li>• Automatic conflict detection and resolution suggestions</li>
                                <li>• Workload balancing across time periods</li>
                                <li>• Learning from your schedule changes and feedback</li>
                              </ul>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Notifications Tab */}
              {activeTab === 'notifications' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Notification Preferences</h3>
                    
                    <div className="space-y-4">
                      <div className="p-4 border border-gray-200 rounded-lg">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={preferences.notification_preferences.schedule_changes}
                            onChange={(e) => updatePreferences({
                              notification_preferences: {
                                ...preferences.notification_preferences,
                                schedule_changes: e.target.checked
                              }
                            })}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <div className="ml-3">
                            <span className="text-sm font-medium text-gray-900">Schedule Changes</span>
                            <p className="text-sm text-gray-600">
                              Get notified when your schedule is modified by administrators or through autofill operations.
                            </p>
                          </div>
                        </label>
                      </div>

                      <div className="p-4 border border-gray-200 rounded-lg">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={preferences.notification_preferences.assignment_reminders}
                            onChange={(e) => updatePreferences({
                              notification_preferences: {
                                ...preferences.notification_preferences,
                                assignment_reminders: e.target.checked
                              }
                            })}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <div className="ml-3">
                            <span className="text-sm font-medium text-gray-900">Assignment Reminders</span>
                            <p className="text-sm text-gray-600">
                              Receive reminders before your scheduled assignments.
                            </p>
                          </div>
                        </label>
                      </div>

                      <div className="p-4 border border-gray-200 rounded-lg">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={preferences.notification_preferences.conflict_alerts}
                            onChange={(e) => updatePreferences({
                              notification_preferences: {
                                ...preferences.notification_preferences,
                                conflict_alerts: e.target.checked
                              }
                            })}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <div className="ml-3">
                            <span className="text-sm font-medium text-gray-900">Conflict Alerts</span>
                            <p className="text-sm text-gray-600">
                              Get alerts when there are scheduling conflicts or issues that need your attention.
                            </p>
                          </div>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Schedule Match Analysis Tab */}
              {activeTab === 'analysis' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Schedule Match Analysis</h3>
                    <p className="text-sm text-gray-600 mb-6">
                      See how well your current schedule matches your preferences and get recommendations for improvements.
                    </p>

                    {scheduleAnalysis ? (
                      <div className="space-y-6">
                        {/* Overall Match Score */}
                        <div className="card-enhanced bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
                          <div className="p-6">
                            <div className="flex items-center justify-between mb-4">
                              <h4 className="text-lg font-semibold text-gray-900">Overall Match Score</h4>
                              <div className="text-right">
                                <div className="text-3xl font-bold text-blue-600">{scheduleAnalysis.overall_match_percentage}%</div>
                                <p className="text-sm text-gray-600">
                                  {scheduleAnalysis.overall_match_percentage >= 80 ? 'Excellent' :
                                   scheduleAnalysis.overall_match_percentage >= 60 ? 'Good' :
                                   scheduleAnalysis.overall_match_percentage >= 40 ? 'Fair' : 'Needs Improvement'}
                                </p>
                              </div>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3">
                              <div 
                                className={`h-3 rounded-full transition-all duration-500 ${
                                  scheduleAnalysis.overall_match_percentage >= 80 ? 'bg-green-500' :
                                  scheduleAnalysis.overall_match_percentage >= 60 ? 'bg-blue-500' :
                                  scheduleAnalysis.overall_match_percentage >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${scheduleAnalysis.overall_match_percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>

                        {/* Detailed Metrics */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                          {/* Monthly Shifts */}
                          <div className="card-enhanced">
                            <div className="p-4">
                              <div className="flex items-center justify-between mb-2">
                                <h5 className="text-sm font-medium text-gray-700">Monthly Shifts</h5>
                                <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                              </div>
                              <div className="text-2xl font-bold text-gray-900 mb-1">
                                {scheduleAnalysis.current_month_shifts} / {scheduleAnalysis.ideal_shifts_per_month}
                              </div>
                              <p className="text-xs text-gray-600">
                                {scheduleAnalysis.current_month_shifts === scheduleAnalysis.ideal_shifts_per_month ? 'Perfect match!' :
                                 scheduleAnalysis.current_month_shifts < scheduleAnalysis.ideal_shifts_per_month ? 
                                 `${scheduleAnalysis.ideal_shifts_per_month - scheduleAnalysis.current_month_shifts} short` :
                                 `${scheduleAnalysis.current_month_shifts - scheduleAnalysis.ideal_shifts_per_month} over`}
                              </p>
                            </div>
                          </div>

                          {/* Preferred Days */}
                          <div className="card-enhanced">
                            <div className="p-4">
                              <div className="flex items-center justify-between mb-2">
                                <h5 className="text-sm font-medium text-gray-700">Preferred Days</h5>
                                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </div>
                              <div className="text-2xl font-bold text-gray-900 mb-1">
                                {scheduleAnalysis.preferred_days_matched} / {scheduleAnalysis.preferred_days_total}
                              </div>
                              <p className="text-xs text-gray-600">
                                {Math.round((scheduleAnalysis.preferred_days_matched / scheduleAnalysis.preferred_days_total) * 100)}% match rate
                              </p>
                            </div>
                          </div>

                          {/* Consecutive Days */}
                          <div className="card-enhanced">
                            <div className="p-4">
                              <div className="flex items-center justify-between mb-2">
                                <h5 className="text-sm font-medium text-gray-700">Consecutive Days</h5>
                                <svg className={`w-5 h-5 ${scheduleAnalysis.max_consecutive_violations === 0 ? 'text-green-500' : 'text-orange-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={scheduleAnalysis.max_consecutive_violations === 0 ? "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" : "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"} />
                                </svg>
                              </div>
                              <div className="text-2xl font-bold text-gray-900 mb-1">
                                {scheduleAnalysis.max_consecutive_violations}
                              </div>
                              <p className="text-xs text-gray-600">
                                {scheduleAnalysis.max_consecutive_violations === 0 ? 'No violations' : 'Violations this month'}
                              </p>
                            </div>
                          </div>

                          {/* Weekend Shifts */}
                          <div className="card-enhanced">
                            <div className="p-4">
                              <div className="flex items-center justify-between mb-2">
                                <h5 className="text-sm font-medium text-gray-700">Weekend Shifts</h5>
                                <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                                </svg>
                              </div>
                              <div className="text-2xl font-bold text-gray-900 mb-1">
                                {scheduleAnalysis.weekend_shifts_assigned} / {scheduleAnalysis.weekend_shifts_limit}
                              </div>
                              <p className="text-xs text-gray-600">
                                {scheduleAnalysis.weekend_shifts_assigned <= scheduleAnalysis.weekend_shifts_limit ? 'Within limit' : 'Over limit'}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Recommendations */}
                        <div className="card-enhanced">
                          <div className="p-6">
                            <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                              <svg className="w-5 h-5 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                              </svg>
                              AI Recommendations
                            </h4>
                            <div className="space-y-3">
                              {scheduleAnalysis.recommendations.map((recommendation, index) => (
                                <div key={index} className="flex items-start space-x-3 p-3 bg-blue-50 rounded-lg">
                                  <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mt-0.5">
                                    <span className="text-xs font-medium text-blue-600">{index + 1}</span>
                                  </div>
                                  <p className="text-sm text-blue-900">{recommendation}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Schedule Optimization Button */}
                        <div className="text-center">
                          <button
                            onClick={() => {
                              // This would trigger schedule optimization in a real implementation
                              alert('Schedule optimization feature would be triggered here, working with administrators to adjust assignments based on your preferences.');
                            }}
                            className="btn-enhanced bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                          >
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                            </svg>
                            Request Schedule Optimization
                          </button>
                          <p className="text-sm text-gray-600 mt-2">
                            Submit a request to administrators to optimize your schedule based on current preferences
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <div className="loading-spinner-enhanced mb-4"></div>
                        <p className="text-gray-600">Analyzing your current schedule...</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PreferencesPage;
