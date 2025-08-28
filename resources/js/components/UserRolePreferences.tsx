import React, { useState, useEffect } from 'react';
import UserPairingPreferences from './UserPairingPreferences';

interface ContactMethod {
  type: 'phone' | 'text' | 'pager' | 'other';
  value: string;
  is_primary: boolean;
}

interface RolePreference {
  willing_to_serve: boolean;
  contact_methods: ContactMethod[];
  availability_hours: {
    all_day: boolean;
    start_time: string;
    end_time: string;
  };
  escalation_rules: {
    max_response_time_minutes: number;
    escalate_after_attempts: number;
    preferred_escalation_method: string;
  };
  special_instructions?: string;
  workload_preference: number;
  max_consecutive_days: number;
  min_hours_between_shifts: number;
  preferred_shift_length: number;
  avoid_weekends: boolean;
  avoid_holidays: boolean;
  ai_optimization_enabled: boolean;
  notification_preferences: any[];
  opt_out_reason?: string;
}

interface Role {
  id: number;
  name: string;
}

interface UserRolePreferencesProps {
  groupId: number;
  groupName: string;
  onPreferencesSaved?: () => void;
}

const UserRolePreferences: React.FC<UserRolePreferencesProps> = ({ 
  groupId, 
  groupName, 
  onPreferencesSaved 
}) => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [rolePreferences, setRolePreferences] = useState<Record<number, RolePreference>>({});
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [currentPrefs, setCurrentPrefs] = useState<RolePreference | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [groupId]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load roles and preferences
      const [rolesResponse, prefsResponse] = await Promise.all([
        fetch(`/api/groups/${groupId}/roles`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Accept': 'application/json',
          },
        }),
        fetch(`/api/groups/${groupId}/preferences`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Accept': 'application/json',
          },
        })
      ]);

      if (!rolesResponse.ok || !prefsResponse.ok) {
        throw new Error('Failed to load data');
      }

      const rolesData = await rolesResponse.json();
      const prefsData = await prefsResponse.json();

      setRoles(rolesData.roles);
      
      // Convert role preferences array to record
      const prefsRecord: Record<number, RolePreference> = {};
      prefsData.role_preferences.forEach((rp: any) => {
        prefsRecord[rp.role_id] = rp.preferences;
      });
      setRolePreferences(prefsRecord);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const getDefaultPreferences = (): RolePreference => ({
    willing_to_serve: true,
    contact_methods: [],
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
    max_consecutive_days: 7,
    min_hours_between_shifts: 12,
    preferred_shift_length: 8,
    avoid_weekends: false,
    avoid_holidays: false,
    ai_optimization_enabled: true,
    notification_preferences: [],
    opt_out_reason: '',
  });

  const selectRole = (role: Role) => {
    setSelectedRole(role);
    const prefs = rolePreferences[role.id] || getDefaultPreferences();
    setCurrentPrefs({ ...prefs });
  };

  const updatePreference = (field: string, value: any) => {
    if (!currentPrefs) return;
    
    setCurrentPrefs({
      ...currentPrefs,
      [field]: value,
    });
  };

  const addContactMethod = () => {
    if (!currentPrefs) return;
    
    setCurrentPrefs({
      ...currentPrefs,
      contact_methods: [
        ...currentPrefs.contact_methods,
        { type: 'phone', value: '', is_primary: false }
      ]
    });
  };

  const updateContactMethod = (index: number, field: string, value: any) => {
    if (!currentPrefs) return;
    
    const updated = [...currentPrefs.contact_methods];
    updated[index] = { ...updated[index], [field]: value };
    setCurrentPrefs({ ...currentPrefs, contact_methods: updated });
  };

  const removeContactMethod = (index: number) => {
    if (!currentPrefs) return;
    
    const updated = currentPrefs.contact_methods.filter((_, i) => i !== index);
    setCurrentPrefs({ ...currentPrefs, contact_methods: updated });
  };

  const savePreferences = async () => {
    if (!selectedRole || !currentPrefs) return;

    try {
      setSaving(true);
      setError(null);

      const response = await fetch(`/api/groups/${groupId}/preferences`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role_id: selectedRole.id,
          preferences: currentPrefs,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to save preferences');
      }

      // Update local state
      setRolePreferences({
        ...rolePreferences,
        [selectedRole.id]: currentPrefs,
      });

      onPreferencesSaved?.();
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  const getRoleStatus = (role: Role) => {
    const prefs = rolePreferences[role.id];
    if (!prefs) return { status: 'not_set', label: 'Not Set', color: 'gray' };
    if (!prefs.willing_to_serve) return { status: 'opted_out', label: 'Opted Out', color: 'red' };
    return { status: 'willing', label: 'Willing to Serve', color: 'green' };
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Role-Specific Preferences</h2>
        <p className="text-gray-600">Configure your preferences for each role in {groupName}</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        {/* Role Selection */}
        <div className="space-y-3">
          <h3 className="text-lg font-medium text-gray-900">Available Roles</h3>
          {roles.map(role => {
            const { status, label, color } = getRoleStatus(role);
            return (
              <button
                key={role.id}
                onClick={() => selectRole(role)}
                className={`w-full text-left p-4 rounded-lg border-2 transition-colors ${
                  selectedRole?.id === role.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex justify-between items-center">
                  <h4 className="font-medium text-gray-900">{role.name}</h4>
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    color === 'green' 
                      ? 'bg-green-100 text-green-800'
                      : color === 'red'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Preference Configuration */}
        <div className="md:col-span-2">
          {selectedRole && currentPrefs ? (
            <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-gray-900">
                  Configure Preferences: {selectedRole.name}
                </h3>
                <button
                  onClick={savePreferences}
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Preferences'}
                </button>
              </div>

              {/* Willing to Serve */}
              <div className="border-b border-gray-200 pb-4">
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={currentPrefs.willing_to_serve}
                    onChange={(e) => updatePreference('willing_to_serve', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                  <div>
                    <span className="text-lg font-medium text-gray-900">
                      I am willing to serve in this role
                    </span>
                    <p className="text-sm text-gray-500">
                      Uncheck to opt out of being scheduled for this role
                    </p>
                  </div>
                </label>
              </div>

              {/* Opt-out Reason (if not willing to serve) */}
              {!currentPrefs.willing_to_serve && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reason for opting out (optional)
                  </label>
                  <input
                    type="text"
                    value={currentPrefs.opt_out_reason || ''}
                    onChange={(e) => updatePreference('opt_out_reason', e.target.value)}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    placeholder="e.g., Not trained for this role, schedule conflicts, etc."
                  />
                </div>
              )}

              {/* Contact Methods (only if willing to serve) */}
              {currentPrefs.willing_to_serve && (
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <label className="block text-sm font-medium text-gray-700">
                      Contact Methods
                    </label>
                    <button
                      type="button"
                      onClick={addContactMethod}
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      + Add Contact Method
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    {currentPrefs.contact_methods.map((method, index) => (
                      <div key={index} className="flex items-center space-x-3">
                        <select
                          value={method.type}
                          onChange={(e) => updateContactMethod(index, 'type', e.target.value)}
                          className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                        >
                          <option value="phone">Phone</option>
                          <option value="text">Text</option>
                          <option value="pager">Pager</option>
                          <option value="other">Other</option>
                        </select>
                        
                        <input
                          type="text"
                          value={method.value}
                          onChange={(e) => updateContactMethod(index, 'value', e.target.value)}
                          placeholder="Contact information"
                          className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                        />
                        
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={method.is_primary}
                            onChange={(e) => updateContactMethod(index, 'is_primary', e.target.checked)}
                            className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                          />
                          <span className="ml-1 text-sm text-gray-600">Primary</span>
                        </label>
                        
                        <button
                          type="button"
                          onClick={() => removeContactMethod(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Availability Hours (only if willing to serve) */}
              {currentPrefs.willing_to_serve && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Availability Hours
                  </label>
                  <div className="space-y-3">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={currentPrefs.availability_hours.all_day}
                        onChange={(e) => updatePreference('availability_hours', {
                          ...currentPrefs.availability_hours,
                          all_day: e.target.checked
                        })}
                        className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">Available all day</span>
                    </label>
                    
                    {!currentPrefs.availability_hours.all_day && (
                      <div className="flex items-center space-x-3">
                        <div>
                          <label className="block text-xs text-gray-500">Start Time</label>
                          <input
                            type="time"
                            value={currentPrefs.availability_hours.start_time}
                            onChange={(e) => updatePreference('availability_hours', {
                              ...currentPrefs.availability_hours,
                              start_time: e.target.value
                            })}
                            className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500">End Time</label>
                          <input
                            type="time"
                            value={currentPrefs.availability_hours.end_time}
                            onChange={(e) => updatePreference('availability_hours', {
                              ...currentPrefs.availability_hours,
                              end_time: e.target.value
                            })}
                            className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Basic Scheduling Preferences (only if willing to serve) */}
              {currentPrefs.willing_to_serve && (
                <>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Workload Preference (%)
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="200"
                        value={currentPrefs.workload_preference}
                        onChange={(e) => updatePreference('workload_preference', parseInt(e.target.value))}
                        className="w-full"
                      />
                      <div className="text-sm text-gray-500 mt-1">
                        {currentPrefs.workload_preference}% of normal workload
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Max Consecutive Days
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="14"
                        value={currentPrefs.max_consecutive_days}
                        onChange={(e) => updatePreference('max_consecutive_days', parseInt(e.target.value))}
                        className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {/* Pairing Preferences for this role */}
                  <div className="border-t border-gray-200 pt-6">
                    <UserPairingPreferences
                      groupId={groupId}
                      roleId={selectedRole.id}
                      roleName={selectedRole.name}
                      onPreferencesSaved={() => {
                        // Could trigger a refresh or show success message
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Role</h3>
              <p className="text-gray-500">Choose a role from the left to configure your preferences</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserRolePreferences;
