import React, { useState } from 'react';

interface ShiftTemplate {
  name: string;
  start_time: string;
  duration_hours: number;
  days: string;
  weekend_policy_override?: string;
  required_roles?: string[];
  description?: string;
}

interface ShiftTemplatesManagerProps {
  templates: ShiftTemplate[];
  onUpdate: (templates: ShiftTemplate[]) => void;
  groupId: number;
}

const ShiftTemplatesManager: React.FC<ShiftTemplatesManagerProps> = ({
  templates,
  onUpdate,
  groupId,
}) => {
  const [editingTemplate, setEditingTemplate] = useState<ShiftTemplate | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(false);

  const defaultTemplate: ShiftTemplate = {
    name: '',
    start_time: '08:00',
    duration_hours: 8,
    days: 'monday,tuesday,wednesday,thursday,friday',
    weekend_policy_override: '',
    required_roles: [],
    description: '',
  };

  const loadTemplatePresets = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/groups/${groupId}/settings/shift-templates`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load template presets');
      }

      const data = await response.json();
      onUpdate([...templates, ...data.templates]);
    } catch (err) {
      console.error('Failed to load template presets:', err);
    } finally {
      setLoading(false);
    }
  };

  const saveTemplate = (template: ShiftTemplate) => {
    if (editingTemplate) {
      // Update existing template
      const updatedTemplates = templates.map((t) =>
        t.name === editingTemplate.name ? template : t
      );
      onUpdate(updatedTemplates);
      setEditingTemplate(null);
    } else {
      // Add new template
      onUpdate([...templates, template]);
      setShowAddForm(false);
    }
  };

  const deleteTemplate = (templateName: string) => {
    if (confirm(`Are you sure you want to delete the "${templateName}" template?`)) {
      const updatedTemplates = templates.filter((t) => t.name !== templateName);
      onUpdate(updatedTemplates);
    }
  };

  const duplicateTemplate = (template: ShiftTemplate) => {
    const newTemplate = {
      ...template,
      name: `${template.name} (Copy)`,
    };
    onUpdate([...templates, newTemplate]);
  };

  const formatDays = (days: string) => {
    const dayNames = {
      monday: 'Mon',
      tuesday: 'Tue',
      wednesday: 'Wed',
      thursday: 'Thu',
      friday: 'Fri',
      saturday: 'Sat',
      sunday: 'Sun',
    };
    
    return days
      .split(',')
      .map((day) => dayNames[day.trim() as keyof typeof dayNames] || day)
      .join(', ');
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h4 className="text-md font-medium text-gray-900">Shift Templates</h4>
        <div className="flex space-x-2">
          <button
            onClick={loadTemplatePresets}
            disabled={loading}
            className="px-3 py-1 text-sm font-medium text-blue-600 bg-white border border-blue-600 rounded-md hover:bg-blue-50 transition-colors disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Load Presets'}
          </button>
          <button
            onClick={() => setShowAddForm(true)}
            className="px-3 py-1 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 transition-colors"
          >
            Add Template
          </button>
        </div>
      </div>

      {/* Template List */}
      <div className="space-y-2">
        {templates.map((template) => (
          <div
            key={template.name}
            className="border border-gray-200 rounded-lg p-4 bg-white hover:bg-gray-50 transition-colors"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <h5 className="font-medium text-gray-900">{template.name}</h5>
                {template.description && (
                  <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                )}
                <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-500">
                  <span>
                    <strong>Time:</strong> {formatTime(template.start_time)} ({template.duration_hours}h)
                  </span>
                  <span>
                    <strong>Days:</strong> {formatDays(template.days)}
                  </span>
                  {template.required_roles && template.required_roles.length > 0 && (
                    <span>
                      <strong>Roles:</strong> {template.required_roles.join(', ')}
                    </span>
                  )}
                  {template.weekend_policy_override && (
                    <span>
                      <strong>Weekend Policy:</strong> {template.weekend_policy_override}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex space-x-2 ml-4">
                <button
                  onClick={() => setEditingTemplate(template)}
                  className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                  title="Edit Template"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button
                  onClick={() => duplicateTemplate(template)}
                  className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                  title="Duplicate Template"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
                <button
                  onClick={() => deleteTemplate(template.name)}
                  className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                  title="Delete Template"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        ))}

        {templates.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <p>No shift templates defined.</p>
            <p className="text-sm">Click "Add Template" or "Load Presets" to get started.</p>
          </div>
        )}
      </div>

      {/* Add/Edit Template Form */}
      {(showAddForm || editingTemplate) && (
        <TemplateForm
          template={editingTemplate || defaultTemplate}
          onSave={saveTemplate}
          onCancel={() => {
            setShowAddForm(false);
            setEditingTemplate(null);
          }}
          isEditing={!!editingTemplate}
        />
      )}
    </div>
  );
};

interface TemplateFormProps {
  template: ShiftTemplate;
  onSave: (template: ShiftTemplate) => void;
  onCancel: () => void;
  isEditing: boolean;
}

const TemplateForm: React.FC<TemplateFormProps> = ({
  template,
  onSave,
  onCancel,
  isEditing,
}) => {
  const [formData, setFormData] = useState<ShiftTemplate>(template);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const dayOptions = [
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
    { value: 'friday', label: 'Friday' },
    { value: 'saturday', label: 'Saturday' },
    { value: 'sunday', label: 'Sunday' },
  ];

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Template name is required';
    }

    if (!formData.start_time) {
      newErrors.start_time = 'Start time is required';
    }

    if (formData.duration_hours < 1 || formData.duration_hours > 48) {
      newErrors.duration_hours = 'Duration must be between 1 and 48 hours';
    }

    if (!formData.days) {
      newErrors.days = 'At least one day must be selected';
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

  const updateFormData = (updates: Partial<ShiftTemplate>) => {
    setFormData({ ...formData, ...updates });
  };

  const toggleDay = (day: string) => {
    const currentDays = formData.days.split(',').map(d => d.trim());
    const newDays = currentDays.includes(day)
      ? currentDays.filter(d => d !== day)
      : [...currentDays, day];
    updateFormData({ days: newDays.join(',') });
  };

  return (
    <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
      <h5 className="font-medium text-gray-900 mb-4">
        {isEditing ? 'Edit Template' : 'Add New Template'}
      </h5>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Template Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => updateFormData({ name: e.target.value })}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.name ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="e.g., Day Shift, Night Shift"
            />
            {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <input
              type="text"
              value={formData.description || ''}
              onChange={(e) => updateFormData({ description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Optional description"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Time *
            </label>
            <input
              type="time"
              value={formData.start_time}
              onChange={(e) => updateFormData({ start_time: e.target.value })}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.start_time ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            {errors.start_time && <p className="text-sm text-red-600 mt-1">{errors.start_time}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Duration (hours) *
            </label>
            <input
              type="number"
              min="1"
              max="48"
              step="0.5"
              value={formData.duration_hours}
              onChange={(e) => updateFormData({ duration_hours: parseFloat(e.target.value) })}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.duration_hours ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            {errors.duration_hours && <p className="text-sm text-red-600 mt-1">{errors.duration_hours}</p>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Days of Week *
          </label>
          <div className="flex flex-wrap gap-2">
            {dayOptions.map((day) => {
              const isSelected = formData.days.split(',').map(d => d.trim()).includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleDay(day.value)}
                  className={`px-3 py-1 text-sm font-medium rounded-md border transition-colors ${
                    isSelected
                      ? 'bg-blue-100 border-blue-300 text-blue-800'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
          {errors.days && <p className="text-sm text-red-600 mt-1">{errors.days}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Weekend Policy Override
          </label>
          <select
            value={formData.weekend_policy_override || ''}
            onChange={(e) => updateFormData({ weekend_policy_override: e.target.value || undefined })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Use default weekend policy</option>
            <option value="fri_sat_sun">Friday-Sunday</option>
            <option value="sat_sun">Saturday-Sunday</option>
            <option value="sun_only">Sunday Only</option>
            <option value="no_weekends">No Weekends</option>
          </select>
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
            {isEditing ? 'Update Template' : 'Add Template'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ShiftTemplatesManager;
