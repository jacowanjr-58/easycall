import React, { useState, useEffect } from 'react';

interface RoleRequirement {
  role_id: number;
  role_name: string;
  minimum_count: number;
  maximum_count?: number;
  priority: 'required' | 'preferred' | 'optional';
  qualifications: string[];
  shift_specific: boolean;
  notes?: string;
}

interface RoleRequirementsManagerProps {
  requirements: Record<string, RoleRequirement>;
  onUpdate: (requirements: Record<string, RoleRequirement>) => void;
  groupId: number;
}

const RoleRequirementsManager: React.FC<RoleRequirementsManagerProps> = ({
  requirements,
  onUpdate,
  groupId,
}) => {
  const [availableRoles, setAvailableRoles] = useState<Array<{ id: number; name: string }>>([]);
  const [editingRole, setEditingRole] = useState<RoleRequirement | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAvailableRoles();
  }, [groupId]);

  const loadAvailableRoles = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/groups/${groupId}/settings/role-requirements`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load available roles');
      }

      const data = await response.json();
      setAvailableRoles(data.available_roles || []);
    } catch (err) {
      console.error('Failed to load available roles:', err);
    } finally {
      setLoading(false);
    }
  };

  const getDefaultRequirement = (): RoleRequirement => ({
    role_id: 0,
    role_name: '',
    minimum_count: 1,
    maximum_count: undefined,
    priority: 'required',
    qualifications: [],
    shift_specific: false,
    notes: '',
  });

  const saveRequirement = (requirement: RoleRequirement) => {
    const key = requirement.role_id.toString();
    const updatedRequirements = {
      ...requirements,
      [key]: requirement,
    };
    onUpdate(updatedRequirements);
    setEditingRole(null);
    setShowAddForm(false);
  };

  const deleteRequirement = (roleId: number) => {
    const roleName = requirements[roleId.toString()]?.role_name || 'this role';
    if (confirm(`Are you sure you want to remove requirements for ${roleName}?`)) {
      const updatedRequirements = { ...requirements };
      delete updatedRequirements[roleId.toString()];
      onUpdate(updatedRequirements);
    }
  };

  const getRoleColor = (priority: string) => {
    switch (priority) {
      case 'required':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'preferred':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'optional':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getUnusedRoles = () => {
    const usedRoleIds = Object.values(requirements).map(req => req.role_id);
    return availableRoles.filter(role => !usedRoleIds.includes(role.id));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h4 className="text-md font-medium text-gray-900">Role Requirements</h4>
        <button
          onClick={() => setShowAddForm(true)}
          disabled={getUnusedRoles().length === 0}
          className="px-3 py-1 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Add Role Requirement
        </button>
      </div>

      {/* Requirements List */}
      <div className="space-y-3">
        {Object.values(requirements).map((requirement) => (
          <div
            key={requirement.role_id}
            className="border border-gray-200 rounded-lg p-4 bg-white hover:bg-gray-50 transition-colors"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h5 className="font-medium text-gray-900">{requirement.role_name}</h5>
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full border ${getRoleColor(requirement.priority)}`}
                  >
                    {requirement.priority.charAt(0).toUpperCase() + requirement.priority.slice(1)}
                  </span>
                  {requirement.shift_specific && (
                    <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full border border-blue-200">
                      Shift Specific
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-2">
                  <div>
                    <strong>Count:</strong> {requirement.minimum_count}
                    {requirement.maximum_count && requirement.maximum_count !== requirement.minimum_count
                      ? ` - ${requirement.maximum_count}`
                      : ''} per shift
                  </div>
                  {requirement.qualifications.length > 0 && (
                    <div>
                      <strong>Qualifications:</strong> {requirement.qualifications.join(', ')}
                    </div>
                  )}
                </div>

                {requirement.notes && (
                  <p className="text-sm text-gray-600 italic">{requirement.notes}</p>
                )}
              </div>

              <div className="flex space-x-2 ml-4">
                <button
                  onClick={() => setEditingRole(requirement)}
                  className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                  title="Edit Requirement"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button
                  onClick={() => deleteRequirement(requirement.role_id)}
                  className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                  title="Remove Requirement"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        ))}

        {Object.keys(requirements).length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <p>No role requirements configured.</p>
            <p className="text-sm">Click "Add Role Requirement" to define staffing requirements.</p>
          </div>
        )}
      </div>

      {/* Priority Legend */}
      {Object.keys(requirements).length > 0 && (
        <div className="bg-gray-50 rounded-lg p-3">
          <h5 className="text-sm font-medium text-gray-900 mb-2">Priority Levels</h5>
          <div className="flex flex-wrap gap-4 text-xs">
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-red-100 border border-red-200"></div>
              <span className="text-gray-600">Required - Must be filled</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-yellow-100 border border-yellow-200"></div>
              <span className="text-gray-600">Preferred - Should be filled if possible</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-green-100 border border-green-200"></div>
              <span className="text-gray-600">Optional - Fill if extra capacity available</span>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Form */}
      {(showAddForm || editingRole) && (
        <RequirementForm
          requirement={editingRole || getDefaultRequirement()}
          availableRoles={editingRole ? availableRoles : getUnusedRoles()}
          onSave={saveRequirement}
          onCancel={() => {
            setShowAddForm(false);
            setEditingRole(null);
          }}
          isEditing={!!editingRole}
        />
      )}
    </div>
  );
};

