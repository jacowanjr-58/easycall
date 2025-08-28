import React, { useState, useEffect } from 'react';
import UserInvitationManagement from './UserInvitationManagement';

interface User {
  id: number;
  name: string;
  email: string;
  group_role: string;
  can_be_scheduled: boolean;
  role_preferences: Record<number, RolePreference>;
}

interface RolePreference {
  role_name: string;
  has_preferences: boolean;
  willing_to_serve: boolean;
  contact_methods: ContactMethod[];
  availability: any[];
  escalation_rules: any[];
}

interface ContactMethod {
  type: 'phone' | 'text' | 'pager' | 'other';
  value: string;
  is_primary: boolean;
}

interface Role {
  id: number;
  name: string;
}

interface AdminPreferenceManagementProps {
  groupId: number;
  groupName: string;
}

const AdminPreferenceManagement: React.FC<AdminPreferenceManagementProps> = ({ 
  groupId, 
  groupName 
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPreferenceModal, setShowPreferenceModal] = useState(false);
  const [preferenceForm, setPreferenceForm] = useState<any>({});
  const [activeTab, setActiveTab] = useState<'users' | 'invitations'>('users');

  useEffect(() => {
    loadData();
  }, [groupId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/groups/${groupId}/admin/preferences`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load user preferences');
      }

      const data = await response.json();
      setUsers(data.users);
      setRoles(data.roles);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const openPreferenceModal = (user: User, role: Role) => {
    setSelectedUser(user);
    setSelectedRole(role);
    const currentPrefs = user.role_preferences[role.id];
    
    setPreferenceForm({
      willing_to_serve: currentPrefs?.willing_to_serve ?? false,
      contact_methods: currentPrefs?.contact_methods ?? [],
      availability: currentPrefs?.availability ?? [],
      escalation_rules: currentPrefs?.escalation_rules ?? [],
      opt_out_reason: '',
    });
    
    setShowPreferenceModal(true);
  };

  const handleSavePreferences = async () => {
    if (!selectedUser || !selectedRole) return;

    try {
      const response = await fetch(`/api/groups/${groupId}/admin/users/${selectedUser.id}/preferences`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role_id: selectedRole.id,
          preferences: preferenceForm,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to save preferences');
      }

      await loadData();
      setShowPreferenceModal(false);
      setSelectedUser(null);
      setSelectedRole(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences');
    }
  };

  const toggleUserScheduling = async (user: User) => {
    try {
      const response = await fetch(`/api/groups/${groupId}/admin/users/${user.id}/settings`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          can_be_scheduled: !user.can_be_scheduled,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update user settings');
      }

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user settings');
    }
  };

  const addContactMethod = () => {
    setPreferenceForm({
      ...preferenceForm,
      contact_methods: [
        ...preferenceForm.contact_methods,
        { type: 'phone', value: '', is_primary: false }
      ]
    });
  };

  const updateContactMethod = (index: number, field: string, value: any) => {
    const updated = [...preferenceForm.contact_methods];
    updated[index] = { ...updated[index], [field]: value };
    setPreferenceForm({ ...preferenceForm, contact_methods: updated });
  };

  const removeContactMethod = (index: number) => {
    const updated = preferenceForm.contact_methods.filter((_: any, i: number) => i !== index);
    setPreferenceForm({ ...preferenceForm, contact_methods: updated });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('users')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'users'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            User Management
          </button>
          <button
            onClick={() => setActiveTab('invitations')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'invitations'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            User Invitations
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900">User Preference Management</h3>
            <p className="text-sm text-gray-500">Manage all user preferences for {groupName}</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}
          
          {/* existing user management content will continue here */}

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <div className="px-4 py-5 sm:p-6">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  {roles.map(role => (
                    <th key={role.id} className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {role.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map(user => (
                  <tr key={user.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{user.name}</div>
                        <div className="text-sm text-gray-500">{user.email}</div>
                        <div className="text-xs text-gray-400">{user.group_role}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => toggleUserScheduling(user)}
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          user.can_be_scheduled
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {user.can_be_scheduled ? 'Schedulable' : 'Not Schedulable'}
                      </button>
                    </td>
                    {roles.map(role => {
                      const prefs = user.role_preferences[role.id];
                      return (
                        <td key={role.id} className="px-6 py-4 whitespace-nowrap text-center">
                          <button
                            onClick={() => openPreferenceModal(user, role)}
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                              prefs?.has_preferences
                                ? prefs.willing_to_serve
                                  ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                  : 'bg-red-100 text-red-800 hover:bg-red-200'
                                : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                            }`}
                          >
                            {prefs?.has_preferences 
                              ? (prefs.willing_to_serve ? 'Willing' : 'Opted Out')
                              : 'Not Set'
                            }
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Preference Edit Modal */}
      {showPreferenceModal && selectedUser && selectedRole && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Edit Preferences: {selectedUser.name} - {selectedRole.name}
              </h3>
              
              <div className="space-y-6">
                {/* Willing to Serve */}
                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={preferenceForm.willing_to_serve}
                      onChange={(e) => setPreferenceForm({
                        ...preferenceForm,
                        willing_to_serve: e.target.checked
                      })}
                      className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm font-medium text-gray-700">
                      Willing to serve in this role
                    </span>
                  </label>
                </div>

                {/* Opt-out reason */}
                {!preferenceForm.willing_to_serve && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Opt-out Reason
                    </label>
                    <input
                      type="text"
                      value={preferenceForm.opt_out_reason}
                      onChange={(e) => setPreferenceForm({
                        ...preferenceForm,
                        opt_out_reason: e.target.value
                      })}
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      placeholder="Optional reason for opting out"
                    />
                  </div>
                )}

                {/* Contact Methods - only if willing to serve */}
                {preferenceForm.willing_to_serve && (
                  <div>
                    <div className="flex justify-between items-center mb-3">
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
                      {preferenceForm.contact_methods.map((method: ContactMethod, index: number) => (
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

                {/* Action Buttons */}
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowPreferenceModal(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePreferences}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
                  >
                    Save Preferences
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
        </div>
      )}

      {activeTab === 'invitations' && (
        <UserInvitationManagement />
      )}
    </div>
  );
};

export default AdminPreferenceManagement;
