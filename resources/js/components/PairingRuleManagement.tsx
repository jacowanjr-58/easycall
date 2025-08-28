import React, { useState, useEffect } from 'react';

interface Role {
  id: number;
  name: string;
}

interface PairingRule {
  id: number;
  role_id: number;
  role_name: string;
  requires_pairing_with: string;
  requires_pairing_display: string;
  pairing_method: string;
  max_pairs_per_supervisor: number;
  strict_pairing: boolean;
  pairing_preferences: any;
}

interface PairingRuleManagementProps {
  groupId: number;
  groupName: string;
  onRulesUpdated?: () => void;
}

const PairingRuleManagement: React.FC<PairingRuleManagementProps> = ({ 
  groupId, 
  groupName, 
  onRulesUpdated 
}) => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [pairingRules, setPairingRules] = useState<PairingRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRule, setEditingRule] = useState<PairingRule | null>(null);
  const [formData, setFormData] = useState({
    role_id: '',
    requires_pairing_with: 'md',
    pairing_method: 'preference',
    max_pairs_per_supervisor: 3,
    strict_pairing: false,
  });

  useEffect(() => {
    loadData();
  }, [groupId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [rolesResponse, rulesResponse] = await Promise.all([
        fetch(`/api/groups/${groupId}/roles`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Accept': 'application/json',
          },
        }),
        fetch(`/api/groups/${groupId}/pairing/rules`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Accept': 'application/json',
          },
        })
      ]);

      if (rolesResponse.ok && rulesResponse.ok) {
        const rolesData = await rolesResponse.json();
        const rulesData = await rulesResponse.json();
        
        setRoles(rolesData.roles);
        setPairingRules(rulesData.pairing_rules);
      } else {
        throw new Error('Failed to load data');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      const url = `/api/groups/${groupId}/pairing/rules`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to save pairing rule');
      }

      await loadData();
      resetForm();
      onRulesUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save pairing rule');
    }
  };

  const handleDelete = async (rule: PairingRule) => {
    if (!confirm(`Are you sure you want to delete the pairing rule for "${rule.role_name}"?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/groups/${groupId}/pairing/rules/${rule.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete pairing rule');
      }

      await loadData();
      onRulesUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete pairing rule');
    }
  };

  const resetForm = () => {
    setFormData({
      role_id: '',
      requires_pairing_with: 'md',
      pairing_method: 'preference',
      max_pairs_per_supervisor: 3,
      strict_pairing: false,
    });
    setEditingRule(null);
    setShowAddModal(false);
  };

  const startEdit = (rule: PairingRule) => {
    setEditingRule(rule);
    setFormData({
      role_id: rule.role_id.toString(),
      requires_pairing_with: rule.requires_pairing_with,
      pairing_method: rule.pairing_method,
      max_pairs_per_supervisor: rule.max_pairs_per_supervisor,
      strict_pairing: rule.strict_pairing,
    });
    setShowAddModal(true);
  };

  const getAvailableRoles = () => {
    const usedRoleIds = pairingRules.map(rule => rule.role_id);
    return roles.filter(role => !usedRoleIds.includes(role.id));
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
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium text-gray-900">APP-MD Pairing Rules</h3>
          <p className="text-sm text-gray-500">Configure pairing requirements for {groupName}</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          disabled={getAvailableRoles().length === 0}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
        >
          Add Pairing Rule
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        {pairingRules.length > 0 ? (
          <ul className="divide-y divide-gray-200">
            {pairingRules.map((rule) => (
              <li key={rule.id} className="px-6 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-lg font-medium text-gray-900">{rule.role_name}</h4>
                        <p className="text-sm text-gray-500 mt-1">
                          Must be paired with: <span className="font-medium">{rule.requires_pairing_display}</span>
                        </p>
                        <div className="mt-2 text-sm text-gray-600">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 mr-2">
                            {rule.pairing_method} pairing
                          </span>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 mr-2">
                            Max {rule.max_pairs_per_supervisor} per supervisor
                          </span>
                          {rule.strict_pairing && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              Strict pairing required
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => startEdit(rule)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(rule)}
                          className="text-gray-400 hover:text-red-600"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-center py-12">
            <h3 className="mt-2 text-sm font-medium text-gray-900">No pairing rules</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by creating a pairing rule for roles that require supervision.</p>
          </div>
        )}
      </div>

      {/* Add/Edit Pairing Rule Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingRule ? 'Edit Pairing Rule' : 'Add Pairing Rule'}
              </h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Role *
                  </label>
                  <select
                    value={formData.role_id}
                    onChange={(e) => setFormData({ ...formData, role_id: e.target.value })}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    required
                    disabled={editingRule !== null}
                  >
                    <option value="">Select a role</option>
                    {editingRule ? (
                      <option value={editingRule.role_id}>{editingRule.role_name}</option>
                    ) : (
                      getAvailableRoles().map(role => (
                        <option key={role.id} value={role.id}>{role.name}</option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Must be paired with *
                  </label>
                  <select
                    value={formData.requires_pairing_with}
                    onChange={(e) => setFormData({ ...formData, requires_pairing_with: e.target.value })}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    required
                  >
                    <option value="md">Medical Doctor (MD)</option>
                    <option value="app">Advanced Practice Provider (NP/PA)</option>
                    <option value="rn">Registered Nurse (RN)</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pairing Method
                  </label>
                  <select
                    value={formData.pairing_method}
                    onChange={(e) => setFormData({ ...formData, pairing_method: e.target.value })}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  >
                    <option value="preference">User Preference Based</option>
                    <option value="automatic">Automatic Assignment</option>
                    <option value="fixed">Fixed Assignments</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max pairs per supervisor
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.max_pairs_per_supervisor}
                    onChange={(e) => setFormData({ ...formData, max_pairs_per_supervisor: parseInt(e.target.value) })}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.strict_pairing}
                      onChange={(e) => setFormData({ ...formData, strict_pairing: e.target.checked })}
                      className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">
                      Strict pairing required (can't be scheduled without pair)
                    </span>
                  </label>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    {editingRule ? 'Update Rule' : 'Create Rule'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PairingRuleManagement;
