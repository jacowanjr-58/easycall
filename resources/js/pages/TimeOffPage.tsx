import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

interface TimeOffRequest {
  id: number;
  user_id: number;
  schedule_id: number;
  schedule_name: string;
  type: 'vacation' | 'sick_leave' | 'personal' | 'conference' | 'emergency' | 'other';
  start_date: string;
  end_date: string;
  start_time?: string;
  end_time?: string;
  is_partial_day: boolean;
  reason: string;
  status: 'pending' | 'approved' | 'denied' | 'cancelled';
  requested_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
  admin_notes?: string;
  requires_coverage: boolean;
  coverage_arranged: boolean;
  coverage_provider?: string;
  emergency_contact_notified: boolean;
}

interface ScheduleOption {
  id: number;
  name: string;
  user_role: 'admin' | 'member' | 'readonly';
}

const TimeOffPage: React.FC = () => {
  const { user, token } = useAuth();
  const [requests, setRequests] = useState<TimeOffRequest[]>([]);
  const [schedules, setSchedules] = useState<ScheduleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'my_requests' | 'pending_approvals'>('my_requests');

  // Form state
  const [selectedSchedule, setSelectedSchedule] = useState<number | null>(null);
  const [requestType, setRequestType] = useState<TimeOffRequest['type']>('vacation');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [isPartialDay, setIsPartialDay] = useState(false);
  const [reason, setReason] = useState('');
  const [requiresCoverage, setRequiresCoverage] = useState(true);
  const [coverageProvider, setCoverageProvider] = useState('');
  const [emergencyContactNotified, setEmergencyContactNotified] = useState(false);

  const timeOffTypes = [
    { value: 'vacation', label: 'Vacation', icon: '🏖️' },
    { value: 'sick_leave', label: 'Sick Leave', icon: '🤒' },
    { value: 'personal', label: 'Personal Day', icon: '👤' },
    { value: 'conference', label: 'Conference/Training', icon: '📚' },
    { value: 'emergency', label: 'Emergency', icon: '🚨' },
    { value: 'other', label: 'Other', icon: '📝' }
  ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [requestsResponse, schedulesResponse] = await Promise.all([
        axios.get('/api/time-off-requests', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('/api/my-schedules', {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      setRequests(requestsResponse.data.requests);
      setSchedules(schedulesResponse.data.schedules);
    } catch (error: any) {
      console.error('Failed to fetch data:', error);
      // Mock data for development
      setRequests([
        {
          id: 1,
          user_id: 1,
          schedule_id: 1,
          schedule_name: 'Metro General Emergency Department',
          type: 'vacation',
          start_date: '2024-03-15',
          end_date: '2024-03-20',
          is_partial_day: false,
          reason: 'Family vacation to Hawaii',
          status: 'pending',
          requested_at: '2024-02-15T10:30:00Z',
          requires_coverage: true,
          coverage_arranged: true,
          coverage_provider: 'Dr. Smith',
          emergency_contact_notified: false
        },
        {
          id: 2,
          user_id: 1,
          schedule_id: 1,
          schedule_name: 'Metro General Emergency Department',
          type: 'conference',
          start_date: '2024-04-10',
          end_date: '2024-04-12',
          is_partial_day: false,
          reason: 'Emergency Medicine Conference - Chicago',
          status: 'approved',
          requested_at: '2024-02-01T14:20:00Z',
          reviewed_at: '2024-02-02T09:15:00Z',
          reviewed_by: 'Dr. Sarah Chen',
          admin_notes: 'Conference approved. Continuing education credits will be tracked.',
          requires_coverage: true,
          coverage_arranged: true,
          coverage_provider: 'Dr. Johnson',
          emergency_contact_notified: false
        }
      ]);
      
      setSchedules([
        { id: 1, name: 'Metro General Emergency Department', user_role: 'member' },
        { id: 2, name: 'Northside Family Medicine', user_role: 'admin' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRequest = async () => {
    if (!selectedSchedule || !startDate || !endDate || !reason.trim()) {
      return;
    }

    setSubmitting(true);
    try {
      const requestData = {
        schedule_id: selectedSchedule,
        type: requestType,
        start_date: startDate,
        end_date: endDate,
        start_time: isPartialDay ? startTime : null,
        end_time: isPartialDay ? endTime : null,
        is_partial_day: isPartialDay,
        reason: reason.trim(),
        requires_coverage: requiresCoverage,
        coverage_provider: coverageProvider.trim() || null,
        emergency_contact_notified: emergencyContactNotified
      };

      const response = await axios.post('/api/time-off-requests', requestData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Add to local state
      setRequests(prev => [response.data.request, ...prev]);
      
      // Reset form
      setSelectedSchedule(null);
      setRequestType('vacation');
      setStartDate('');
      setEndDate('');
      setStartTime('');
      setEndTime('');
      setIsPartialDay(false);
      setReason('');
      setRequiresCoverage(true);
      setCoverageProvider('');
      setEmergencyContactNotified(false);
      setShowRequestModal(false);
    } catch (error: any) {
      console.error('Failed to submit request:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveRequest = async (requestId: number, adminNotes: string = '') => {
    try {
      await axios.patch(`/api/time-off-requests/${requestId}`, {
        status: 'approved',
        admin_notes: adminNotes
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setRequests(prev => prev.map(req => 
        req.id === requestId 
          ? { 
              ...req, 
              status: 'approved', 
              reviewed_at: new Date().toISOString(),
              reviewed_by: user?.name,
              admin_notes: adminNotes
            }
          : req
      ));
    } catch (error: any) {
      console.error('Failed to approve request:', error);
    }
  };

  const handleDenyRequest = async (requestId: number, adminNotes: string) => {
    try {
      await axios.patch(`/api/time-off-requests/${requestId}`, {
        status: 'denied',
        admin_notes: adminNotes
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setRequests(prev => prev.map(req => 
        req.id === requestId 
          ? { 
              ...req, 
              status: 'denied', 
              reviewed_at: new Date().toISOString(),
              reviewed_by: user?.name,
              admin_notes: adminNotes
            }
          : req
      ));
    } catch (error: any) {
      console.error('Failed to deny request:', error);
    }
  };

  const formatDateRange = (request: TimeOffRequest) => {
    const start = new Date(request.start_date);
    const end = new Date(request.end_date);
    
    if (request.is_partial_day) {
      return `${start.toLocaleDateString()} ${request.start_time} - ${request.end_time}`;
    }
    
    if (start.toDateString() === end.toDateString()) {
      return start.toLocaleDateString();
    }
    
    return `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`;
  };

  const myRequests = requests.filter(req => req.user_id === user?.id);
  const pendingApprovals = requests.filter(req => 
    req.status === 'pending' && 
    schedules.find(s => s.id === req.schedule_id)?.user_role === 'admin'
  );

  const getStatusColor = (status: TimeOffRequest['status']) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'denied': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeIcon = (type: TimeOffRequest['type']) => {
    return timeOffTypes.find(t => t.value === type)?.icon || '📝';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner-enhanced mb-4"></div>
          <p className="text-gray-600">Loading time-off requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="header-enhanced">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl flex items-center justify-center mr-4">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a1 1 0 011-1h6a1 1 0 011 1v4h.5a1 1 0 011 1v8a1 1 0 01-1 1H7a1 1 0 01-1-1V8a1 1 0 011-1H8zM9 5v2h6V5H9z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Time Off Management</h1>
                <p className="text-gray-600">Request and manage vacation, sick leave, and personal time</p>
              </div>
            </div>
            
            <button
              onClick={() => setShowRequestModal(true)}
              className="btn-enhanced"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              New Request
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-8 sm:px-6 lg:px-8">
        <div className="px-4">
          {/* Tabs */}
          <div className="card-enhanced mb-8">
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-8 px-6">
                <button
                  onClick={() => setActiveTab('my_requests')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'my_requests'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  My Requests ({myRequests.length})
                </button>
                {pendingApprovals.length > 0 && (
                  <button
                    onClick={() => setActiveTab('pending_approvals')}
                    className={`py-4 px-1 border-b-2 font-medium text-sm ${
                      activeTab === 'pending_approvals'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    Pending Approvals ({pendingApprovals.length})
                  </button>
                )}
              </nav>
            </div>
          </div>

          {/* Content */}
          {activeTab === 'my_requests' && (
            <div className="space-y-4">
              {myRequests.length === 0 ? (
                <div className="text-center py-12">
                  <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a1 1 0 011-1h6a1 1 0 011 1v4h.5a1 1 0 011 1v8a1 1 0 01-1 1H7a1 1 0 01-1-1V8a1 1 0 011-1H8zM9 5v2h6V5H9z" />
                  </svg>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No time-off requests</h3>
                  <p className="text-gray-600 mb-4">You haven't submitted any time-off requests yet.</p>
                  <button
                    onClick={() => setShowRequestModal(true)}
                    className="btn-enhanced"
                  >
                    Submit Your First Request
                  </button>
                </div>
              ) : (
                myRequests.map(request => (
                  <div key={request.id} className="card-enhanced">
                    <div className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <span className="text-2xl">{getTypeIcon(request.type)}</span>
                            <div>
                              <h3 className="text-lg font-semibold text-gray-900">
                                {timeOffTypes.find(t => t.value === request.type)?.label}
                              </h3>
                              <p className="text-sm text-gray-600">{request.schedule_name}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <span className="text-sm text-gray-500">Date Range:</span>
                              <p className="font-medium">{formatDateRange(request)}</p>
                            </div>
                            <div>
                              <span className="text-sm text-gray-500">Requested:</span>
                              <p className="font-medium">{new Date(request.requested_at).toLocaleDateString()}</p>
                            </div>
                            {request.requires_coverage && (
                              <div>
                                <span className="text-sm text-gray-500">Coverage:</span>
                                <p className="font-medium">
                                  {request.coverage_arranged 
                                    ? `${request.coverage_provider || 'Arranged'}`
                                    : 'Not arranged'
                                  }
                                </p>
                              </div>
                            )}
                          </div>

                          <div className="mb-4">
                            <span className="text-sm text-gray-500">Reason:</span>
                            <p className="font-medium">{request.reason}</p>
                          </div>

                          {request.admin_notes && (
                            <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                              <span className="text-sm text-gray-500">Admin Notes:</span>
                              <p className="font-medium text-blue-900">{request.admin_notes}</p>
                              {request.reviewed_by && request.reviewed_at && (
                                <p className="text-xs text-blue-700 mt-1">
                                  Reviewed by {request.reviewed_by} on {new Date(request.reviewed_at).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="ml-6">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(request.status)}`}>
                            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'pending_approvals' && (
            <div className="space-y-4">
              {pendingApprovals.map(request => (
                <div key={request.id} className="card-enhanced">
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <span className="text-2xl">{getTypeIcon(request.type)}</span>
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                              {timeOffTypes.find(t => t.value === request.type)?.label}
                            </h3>
                            <p className="text-sm text-gray-600">Requested by User #{request.user_id}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                          <div>
                            <span className="text-sm text-gray-500">Date Range:</span>
                            <p className="font-medium">{formatDateRange(request)}</p>
                          </div>
                          <div>
                            <span className="text-sm text-gray-500">Requested:</span>
                            <p className="font-medium">{new Date(request.requested_at).toLocaleDateString()}</p>
                          </div>
                          {request.requires_coverage && (
                            <div>
                              <span className="text-sm text-gray-500">Coverage:</span>
                              <p className="font-medium">
                                {request.coverage_arranged 
                                  ? `${request.coverage_provider || 'Arranged'}`
                                  : 'Not arranged'
                                }
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="mb-4">
                          <span className="text-sm text-gray-500">Reason:</span>
                          <p className="font-medium">{request.reason}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
                      <button
                        onClick={() => {
                          const notes = prompt('Optional admin notes:');
                          if (notes !== null) {
                            handleDenyRequest(request.id, notes);
                          }
                        }}
                        className="px-4 py-2 text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                      >
                        Deny
                      </button>
                      <button
                        onClick={() => {
                          const notes = prompt('Optional admin notes:');
                          if (notes !== null) {
                            handleApproveRequest(request.id, notes);
                          }
                        }}
                        className="btn-enhanced"
                      >
                        Approve
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Request Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="card-enhanced max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Request Time Off</h3>
                <button
                  onClick={() => setShowRequestModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-6">
                {/* Schedule Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Schedule <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedSchedule || ''}
                    onChange={(e) => setSelectedSchedule(Number(e.target.value) || null)}
                    className="input-enhanced w-full"
                    required
                  >
                    <option value="">Select schedule...</option>
                    {schedules.map(schedule => (
                      <option key={schedule.id} value={schedule.id}>
                        {schedule.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Request Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {timeOffTypes.map(type => (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() => setRequestType(type.value as TimeOffRequest['type'])}
                        className={`p-3 border rounded-lg text-left transition-colors ${
                          requestType === type.value
                            ? 'border-blue-500 bg-blue-50 text-blue-900'
                            : 'border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        <div className="flex items-center space-x-2">
                          <span className="text-lg">{type.icon}</span>
                          <span className="font-medium text-sm">{type.label}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Partial Day Toggle */}
                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={isPartialDay}
                      onChange={(e) => setIsPartialDay(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm font-medium text-gray-700">Partial day (specific hours)</span>
                  </label>
                </div>

                {/* Date/Time Selection */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Start Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="input-enhanced w-full"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      End Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="input-enhanced w-full"
                      min={startDate}
                      required
                    />
                  </div>
                  {isPartialDay && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Start Time
                        </label>
                        <input
                          type="time"
                          value={startTime}
                          onChange={(e) => setStartTime(e.target.value)}
                          className="input-enhanced w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          End Time
                        </label>
                        <input
                          type="time"
                          value={endTime}
                          onChange={(e) => setEndTime(e.target.value)}
                          className="input-enhanced w-full"
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* Reason */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reason <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Please explain the reason for your time-off request..."
                    className="input-enhanced w-full min-h-[100px] resize-y"
                    required
                  />
                </div>

                {/* Coverage Options */}
                <div>
                  <label className="flex items-center mb-3">
                    <input
                      type="checkbox"
                      checked={requiresCoverage}
                      onChange={(e) => setRequiresCoverage(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm font-medium text-gray-700">This shift requires coverage</span>
                  </label>
                  
                  {requiresCoverage && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Coverage Provider (optional)
                      </label>
                      <input
                        type="text"
                        value={coverageProvider}
                        onChange={(e) => setCoverageProvider(e.target.value)}
                        placeholder="Name of person covering your shift"
                        className="input-enhanced w-full"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Leave blank if coverage will be arranged by administration
                      </p>
                    </div>
                  )}
                </div>

                {/* Emergency Contact */}
                {requestType === 'emergency' && (
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={emergencyContactNotified}
                        onChange={(e) => setEmergencyContactNotified(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm font-medium text-gray-700">Emergency contact has been notified</span>
                    </label>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-3 mt-8 pt-6 border-t border-gray-200">
                <button
                  onClick={() => setShowRequestModal(false)}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitRequest}
                  disabled={submitting || !selectedSchedule || !startDate || !endDate || !reason.trim()}
                  className="btn-enhanced disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <div className="loading-spinner-enhanced mr-2 w-4 h-4"></div>
                      Submitting...
                    </>
                  ) : (
                    'Submit Request'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimeOffPage;
