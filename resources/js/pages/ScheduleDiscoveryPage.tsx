import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

interface PublicSchedule {
  id: number;
  name: string;
  description: string;
  specialty: string;
  location: string;
  hospital_affiliation: string;
  creator_name: string;
  member_count: number;
  requires_approval: boolean;
  is_public: boolean;
  tags: string[];
  created_at: string;
  schedule_type: 'hospital' | 'clinic' | 'private_practice' | 'urgent_care' | 'emergency' | 'other';
  average_shifts_per_week: number;
  shift_duration_hours: number;
  coverage_model: '24/7' | 'business_hours' | 'on_call' | 'flexible';
}

interface JoinRequest {
  id: number;
  schedule_id: number;
  schedule_name: string;
  status: 'pending' | 'approved' | 'denied';
  requested_at: string;
  message: string;
}

const ScheduleDiscoveryPage: React.FC = () => {
  const { user, token } = useAuth();
  const [schedules, setSchedules] = useState<PublicSchedule[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedCoverage, setSelectedCoverage] = useState('');
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<PublicSchedule | null>(null);
  const [joinMessage, setJoinMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const specialties = [
    'Emergency Medicine', 'Internal Medicine', 'Family Medicine', 'Pediatrics',
    'Surgery', 'Cardiology', 'Orthopedics', 'Neurology', 'Anesthesiology',
    'Radiology', 'Pathology', 'Psychiatry', 'Dermatology', 'Oncology'
  ];

  const scheduleTypes = [
    { value: 'hospital', label: 'Hospital' },
    { value: 'clinic', label: 'Clinic' },
    { value: 'private_practice', label: 'Private Practice' },
    { value: 'urgent_care', label: 'Urgent Care' },
    { value: 'emergency', label: 'Emergency Department' },
    { value: 'other', label: 'Other' }
  ];

  const coverageModels = [
    { value: '24/7', label: '24/7 Coverage' },
    { value: 'business_hours', label: 'Business Hours' },
    { value: 'on_call', label: 'On-Call' },
    { value: 'flexible', label: 'Flexible' }
  ];

  useEffect(() => {
    fetchSchedules();
    fetchJoinRequests();
  }, []);

  const fetchSchedules = async () => {
    try {
      const response = await axios.get('/api/schedules/public', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSchedules(response.data.schedules);
    } catch (error: any) {
      console.error('Failed to fetch schedules:', error);
      // Mock data for development
      setSchedules([
        {
          id: 1,
          name: 'Metro General Emergency Department',
          description: 'Busy Level 1 trauma center emergency department seeking experienced emergency physicians and PAs.',
          specialty: 'Emergency Medicine',
          location: 'Downtown Metro City',
          hospital_affiliation: 'Metro General Hospital',
          creator_name: 'Dr. Sarah Chen',
          member_count: 24,
          requires_approval: true,
          is_public: true,
          tags: ['trauma', 'emergency', 'fast-paced', 'teaching'],
          created_at: '2024-01-15',
          schedule_type: 'emergency',
          average_shifts_per_week: 4,
          shift_duration_hours: 12,
          coverage_model: '24/7'
        },
        {
          id: 2,
          name: 'Northside Family Medicine',
          description: 'Community-focused family practice with emphasis on preventive care and patient relationships.',
          specialty: 'Family Medicine',
          location: 'Northside Community',
          hospital_affiliation: 'Northside Medical Center',
          creator_name: 'Dr. Michael Rodriguez',
          member_count: 8,
          requires_approval: false,
          is_public: true,
          tags: ['family', 'preventive', 'community', 'primary-care'],
          created_at: '2024-02-01',
          schedule_type: 'clinic',
          average_shifts_per_week: 5,
          shift_duration_hours: 8,
          coverage_model: 'business_hours'
        },
        {
          id: 3,
          name: 'Pediatric ICU Coverage',
          description: 'Specialized pediatric intensive care unit requiring board-certified pediatric intensivists and experienced PAs.',
          specialty: 'Pediatrics',
          location: 'Children\'s Hospital',
          hospital_affiliation: 'Children\'s Medical Center',
          creator_name: 'Dr. Lisa Park',
          member_count: 12,
          requires_approval: true,
          is_public: true,
          tags: ['pediatric', 'intensive-care', 'critical', 'specialized'],
          created_at: '2024-01-20',
          schedule_type: 'hospital',
          average_shifts_per_week: 3,
          shift_duration_hours: 12,
          coverage_model: '24/7'
        },
        {
          id: 4,
          name: 'Westside Urgent Care Network',
          description: 'Multi-location urgent care network providing convenient care for non-emergency conditions.',
          specialty: 'Urgent Care',
          location: 'Multiple Westside Locations',
          hospital_affiliation: 'Westside Health System',
          creator_name: 'Dr. James Wilson',
          member_count: 16,
          requires_approval: false,
          is_public: true,
          tags: ['urgent-care', 'multi-location', 'flexible', 'fast-paced'],
          created_at: '2024-02-10',
          schedule_type: 'urgent_care',
          average_shifts_per_week: 4,
          shift_duration_hours: 10,
          coverage_model: 'business_hours'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchJoinRequests = async () => {
    try {
      const response = await axios.get('/api/schedule-requests', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setJoinRequests(response.data.requests);
    } catch (error: any) {
      // Mock data for development
      setJoinRequests([
        {
          id: 1,
          schedule_id: 1,
          schedule_name: 'Metro General Emergency Department',
          status: 'pending',
          requested_at: '2024-02-15',
          message: 'I have 5 years of emergency medicine experience and am board certified.'
        }
      ]);
    }
  };

  const handleJoinRequest = async () => {
    if (!selectedSchedule) return;

    setSubmitting(true);
    try {
      await axios.post('/api/schedule-requests', {
        schedule_id: selectedSchedule.id,
        message: joinMessage
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Update local state
      setJoinRequests(prev => [...prev, {
        id: Date.now(),
        schedule_id: selectedSchedule.id,
        schedule_name: selectedSchedule.name,
        status: 'pending',
        requested_at: new Date().toISOString(),
        message: joinMessage
      }]);

      setShowJoinModal(false);
      setJoinMessage('');
      setSelectedSchedule(null);
    } catch (error: any) {
      console.error('Failed to submit join request:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSchedules = schedules.filter(schedule => {
    const matchesSearch = schedule.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         schedule.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         schedule.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         schedule.hospital_affiliation.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSpecialty = !selectedSpecialty || schedule.specialty === selectedSpecialty;
    const matchesType = !selectedType || schedule.schedule_type === selectedType;
    const matchesCoverage = !selectedCoverage || schedule.coverage_model === selectedCoverage;

    return matchesSearch && matchesSpecialty && matchesType && matchesCoverage;
  });

  const hasRequestForSchedule = (scheduleId: number) => {
    return joinRequests.some(req => req.schedule_id === scheduleId);
  };

  const getRequestStatus = (scheduleId: number) => {
    const request = joinRequests.find(req => req.schedule_id === scheduleId);
    return request?.status;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner-enhanced mb-4"></div>
          <p className="text-gray-600">Finding available schedules...</p>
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
              <div className="w-12 h-12 bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl flex items-center justify-center mr-4">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Discover Schedules</h1>
                <p className="text-gray-600">Find and join medical scheduling groups</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-8 sm:px-6 lg:px-8">
        <div className="px-4">
          {/* Search and Filters */}
          <div className="card-enhanced mb-8">
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="lg:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search schedules, locations, hospitals..."
                      className="input-enhanced w-full pl-10"
                    />
                    <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Specialty</label>
                  <select
                    value={selectedSpecialty}
                    onChange={(e) => setSelectedSpecialty(e.target.value)}
                    className="input-enhanced w-full"
                  >
                    <option value="">All Specialties</option>
                    {specialties.map(specialty => (
                      <option key={specialty} value={specialty}>{specialty}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                  <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    className="input-enhanced w-full"
                  >
                    <option value="">All Types</option>
                    {scheduleTypes.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Coverage</label>
                  <select
                    value={selectedCoverage}
                    onChange={(e) => setSelectedCoverage(e.target.value)}
                    className="input-enhanced w-full"
                  >
                    <option value="">All Coverage</option>
                    {coverageModels.map(model => (
                      <option key={model.value} value={model.value}>{model.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* My Requests */}
          {joinRequests.length > 0 && (
            <div className="card-enhanced mb-8">
              <div className="p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">My Join Requests</h3>
                <div className="space-y-3">
                  {joinRequests.map(request => (
                    <div key={request.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                      <div>
                        <h4 className="font-medium text-gray-900">{request.schedule_name}</h4>
                        <p className="text-sm text-gray-600">{request.message}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          Requested {new Date(request.requested_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          request.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          request.status === 'approved' ? 'bg-green-100 text-green-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Schedule Results */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredSchedules.map(schedule => {
              const hasRequest = hasRequestForSchedule(schedule.id);
              const requestStatus = getRequestStatus(schedule.id);

              return (
                <div key={schedule.id} className="card-enhanced">
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">{schedule.name}</h3>
                          {schedule.requires_approval && (
                            <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-full">
                              Approval Required
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{schedule.description}</p>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-gray-500">Specialty:</span>
                            <p className="font-medium">{schedule.specialty}</p>
                          </div>
                          <div>
                            <span className="text-gray-500">Type:</span>
                            <p className="font-medium capitalize">{schedule.schedule_type.replace('_', ' ')}</p>
                          </div>
                          <div>
                            <span className="text-gray-500">Location:</span>
                            <p className="font-medium">{schedule.location}</p>
                          </div>
                          <div>
                            <span className="text-gray-500">Coverage:</span>
                            <p className="font-medium">{schedule.coverage_model}</p>
                          </div>
                          <div>
                            <span className="text-gray-500">Members:</span>
                            <p className="font-medium">{schedule.member_count} providers</p>
                          </div>
                          <div>
                            <span className="text-gray-500">Shifts/Week:</span>
                            <p className="font-medium">{schedule.average_shifts_per_week} × {schedule.shift_duration_hours}h</p>
                          </div>
                        </div>

                        <div className="mt-4">
                          <span className="text-gray-500 text-sm">Hospital:</span>
                          <p className="font-medium">{schedule.hospital_affiliation}</p>
                        </div>

                        <div className="mt-3">
                          <span className="text-gray-500 text-sm">Created by:</span>
                          <p className="font-medium">{schedule.creator_name}</p>
                        </div>

                        {schedule.tags.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {schedule.tags.map(tag => (
                              <span key={tag} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
                      {hasRequest ? (
                        <div className="flex items-center space-x-2">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                            requestStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            requestStatus === 'approved' ? 'bg-green-100 text-green-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {requestStatus === 'pending' ? 'Request Pending' :
                             requestStatus === 'approved' ? 'Request Approved' :
                             'Request Denied'}
                          </span>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setSelectedSchedule(schedule);
                            setShowJoinModal(true);
                          }}
                          className="btn-enhanced"
                        >
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                          {schedule.requires_approval ? 'Request to Join' : 'Join Schedule'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredSchedules.length === 0 && (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No schedules found</h3>
              <p className="text-gray-600">Try adjusting your search criteria or check back later for new schedules.</p>
            </div>
          )}
        </div>
      </main>

      {/* Join Modal */}
      {showJoinModal && selectedSchedule && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="card-enhanced max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  {selectedSchedule.requires_approval ? 'Request to Join' : 'Join Schedule'}
                </h3>
                <button
                  onClick={() => setShowJoinModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="mb-4">
                <h4 className="font-medium text-gray-900">{selectedSchedule.name}</h4>
                <p className="text-sm text-gray-600">{selectedSchedule.location}</p>
              </div>

              {selectedSchedule.requires_approval && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Message to Administrator
                  </label>
                  <textarea
                    value={joinMessage}
                    onChange={(e) => setJoinMessage(e.target.value)}
                    placeholder="Briefly describe your qualifications and why you'd like to join this schedule..."
                    className="input-enhanced w-full min-h-[100px] resize-y"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    This will help the administrator review your request.
                  </p>
                </div>
              )}

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowJoinModal(false)}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleJoinRequest}
                  disabled={submitting || (selectedSchedule.requires_approval && !joinMessage.trim())}
                  className="btn-enhanced disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <div className="loading-spinner-enhanced mr-2 w-4 h-4"></div>
                      Submitting...
                    </>
                  ) : selectedSchedule.requires_approval ? (
                    'Submit Request'
                  ) : (
                    'Join Now'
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

export default ScheduleDiscoveryPage;
