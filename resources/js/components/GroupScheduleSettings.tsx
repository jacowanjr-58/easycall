import React, { useState, useEffect } from 'react';
import ShiftTemplatesManager from './ShiftTemplatesManager';
import RoleRequirementsManager from './RoleRequirementsManager';

interface GroupScheduleSettings {
  id: number;
  name: string;
  description?: string;
  
  // Schedule Configuration
  time_zone: string;
  dst_policy: string;
  default_shift_start: string;
  default_shift_length_hours: number;
  weekend_policy: string;
  
  // Rules
  max_consecutive_days: number;
  min_gap_hours: number;
  holiday_rotation_years: number;
  allow_back_to_back: boolean;
  auto_assign_backup: boolean;
  require_role_coverage: boolean;
  
  // Notifications
  notify_assignments: boolean;
  notify_changes: boolean;
  notification_lead_hours: number;
  
  // AI Settings
  ai_optimization_enabled: boolean;
  auto_fill_gaps: boolean;
  fairness_algorithm: string;
  
  // Complex Data
  role_requirements: Record<string, any>;
  shift_templates: ShiftTemplate[];
  custom_rules: any[];
  
  // Statistics
  active_roles_count: number;
  total_users_count: number;
  schedulable_users_count: number;
  
  // Timestamps
  created_at: string;
  updated_at: string;
}

interface ShiftTemplate {
  name: string;
  start_time: string;
  duration_hours: number;
  days: string;
  weekend_policy_override?: string;
  required_roles?: string[];
  description?: string;
}

interface GroupScheduleSettingsProps {
  groupId: number;
  groupName: string;
  onClose: () => void;
}

