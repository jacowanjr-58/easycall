import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Navigation from '../components/Navigation';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import axios from 'axios';
import dayjs from 'dayjs';
import ConflictAlert, { ScheduleConflict } from '../components/ConflictAlert';
import ConflictDetectionService from '../services/ConflictDetectionService';

type EventInput = { 
  id?: number; 
  title: string; 
  start: string; 
  end: string; 
  extendedProps: any;
  backgroundColor?: string;
  borderColor?: string;
};

interface Group {
  id: number;
  name: string;
  user_role: 'admin' | 'member' | 'readonly';
}

interface Role {
  id: number;
  name: string;
  color: string;
}

interface Provider {
  id: number;
  name: string;
  email: string;
}

interface SchedulingAlgorithm {
  id: string;
  name: string;
  description: string;
  icon: string;
}

const algorithms: SchedulingAlgorithm[] = [
  {
    id: 'round_robin',
    name: 'Round Robin',
    description: 'Distribute assignments evenly across all providers',
    icon: 'M4 6h16M4 10h16M4 14h16M4 18h16'
  },
  {
    id: 'load_balancing',
    name: 'Load Balancing',
    description: 'Balance workload based on provider availability and preferences',
    icon: 'M3 4h13M3 8h9M3 12h11'
  },
  {
    id: 'preference_based',
    name: 'Preference Based',
    description: 'Prioritize provider preferences and availability constraints',
    icon: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z'
  },
  {
    id: 'ai_optimized',
    name: 'AI Optimized',
    description: 'Use machine learning to optimize assignments based on historical data',
    icon: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z'
  }
];

