import React, { useState, useEffect } from 'react';

interface TimeOffResourceData {
  id: number;
  user_id: number;
  group_id: number;
  type: string;
  start_date: string;
  end_date: string;
  start_time?: string;
  end_time?: string;
  is_partial_day: boolean;
  reason?: string;
  notes?: string;
  status: string;
  approved_by?: number;
  approved_at?: string;
  admin_notes?: string;
  coverage_arrangements?: any[];
  requires_coverage: boolean;
  priority: string;
  notify_emergency_contact: boolean;
  created_at: string;
  updated_at: string;
  type_display: string;
  status_color: string;
  priority_color: string;
  user_name?: string;
  group_name?: string;
  approver_name?: string;
}

interface GroupResourceData {
  id: number;
  name: string;
  description?: string;
  timezone: string;
}

interface TimeOffManagementProps {
  group: GroupResourceData;
  isAdmin: boolean;
}

interface TimeOffFormData {
  type: string;
  start_date: string;
  end_date: string;
  start_time?: string;
  end_time?: string;
  is_partial_day: boolean;
  reason?: string;
  notes?: string;
  requires_coverage: boolean;
  priority: string;
  notify_emergency_contact: boolean;
}

const TIME_OFF_TYPES = [
  { value: 'vacation', label: 'Vacation', icon: '🏖️' },
  { value: 'sick', label: 'Sick Leave', icon: '🤒' },
  { value: 'personal', label: 'Personal Day', icon: '🏠' },
  { value: 'conference', label: 'Conference/Training', icon: '📚' },
  { value: 'emergency', label: 'Emergency Leave', icon: '🚨' },
  { value: 'bereavement', label: 'Bereavement', icon: '💐' },
  { value: 'maternity', label: 'Maternity Leave', icon: '👶' },
  { value: 'paternity', label: 'Paternity Leave', icon: '👨‍👶' },
  { value: 'jury_duty', label: 'Jury Duty', icon: '⚖️' },
  { value: 'military', label: 'Military Leave', icon: '🪖' },
];

const PRIORITY_LEVELS = [
  { value: 'low', label: 'Low', color: 'gray' },
  { value: 'normal', label: 'Normal', color: 'blue' },
  { value: 'high', label: 'High', color: 'orange' },
  { value: 'emergency', label: 'Emergency', color: 'red' },
];

const STATUS_COLORS = {
  pending: 'yellow',
  approved: 'green',
  denied: 'red',
  cancelled: 'gray',
};