interface RequirementFormProps {
  requirement: RoleRequirement;
  availableRoles: Array<{ id: number; name: string }>;
  onSave: (requirement: RoleRequirement) => void;
  onCancel: () => void;
  isEditing: boolean;
}

const RequirementForm: React.FC<RequirementFormProps> = ({
  requirement,
  availableRoles,
  onSave,
  onCancel,
  isEditing,
}) => {
  const [formData, setFormData] = useState<RoleRequirement>(requirement);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [newQualification, setNewQualification] = useState('');

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!isEditing && formData.role_id === 0) {
      newErrors.role_id = 'Please select a role';
    }

    if (formData.minimum_count < 0) {
      newErrors.minimum_count = 'Minimum count cannot be negative';
    }

    if (formData.maximum_count && formData.maximum_count < formData.minimum_count) {
      newErrors.maximum_count = 'Maximum count must be greater than or equal to minimum count';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSave(formData);
    }
  };

  const updateFormData = (updates: Partial<RoleRequirement>) => {
    setFormData({ ...formData, ...updates });
  };

  const handleRoleChange = (roleId: number) => {
    const selectedRole = availableRoles.find(role => role.id === roleId);
    if (selectedRole) {
      updateFormData({
        role_id: roleId,
        role_name: selectedRole.name,
      });
    }
  };

  const addQualification = () => {
    if (newQualification.trim() && !formData.qualifications.includes(newQualification.trim())) {
      updateFormData({
        qualifications: [...formData.qualifications, newQualification.trim()],
      });
      setNewQualification('');
    }
  };

  const removeQualification = (qualification: string) => {
    updateFormData({
      qualifications: formData.qualifications.filter(q => q !== qualification),
    });
  };

  return (
    <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
      <h5 className="font-medium text-gray-900 mb-4">
        {isEditing ? 'Edit Role Requirement' : 'Add Role Requirement'}
      </h5>

      <form onSubmit={handleSubmit} className="space-y-4">
        {!isEditing && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role *
            </label>
            <select
              value={formData.role_id}
              onChange={(e) => handleRoleChange(parseInt(e.target.value))}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.role_id ? 'border-red-300' : 'border-gray-300'
              }`}
            >
              <option value={0}>Select a role...</option>
              {availableRoles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
            {errors.role_id && <p className="text-sm text-red-600 mt-1">{errors.role_id}</p>}
          </div>
        )}

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Minimum Count *
            </label>
            <input
              type="number"
              min="0"
              max="50"
              value={formData.minimum_count}
              onChange={(e) => updateFormData({ minimum_count: parseInt(e.target.value) || 0 })}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.minimum_count ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            {errors.minimum_count && <p className="text-sm text-red-600 mt-1">{errors.minimum_count}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Maximum Count
            </label>
            <input
              type="number"
              min="0"
              max="50"
              value={formData.maximum_count || ''}
              onChange={(e) => updateFormData({ maximum_count: e.target.value ? parseInt(e.target.value) : undefined })}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.maximum_count ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="Optional"
            />
            {errors.maximum_count && <p className="text-sm text-red-600 mt-1">{errors.maximum_count}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Priority *
            </label>
            <select
              value={formData.priority}
              onChange={(e) => updateFormData({ priority: e.target.value as 'required' | 'preferred' | 'optional' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="required">Required</option>
              <option value="preferred">Preferred</option>
              <option value="optional">Optional</option>
            </select>
          </div>
        </div>

        <div>
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={formData.shift_specific}
              onChange={(e) => updateFormData({ shift_specific: e.target.checked })}
              className="rounded border-gray-300 focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-gray-700">Shift-specific requirements</span>
          </label>
          <p className="text-xs text-gray-500 mt-1">
            If checked, requirements can vary by individual shifts rather than applying to all shifts
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Required Qualifications
          </label>
          <div className="space-y-2">
            {formData.qualifications.map((qualification, index) => (
              <div key={index} className="flex items-center justify-between bg-white border border-gray-200 rounded-md px-3 py-2">
                <span className="text-sm text-gray-700">{qualification}</span>
                <button
                  type="button"
                  onClick={() => removeQualification(qualification)}
                  className="text-red-500 hover:text-red-700 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
            <div className="flex space-x-2">
              <input
                type="text"
                value={newQualification}
                onChange={(e) => setNewQualification(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addQualification())}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Add qualification (e.g., 'Board Certified', 'ICU Experience')"
              />
              <button
                type="button"
                onClick={addQualification}
                className="px-3 py-2 text-sm font-medium text-blue-600 bg-white border border-blue-600 rounded-md hover:bg-blue-50 transition-colors"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Notes
          </label>
          <textarea
            value={formData.notes || ''}
            onChange={(e) => updateFormData({ notes: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Additional notes about this role requirement"
          />
        </div>

        <div className="flex justify-end space-x-2 pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 transition-colors"
          >
            {isEditing ? 'Update Requirement' : 'Add Requirement'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default RoleRequirementsManager;