const ScheduleBoard: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  
  // State management
  const [group, setGroup] = useState<Group | null>(null);
  const [events, setEvents] = useState<EventInput[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // UI State
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<string>('round_robin');
  const [selectedRole, setSelectedRole] = useState<number | null>(null);
  const [showAutofillModal, setShowAutofillModal] = useState(false);
  const [autofillConfig, setAutofillConfig] = useState({
    startDate: dayjs().startOf('month').format('YYYY-MM-DD'),
    endDate: dayjs().endOf('month').add(1, 'month').format('YYYY-MM-DD'),
    algorithm: 'round_robin',
    roleId: null as number | null,
    aiInstructions: '',
    considerVacations: true,
    preventConflicts: true
  });
  
  // Conflict Detection State
  const [conflicts, setConflicts] = useState<ScheduleConflict[]>([]);
  const [conflictService, setConflictService] = useState<ConflictDetectionService | null>(null);
  const [showConflicts, setShowConflicts] = useState(true);
  const [conflictCheckInProgress, setConflictCheckInProgress] = useState(false);
  
  const calRef = useRef<FullCalendar | null>(null);

  useEffect(() => {
    if (groupId) {
      fetchGroup();
      fetchRoles();
      fetchProviders();
      loadEvents();
    }
  }, [groupId]);

  // Initialize conflict detection service
  useEffect(() => {
    if (token) {
      const service = new ConflictDetectionService(token);
      setConflictService(service);
    }
  }, [token]);

  // Check for conflicts when events change
  useEffect(() => {
    if (events.length > 0 && conflictService && groupId) {
      checkForConflicts();
    }
  }, [events, conflictService, groupId]);

  const fetchGroup = async () => {
    try {
      const response = await axios.get(`/api/groups/${groupId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setGroup(response.data.group);
    } catch (error) {
      setError('Failed to load group details');
      console.error('Error fetching group:', error);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await axios.get(`/api/groups/${groupId}/roles`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRoles(response.data.roles || []);
      if (response.data.roles?.length > 0) {
        setSelectedRole(response.data.roles[0].id);
        setAutofillConfig(prev => ({ ...prev, roleId: response.data.roles[0].id }));
      }
    } catch (error) {
      console.error('Error fetching roles:', error);
    }
  };

  const fetchProviders = async () => {
    try {
      const response = await axios.get(`/api/groups/${groupId}/members`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProviders(response.data.members || []);
    } catch (error) {
      console.error('Error fetching providers:', error);
    }
  };

  const loadEvents = async (from?: string, to?: string) => {
    try {
      const response = await axios.get(`/api/groups/${groupId}/schedule`, { 
        params: { from, to },
        headers: { Authorization: `Bearer ${token}` }
      });
      setEvents(response.data || []);
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveEvents = async (evts: EventInput[]) => {
    try {
      await axios.post(`/api/groups/${groupId}/schedule`, {
        events: evts.map(e => ({
          id: e.id,
          role_id: e.extendedProps.role_id,
          provider_id: e.extendedProps.provider_id,
          start: e.start,
          end: e.end,
          source: 'manual'
        }))
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (error) {
      console.error('Error saving events:', error);
      setError('Failed to save schedule changes');
    }
  };

  const handleAutofill = async () => {
    try {
      setError(null);
      await axios.post(`/api/groups/${groupId}/schedule/autofill`, {
        from: autofillConfig.startDate,
        to: autofillConfig.endDate,
        algorithm: autofillConfig.algorithm,
        role_id: autofillConfig.roleId,
        ai_instructions: autofillConfig.aiInstructions,
        consider_vacations: autofillConfig.considerVacations,
        prevent_conflicts: autofillConfig.preventConflicts
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      await loadEvents();
      setShowAutofillModal(false);
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to autofill schedule');
    }
  };

  // Conflict Detection Methods
  const checkForConflicts = async () => {
    if (!conflictService || !groupId) return;
    
    setConflictCheckInProgress(true);
    try {
      // For now, use mock conflicts for demonstration
      // In production, this would call the real API
      const mockConflicts = conflictService.generateMockConflicts(parseInt(groupId));
      
      // Filter conflicts based on current view/events
      const filteredConflicts = mockConflicts.filter(conflict => {
        // Only show conflicts if there are actual scheduling issues
        return events.length > 0; // Simple check for now
      });
      
      setConflicts(filteredConflicts);
    } catch (error) {
      console.error('Error checking conflicts:', error);
    } finally {
      setConflictCheckInProgress(false);
    }
  };

  const handleConflictResolve = async (conflictId: string, resolution: string) => {
    if (!conflictService) return;
    
    try {
      // Mock resolution for now - in production this would call the API
      console.log('Resolving conflict:', conflictId, 'with:', resolution);
      
      // Remove resolved conflict from state
      setConflicts(prev => prev.filter(c => c.id !== conflictId));
      
      // Refresh events after resolution
      await loadEvents();
    } catch (error) {
      console.error('Error resolving conflict:', error);
      setError('Failed to resolve conflict');
    }
  };

  const handleConflictOverride = async (conflictId: string) => {
    if (!conflictService) return;
    
    try {
      const success = await conflictService.overrideConflict(conflictId, 'User override from schedule board');
      if (success) {
        setConflicts(prev => prev.filter(c => c.id !== conflictId));
      }
    } catch (error) {
      console.error('Error overriding conflict:', error);
      setError('Failed to override conflict');
    }
  };

  const handleConflictDismiss = (conflictId: string) => {
    setConflicts(prev => prev.filter(c => c.id !== conflictId));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner-enhanced mb-4"></div>
          <p className="text-gray-600">Loading schedule...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <Navigation showUserInfo={true} currentPage="schedule" />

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
              <div className="w-12 h-12 bg-gradient-to-r from-green-600 to-blue-600 rounded-xl flex items-center justify-center mr-4">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Schedule Board</h1>
                <p className="text-gray-600">{group?.name}</p>
              </div>
            </div>
          </div>
          
          <div className="flex space-x-3">
            <a 
              className="btn-secondary-enhanced" 
              href={`/groups/${groupId}/calendar.ics`} 
              target="_blank" 
              rel="noreferrer"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export ICS
            </a>
            <button
              onClick={() => setShowAutofillModal(true)}
              className="btn-enhanced"
              disabled={!selectedRole}
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              Smart Autofill
            </button>
          </div>
        </div>
      </div>

      {/* Controls Panel */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              {/* Role Filter */}
              <div className="flex items-center space-x-4">
                <label className="text-sm font-medium text-gray-700">Role:</label>
                <select
                  value={selectedRole || ''}
                  onChange={(e) => setSelectedRole(Number(e.target.value))}
                  className="input-enhanced min-w-[200px]"
                >
                  <option value="">All Roles</option>
                  {roles.map(role => (
                    <option key={role.id} value={role.id}>{role.name}</option>
                  ))}
                </select>
              </div>
              
              {/* Algorithm Selection */}
              <div className="flex items-center space-x-4">
                <label className="text-sm font-medium text-gray-700">Algorithm:</label>
                <select
                  value={selectedAlgorithm}
                  onChange={(e) => setSelectedAlgorithm(e.target.value)}
                  className="input-enhanced min-w-[200px]"
                >
                  {algorithms.map(algo => (
                    <option key={algo.id} value={algo.id}>{algo.name}</option>
                  ))}
                </select>
              </div>
              
              {/* Quick Actions */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowConflicts(!showConflicts)}
                  className={`btn-secondary-enhanced ${showConflicts ? 'bg-yellow-100 text-yellow-800 border-yellow-300' : ''}`}
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.864-.833-2.634 0L4.168 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  Conflicts
                  {conflicts.length > 0 && (
                    <span className="ml-1 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                      {conflicts.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => checkForConflicts()}
                  disabled={conflictCheckInProgress}
                  className="btn-secondary-enhanced"
                >
                  {conflictCheckInProgress ? (
                    <div className="loading-spinner-enhanced mr-2 w-4 h-4"></div>
                  ) : (
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  )}
                  Check Conflicts
                </button>
                <button
                  onClick={() => navigate(`/groups/${groupId}/rules`)}
                  className="btn-secondary-enhanced"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                  </svg>
                  Rules
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Calendar */}
      <main className="max-w-7xl mx-auto py-8 sm:px-6 lg:px-8">
        <div className="px-4">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl animate-fade-in">
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error}
              </div>
            </div>
          )}

          {/* Conflict Detection Display */}
          {showConflicts && conflicts.length > 0 && (
            <div className="mb-6">
              <ConflictAlert
                conflicts={conflicts}
                onResolve={handleConflictResolve}
                onOverride={handleConflictOverride}
                onDismiss={handleConflictDismiss}
              />
            </div>
          )}

          <div className="card-enhanced">
            <div className="p-6">
              <FullCalendar
                ref={calRef as any}
                plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                initialView="dayGridMonth"
                headerToolbar={{
                  left: 'prev,next today',
                  center: 'title',
                  right: 'dayGridMonth,timeGridWeek,timeGridDay'
                }}
                editable={group?.user_role !== 'readonly'}
                eventDurationEditable={group?.user_role !== 'readonly'}
                eventStartEditable={group?.user_role !== 'readonly'}
                events={events as any}
                eventDrop={async (info) => {
                  const e = info.event;
                  const updated: EventInput = {
                    id: Number(e.id),
                    title: e.title,
                    start: e.start!.toISOString(),
                    end: e.end!.toISOString(),
                    extendedProps: e.extendedProps
                  };
                  await saveEvents([updated]);
                }}
                eventResize={async (info) => {
                  const e = info.event;
                  const updated: EventInput = {
                    id: Number(e.id),
                    title: e.title,
                    start: e.start!.toISOString(),
                    end: e.end!.toISOString(),
                    extendedProps: e.extendedProps
                  };
                  await saveEvents([updated]);
                }}
                datesSet={async (arg) => {
                  await loadEvents(arg.start.toISOString(), arg.end.toISOString());
                }}
                height="70vh"
                eventClassNames="cursor-pointer"
                eventDidMount={(info) => {
                  // Add tooltips or custom styling based on event properties
                  info.el.title = `${info.event.title}\nRole: ${info.event.extendedProps.role_name || 'Unknown'}\nProvider: ${info.event.extendedProps.provider_name || 'Unassigned'}`;
                }}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Enhanced Autofill Modal */}
      {showAutofillModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-slide-in-up">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center mr-3">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900">Smart Schedule Autofill</h3>
                    <p className="text-gray-600">Configure intelligent schedule generation</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAutofillModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Date Range */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                  <input
                    type="date"
                    value={autofillConfig.startDate}
                    onChange={(e) => setAutofillConfig(prev => ({ ...prev, startDate: e.target.value }))}
                    className="input-enhanced w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                  <input
                    type="date"
                    value={autofillConfig.endDate}
                    onChange={(e) => setAutofillConfig(prev => ({ ...prev, endDate: e.target.value }))}
                    className="input-enhanced w-full"
                  />
                </div>
              </div>

              {/* Role Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Role to Fill</label>
                <select
                  value={autofillConfig.roleId || ''}
                  onChange={(e) => setAutofillConfig(prev => ({ ...prev, roleId: Number(e.target.value) }))}
                  className="input-enhanced w-full"
                  required
                >
                  <option value="">Select a role...</option>
                  {roles.map(role => (
                    <option key={role.id} value={role.id}>{role.name}</option>
                  ))}
                </select>
              </div>

              {/* Algorithm Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Scheduling Algorithm</label>
                <div className="space-y-2">
                  {algorithms.map(algo => (
                    <div
                      key={algo.id}
                      className={`p-4 border-2 rounded-xl cursor-pointer transition-all ${
                        autofillConfig.algorithm === algo.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setAutofillConfig(prev => ({ ...prev, algorithm: algo.id }))}
                    >
                      <div className="flex items-start">
                        <div className="flex-shrink-0">
                          <svg className="w-6 h-6 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={algo.icon} />
                          </svg>
                        </div>
                        <div className="ml-3">
                          <h4 className="font-medium text-gray-900">{algo.name}</h4>
                          <p className="text-sm text-gray-600 mt-1">{algo.description}</p>
                        </div>
                        <div className="ml-auto">
                          <div className={`w-4 h-4 rounded-full border-2 ${
                            autofillConfig.algorithm === algo.id
                              ? 'border-blue-500 bg-blue-500'
                              : 'border-gray-300'
                          }`}>
                            {autofillConfig.algorithm === algo.id && (
                              <div className="w-full h-full rounded-full bg-white scale-50"></div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* AI Instructions */}
              {autofillConfig.algorithm === 'ai_optimized' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">AI Instructions</label>
                  <textarea
                    value={autofillConfig.aiInstructions}
                    onChange={(e) => setAutofillConfig(prev => ({ ...prev, aiInstructions: e.target.value }))}
                    placeholder="Provide specific instructions for the AI to consider when scheduling (e.g., 'Prefer morning shifts for experienced providers', 'Avoid back-to-back shifts for the same person', etc.)"
                    className="input-enhanced w-full min-h-[100px] resize-y"
                  />
                </div>
              )}

              {/* Options */}
              <div className="space-y-3">
                <h4 className="font-medium text-gray-900">Additional Options</h4>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={autofillConfig.considerVacations}
                      onChange={(e) => setAutofillConfig(prev => ({ ...prev, considerVacations: e.target.checked }))}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Consider provider vacations</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={autofillConfig.preventConflicts}
                      onChange={(e) => setAutofillConfig(prev => ({ ...prev, preventConflicts: e.target.checked }))}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Prevent scheduling conflicts</span>
                  </label>
                </div>
              </div>

              {/* Provider Preview */}
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Available Providers ({providers.length})</h4>
                <div className="max-h-32 overflow-y-auto border border-gray-200 rounded-lg p-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {providers.map(provider => (
                      <div key={provider.id} className="flex items-center text-sm">
                        <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center mr-2">
                          <span className="text-xs font-medium text-gray-600">
                            {provider.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="text-gray-700">{provider.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowAutofillModal(false)}
                  className="btn-secondary-enhanced"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAutofill}
                  disabled={!autofillConfig.roleId}
                  className="btn-enhanced disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  Generate Schedule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScheduleBoard;
