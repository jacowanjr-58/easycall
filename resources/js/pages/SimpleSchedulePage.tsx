import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

interface User {
  id: number;
  name: string;
  email: string;
}

interface Assignment {
  id: number;
  user_id: number;
  date: string;
  shift_type: string;
  notes?: string;
  user: User;
}

interface Schedule {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  description?: string;
  assignments: Assignment[];
}

interface Group {
  id: number;
  name: string;
  role: string;
}

export default function SimpleSchedulePage() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [members, setMembers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<Schedule | null>(null);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);

  // Form states
  const [newSchedule, setNewSchedule] = useState({
    name: '',
    start_date: '',
    end_date: '',
    description: ''
  });

  const [newAssignment, setNewAssignment] = useState({
    user_id: '',
    date: '',
    shift_type: 'day',
    notes: ''
  });

  useEffect(() => {
    loadData();
  }, [groupId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('auth_token');
      
      if (!token) {
        navigate('/login');
        return;
      }

      // Load schedules and members in parallel
      const [schedulesResponse, membersResponse] = await Promise.all([
        fetch(`/api/groups/${groupId}/schedules`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
          }
        }),
        fetch(`/api/groups/${groupId}/members`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
          }
        })
      ]);

      if (!schedulesResponse.ok || !membersResponse.ok) {
        throw new Error('Failed to load data');
      }

      const schedulesData = await schedulesResponse.json();
      const membersData = await membersResponse.json();

      setSchedules(schedulesData);
      setMembers(membersData.users || []);
      
      // Check if current user is admin
      const currentUserRole = membersData.users?.find((u: any) => u.id === membersData.current_user_id)?.pivot?.role;
      setIsAdmin(currentUserRole === 'admin');

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const createSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/groups/${groupId}/schedules`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(newSchedule)
      });

      if (!response.ok) {
        throw new Error('Failed to create schedule');
      }

      await loadData();
      setShowCreateModal(false);
      setNewSchedule({ name: '', start_date: '', end_date: '', description: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create schedule');
    }
  };

  const createAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedSchedule) return;

    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/groups/${groupId}/schedules/${selectedSchedule.id}/assignments`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(newAssignment)
      });

      if (!response.ok) {
        throw new Error('Failed to create assignment');
      }

      await loadData();
      setShowAssignmentModal(false);
      setNewAssignment({ user_id: '', date: '', shift_type: 'day', notes: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create assignment');
    }
  };

  const deleteAssignment = async (scheduleId: number, assignmentId: number) => {
    if (!confirm('Are you sure you want to delete this assignment?')) return;

    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/groups/${groupId}/schedules/${scheduleId}/assignments/${assignmentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete assignment');
      }

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete assignment');
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  if (error) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
        Error: {error}
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Schedule Management</h1>
        {isAdmin && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Create Schedule
          </button>
        )}
      </div>

      {schedules.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No schedules found. {isAdmin ? 'Create your first schedule!' : 'Ask an admin to create a schedule.'}
        </div>
      ) : (
        <div className="space-y-6">
          {schedules.map((schedule) => (
            <div key={schedule.id} className="bg-white border rounded-lg p-6 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-xl font-semibold">{schedule.name}</h2>
                  <p className="text-gray-600">
                    {new Date(schedule.start_date).toLocaleDateString()} - {new Date(schedule.end_date).toLocaleDateString()}
                  </p>
                  {schedule.description && (
                    <p className="text-gray-500 mt-1">{schedule.description}</p>
                  )}
                </div>
                {isAdmin && (
                  <button
                    onClick={() => {
                      setSelectedSchedule(schedule);
                      setShowAssignmentModal(true);
                    }}
                    className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600"
                  >
                    Add Assignment
                  </button>
                )}
              </div>

              <div className="mt-4">
                <h3 className="font-semibold mb-2">Assignments:</h3>
                {schedule.assignments.length === 0 ? (
                  <p className="text-gray-500">No assignments yet.</p>
                ) : (
                  <div className="grid gap-2">
                    {schedule.assignments.map((assignment) => (
                      <div key={assignment.id} className="flex justify-between items-center bg-gray-50 p-3 rounded">
                        <div>
                          <span className="font-medium">{assignment.user.name}</span>
                          <span className="text-gray-600 ml-2">
                            {new Date(assignment.date).toLocaleDateString()} - {assignment.shift_type}
                          </span>
                          {assignment.notes && (
                            <span className="text-gray-500 ml-2">({assignment.notes})</span>
                          )}
                        </div>
                        {isAdmin && (
                          <button
                            onClick={() => deleteAssignment(schedule.id, assignment.id)}
                            className="text-red-500 hover:text-red-700 text-sm"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Schedule Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
          <div className="bg-white p-6 rounded-lg w-96">
            <h2 className="text-xl font-bold mb-4">Create New Schedule</h2>
            <form onSubmit={createSchedule}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Name</label>
                <input
                  type="text"
                  value={newSchedule.name}
                  onChange={(e) => setNewSchedule({ ...newSchedule, name: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Start Date</label>
                <input
                  type="date"
                  value={newSchedule.start_date}
                  onChange={(e) => setNewSchedule({ ...newSchedule, start_date: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">End Date</label>
                <input
                  type="date"
                  value={newSchedule.end_date}
                  onChange={(e) => setNewSchedule({ ...newSchedule, end_date: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={newSchedule.description}
                  onChange={(e) => setNewSchedule({ ...newSchedule, description: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                  rows={3}
                />
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-gray-600 border rounded hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Assignment Modal */}
      {showAssignmentModal && selectedSchedule && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
          <div className="bg-white p-6 rounded-lg w-96">
            <h2 className="text-xl font-bold mb-4">Add Assignment to {selectedSchedule.name}</h2>
            <form onSubmit={createAssignment}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">User</label>
                <select
                  value={newAssignment.user_id}
                  onChange={(e) => setNewAssignment({ ...newAssignment, user_id: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                  required
                >
                  <option value="">Select a user</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Date</label>
                <input
                  type="date"
                  value={newAssignment.date}
                  onChange={(e) => setNewAssignment({ ...newAssignment, date: e.target.value })}
                  min={selectedSchedule.start_date}
                  max={selectedSchedule.end_date}
                  className="w-full border rounded px-3 py-2"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Shift Type</label>
                <select
                  value={newAssignment.shift_type}
                  onChange={(e) => setNewAssignment({ ...newAssignment, shift_type: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                >
                  <option value="day">Day</option>
                  <option value="night">Night</option>
                  <option value="call">Call</option>
                  <option value="weekend">Weekend</option>
                </select>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Notes</label>
                <input
                  type="text"
                  value={newAssignment.notes}
                  onChange={(e) => setNewAssignment({ ...newAssignment, notes: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                  placeholder="Optional notes"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAssignmentModal(false)}
                  className="px-4 py-2 text-gray-600 border rounded hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                >
                  Add Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