const GroupScheduleSettings: React.FC<GroupScheduleSettingsProps> = ({ 
  groupId, 
  groupName, 
  onClose 
}) => {
  const [settings, setSettings] = useState<GroupScheduleSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'shifts' | 'roles' | 'ai'>('general');
  const [validation, setValidation] = useState<{
    valid: boolean;
    issues: string[];
    warnings: string[];
    recommendations: string[];
  } | null>(null);

  useEffect(() => {
    loadSettings();
  }, [groupId]);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/groups/${groupId}/settings`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load settings');
      }

      const data = await response.json();
      setSettings(data.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!settings) return;

    try {
      setSaving(true);
      setError(null);

      const response = await fetch(`/api/groups/${groupId}/settings`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      });

      if (!response.ok) {
        throw new Error('Failed to save settings');
      }

      const data = await response.json();
      setSettings(data.settings);
      
      // Show success message
      alert('Settings saved successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const validateSettings = async () => {
    if (!settings) return;

    try {
      const response = await fetch(`/api/groups/${groupId}/settings/validate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      });

      if (!response.ok) {
        throw new Error('Failed to validate settings');
      }

      const data = await response.json();
      setValidation(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to validate settings');
    }
  };

  const resetToDefaults = async () => {
    if (!confirm('Are you sure you want to reset all settings to defaults? This cannot be undone.')) {
      return;
    }

    try {
      setSaving(true);
      const response = await fetch(`/api/groups/${groupId}/settings/reset`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to reset settings');
      }

      const data = await response.json();
      setSettings(data.settings);
      alert('Settings reset to defaults successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset settings');
    } finally {
      setSaving(false);
    }
  };

  const updateSettings = (updates: Partial<GroupScheduleSettings>) => {
    if (settings) {
      setSettings({ ...settings, ...updates });
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-96">
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-96">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Error</h3>
          <p className="text-red-600">{error || 'Failed to load settings'}</p>
          <div className="mt-4 flex justify-end">
            <button onClick={onClose} className="btn-secondary">Close</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-screen overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900">
              Schedule Settings - {groupName}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {/* Tab Navigation */}
          <div className="mt-4 border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              {[
                { id: 'general', name: 'General Settings', icon: '⚙️' },
                { id: 'shifts', name: 'Shift Templates', icon: '📋' },
                { id: 'roles', name: 'Role Requirements', icon: '👥' },
                { id: 'ai', name: 'AI & Automation', icon: '🤖' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm transition-colors`}
                >
                  <span className="mr-2">{tab.icon}</span>
                  {tab.name}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-4 overflow-y-auto max-h-96">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">Error</h3>
                  <p className="text-sm text-red-700 mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* General Settings Tab */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-4">Basic Configuration</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Group Name
                    </label>
                    <input
                      type="text"
                      value={settings.name}
                      onChange={(e) => updateSettings({ name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Time Zone
                    </label>
                    <select
                      value={settings.time_zone}
                      onChange={(e) => updateSettings({ time_zone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="America/New_York">Eastern Time</option>
                      <option value="America/Chicago">Central Time</option>
                      <option value="America/Denver">Mountain Time</option>
                      <option value="America/Los_Angeles">Pacific Time</option>
                    </select>
                  </div>
                </div>
                
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={settings.description || ''}
                    onChange={(e) => updateSettings({ description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Optional description for this schedule group"
                  />
                </div>
              </div>

              <div>
                <h4 className="text-md font-medium text-gray-900 mb-4">Default Shift Settings</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Start Time
                    </label>
                    <input
                      type="time"
                      value={settings.default_shift_start}
                      onChange={(e) => updateSettings({ default_shift_start: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Length (hours)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="48"
                      value={settings.default_shift_length_hours}
                      onChange={(e) => updateSettings({ default_shift_length_hours: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Weekend Policy
                    </label>
                    <select
                      value={settings.weekend_policy}
                      onChange={(e) => updateSettings({ weekend_policy: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="fri_sat_sun">Friday-Sunday</option>
                      <option value="sat_sun">Saturday-Sunday</option>
                      <option value="sun_only">Sunday Only</option>
                      <option value="no_weekends">No Weekends</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-md font-medium text-gray-900 mb-4">Scheduling Rules</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Max Consecutive Days
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="14"
                      value={settings.max_consecutive_days}
                      onChange={(e) => updateSettings({ max_consecutive_days: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Min Gap Between Shifts (hours)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="72"
                      value={settings.min_gap_hours}
                      onChange={(e) => updateSettings({ min_gap_hours: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Holiday Rotation (years)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={settings.holiday_rotation_years}
                      onChange={(e) => updateSettings({ holiday_rotation_years: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                
                <div className="mt-4 space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.allow_back_to_back}
                      onChange={(e) => updateSettings({ allow_back_to_back: e.target.checked })}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Allow back-to-back shifts</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.auto_assign_backup}
                      onChange={(e) => updateSettings({ auto_assign_backup: e.target.checked })}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Auto-assign backup coverage</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.require_role_coverage}
                      onChange={(e) => updateSettings({ require_role_coverage: e.target.checked })}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Require all roles to be filled</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Shift Templates Tab */}
          {activeTab === 'shifts' && (
            <ShiftTemplatesManager
              templates={settings.shift_templates || []}
              onUpdate={(templates) => updateSettings({ shift_templates: templates })}
              groupId={groupId}
            />
          )}

          {/* Role Requirements Tab */}
          {activeTab === 'roles' && (
            <RoleRequirementsManager
              requirements={settings.role_requirements || {}}
              onUpdate={(requirements) => updateSettings({ role_requirements: requirements })}
              groupId={groupId}
            />
          )}

          {/* AI & Automation Tab */}
          {activeTab === 'ai' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-4">AI Optimization</h4>
                <div className="space-y-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.ai_optimization_enabled}
                      onChange={(e) => updateSettings({ ai_optimization_enabled: e.target.checked })}
                      className="mr-3"
                    />
                    <div>
                      <span className="text-sm font-medium text-gray-700">Enable AI Schedule Optimization</span>
                      <p className="text-xs text-gray-500">AI will consider user preferences and fairness when building schedules</p>
                    </div>
                  </label>
                  
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.auto_fill_gaps}
                      onChange={(e) => updateSettings({ auto_fill_gaps: e.target.checked })}
                      className="mr-3"
                    />
                    <div>
                      <span className="text-sm font-medium text-gray-700">Auto-fill Schedule Gaps</span>
                      <p className="text-xs text-gray-500">Automatically assign providers to unfilled shifts</p>
                    </div>
                  </label>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Fairness Algorithm
                    </label>
                    <select
                      value={settings.fairness_algorithm}
                      onChange={(e) => updateSettings({ fairness_algorithm: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="strict">Strict - Enforce equal distribution</option>
                      <option value="balanced">Balanced - Consider preferences and fairness</option>
                      <option value="flexible">Flexible - Prioritize preferences</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-md font-medium text-gray-900 mb-4">Notifications</h4>
                <div className="space-y-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.notify_assignments}
                      onChange={(e) => updateSettings({ notify_assignments: e.target.checked })}
                      className="mr-3"
                    />
                    <span className="text-sm text-gray-700">Notify users of new assignments</span>
                  </label>
                  
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.notify_changes}
                      onChange={(e) => updateSettings({ notify_changes: e.target.checked })}
                      className="mr-3"
                    />
                    <span className="text-sm text-gray-700">Notify users of schedule changes</span>
                  </label>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Notification Lead Time (hours)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="168"
                      value={settings.notification_lead_hours}
                      onChange={(e) => updateSettings({ notification_lead_hours: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">How far in advance to notify users</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Statistics */}
          <div className="mt-6 bg-gray-50 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-900 mb-2">Current Statistics</h4>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Active Roles:</span>
                <span className="ml-2 font-medium">{settings.active_roles_count}</span>
              </div>
              <div>
                <span className="text-gray-500">Total Users:</span>
                <span className="ml-2 font-medium">{settings.total_users_count}</span>
              </div>
              <div>
                <span className="text-gray-500">Schedulable Users:</span>
                <span className="ml-2 font-medium">{settings.schedulable_users_count}</span>
              </div>
            </div>
          </div>

          {/* Validation Results */}
          {validation && (
            <div className="mt-4">
              {validation.issues.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-3">
                  <h5 className="text-sm font-medium text-red-800 mb-1">Issues Found</h5>
                  <ul className="text-sm text-red-700 list-disc list-inside">
                    {validation.issues.map((issue, index) => (
                      <li key={index}>{issue}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {validation.warnings.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 mb-3">
                  <h5 className="text-sm font-medium text-yellow-800 mb-1">Warnings</h5>
                  <ul className="text-sm text-yellow-700 list-disc list-inside">
                    {validation.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {validation.recommendations.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                  <h5 className="text-sm font-medium text-blue-800 mb-1">Recommendations</h5>
                  <ul className="text-sm text-blue-700 list-disc list-inside">
                    {validation.recommendations.map((rec, index) => (
                      <li key={index}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
          <div className="flex justify-between items-center">
            <div className="flex space-x-2">
              <button
                onClick={validateSettings}
                className="px-3 py-2 text-sm font-medium text-blue-600 bg-white border border-blue-600 rounded-md hover:bg-blue-50 transition-colors"
              >
                Validate Settings
              </button>
              <button
                onClick={resetToDefaults}
                className="px-3 py-2 text-sm font-medium text-red-600 bg-white border border-red-600 rounded-md hover:bg-red-50 transition-colors"
                disabled={saving}
              >
                Reset to Defaults
              </button>
            </div>
            
            <div className="flex space-x-2">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                disabled={saving}
              >
                Cancel
              </button>
              <button
                onClick={saveSettings}
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GroupScheduleSettings;