export default function TimeOffManagement({ group, isAdmin }: TimeOffManagementProps) {
  const [timeOffs, setTimeOffs] = useState<TimeOffResourceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTimeOff, setEditingTimeOff] = useState<TimeOffResourceData | null>(null);
  const [filter, setFilter] = useState({
    status: 'all',
    user_id: 'all',
    start_date: '',
    end_date: '',
  });

  const [formData, setFormData] = useState<TimeOffFormData>({
    type: 'vacation',
    start_date: '',
    end_date: '',
    start_time: '',
    end_time: '',
    is_partial_day: false,
    reason: '',
    notes: '',
    requires_coverage: true,
    priority: 'normal',
    notify_emergency_contact: false,
  });

  useEffect(() => {
    fetchTimeOffs();
  }, [filter]);

  const fetchTimeOffs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      if (filter.status !== 'all') params.append('status', filter.status);
      if (filter.user_id !== 'all') params.append('user_id', filter.user_id);
      if (filter.start_date) params.append('start_date', filter.start_date);
      if (filter.end_date) params.append('end_date', filter.end_date);

      const response = await fetch(`/api/groups/${group.id}/time-offs?${params}`);
      const data = await response.json();
      
      if (response.ok) {
        setTimeOffs(data.data);
      }
    } catch (error) {
      console.error('Error fetching time-offs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const submitData = {
        ...formData,
        user_id: editingTimeOff?.user_id || 1, // Default to current user
        group_id: group.id,
      };

      const url = editingTimeOff 
        ? `/api/groups/${group.id}/time-offs/${editingTimeOff.id}`
        : `/api/groups/${group.id}/time-offs`;
      
      const method = editingTimeOff ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
        },
        body: JSON.stringify(submitData),
      });

      if (response.ok) {
        setShowForm(false);
        setEditingTimeOff(null);
        resetForm();
        fetchTimeOffs();
      }
    } catch (error) {
      console.error('Error saving time-off:', error);
    }
  };

  const handleApproveOrDeny = async (timeOffId: number, action: 'approve' | 'deny', reason?: string) => {
    try {
      const body = action === 'deny' ? { reason } : {};
      
      const response = await fetch(`/api/groups/${group.id}/time-offs/${timeOffId}/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
        },
        body: JSON.stringify(body),
      });

      if (response.ok) {
        fetchTimeOffs();
      }
    } catch (error) {
      console.error(`Error ${action}ing time-off:`, error);
    }
  };

  const handleCancel = async (timeOffId: number) => {
    try {
      const response = await fetch(`/api/groups/${group.id}/time-offs/${timeOffId}/cancel`, {
        method: 'POST',
        headers: {
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
        },
      });

      if (response.ok) {
        fetchTimeOffs();
      }
    } catch (error) {
      console.error('Error cancelling time-off:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      type: 'vacation',
      start_date: '',
      end_date: '',
      start_time: '',
      end_time: '',
      is_partial_day: false,
      reason: '',
      notes: '',
      requires_coverage: true,
      priority: 'normal',
      notify_emergency_contact: false,
    });
  };

  const startEdit = (timeOff: TimeOffResourceData) => {
    setEditingTimeOff(timeOff);
    setFormData({
      type: timeOff.type,
      start_date: timeOff.start_date,
      end_date: timeOff.end_date,
      start_time: timeOff.start_time || '',
      end_time: timeOff.end_time || '',
      is_partial_day: timeOff.is_partial_day,
      reason: timeOff.reason || '',
      notes: timeOff.notes || '',
      requires_coverage: timeOff.requires_coverage,
      priority: timeOff.priority,
      notify_emergency_contact: timeOff.notify_emergency_contact,
    });
    setShowForm(true);
  };

  const getStatusBadge = (status: string) => {
    const color = STATUS_COLORS[status as keyof typeof STATUS_COLORS] || 'gray';
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-${color}-100 text-${color}-800`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const priorityConfig = PRIORITY_LEVELS.find(p => p.value === priority);
    if (!priorityConfig) return null;
    
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-${priorityConfig.color}-100 text-${priorityConfig.color}-800`}>
        {priorityConfig.label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Time-Off Management</h2>
        <button
          onClick={() => { setShowForm(true); setEditingTimeOff(null); resetForm(); }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Request Time-Off
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={filter.status}
              onChange={(e) => setFilter(prev => ({ ...prev, status: e.target.value }))}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="denied">Denied</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date From</label>
            <input
              type="date"
              value={filter.start_date}
              onChange={(e) => setFilter(prev => ({ ...prev, start_date: e.target.value }))}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date To</label>
            <input
              type="date"
              value={filter.end_date}
              onChange={(e) => setFilter(prev => ({ ...prev, end_date: e.target.value }))}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => setFilter({ status: 'all', user_id: 'all', start_date: '', end_date: '' })}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Time-Off List */}
      <div className="bg-white rounded-lg shadow-sm border">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading time-off requests...</p>
          </div>
        ) : timeOffs.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No time-off requests found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Employee
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Dates
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Priority
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {timeOffs.map((timeOff) => (
                  <tr key={timeOff.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{timeOff.user_name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="mr-2">
                          {TIME_OFF_TYPES.find(t => t.value === timeOff.type)?.icon}
                        </span>
                        <span className="text-sm text-gray-900">{timeOff.type_display}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {timeOff.start_date} to {timeOff.end_date}
                      </div>
                      {timeOff.is_partial_day && (
                        <div className="text-xs text-gray-500">
                          {timeOff.start_time} - {timeOff.end_time}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(timeOff.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getPriorityBadge(timeOff.priority)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      {timeOff.status === 'pending' && isAdmin && (
                        <>
                          <button
                            onClick={() => handleApproveOrDeny(timeOff.id, 'approve')}
                            className="text-green-600 hover:text-green-900"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => {
                              const reason = prompt('Please provide a reason for denial:');
                              if (reason) handleApproveOrDeny(timeOff.id, 'deny', reason);
                            }}
                            className="text-red-600 hover:text-red-900"
                          >
                            Deny
                          </button>
                        </>
                      )}
                      
                      {timeOff.status === 'pending' && (
                        <button
                          onClick={() => startEdit(timeOff)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Edit
                        </button>
                      )}
                      
                      {(timeOff.status === 'approved' || timeOff.status === 'pending') && (
                        <button
                          onClick={() => handleCancel(timeOff.id)}
                          className="text-gray-600 hover:text-gray-900"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Time-Off Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-900">
                {editingTimeOff ? 'Edit Time-Off Request' : 'Request Time-Off'}
              </h3>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    {TIME_OFF_TYPES.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.icon} {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value }))}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    {PRIORITY_LEVELS.map(level => (
                      <option key={level.value} value={level.value}>
                        {level.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                  <input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_partial_day"
                  checked={formData.is_partial_day}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_partial_day: e.target.checked }))}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="is_partial_day" className="ml-2 block text-sm text-gray-900">
                  Partial day time-off
                </label>
              </div>

              {formData.is_partial_day && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                    <input
                      type="time"
                      value={formData.start_time}
                      onChange={(e) => setFormData(prev => ({ ...prev, start_time: e.target.value }))}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                    <input
                      type="time"
                      value={formData.end_time}
                      onChange={(e) => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
                <textarea
                  value={formData.reason}
                  onChange={(e) => setFormData(prev => ({ ...prev, reason: e.target.value }))}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                  placeholder="Please provide a reason for this time-off request..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Additional Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  rows={2}
                  placeholder="Any additional information..."
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="requires_coverage"
                    checked={formData.requires_coverage}
                    onChange={(e) => setFormData(prev => ({ ...prev, requires_coverage: e.target.checked }))}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="requires_coverage" className="ml-2 block text-sm text-gray-900">
                    This time-off requires coverage arrangements
                  </label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="notify_emergency_contact"
                    checked={formData.notify_emergency_contact}
                    onChange={(e) => setFormData(prev => ({ ...prev, notify_emergency_contact: e.target.checked }))}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="notify_emergency_contact" className="ml-2 block text-sm text-gray-900">
                    Notify emergency contact
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  {editingTimeOff ? 'Update Request' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
