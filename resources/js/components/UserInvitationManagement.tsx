import React, { useState, useEffect } from 'react';

interface Invitation {
  id: number;
  email: string;
  name: string;
  group: string;
  group_id: number;
  role_in_group: string;
  professional_type: string;
  specialty?: string;
  years_experience?: number;
  supervising_provider: boolean;
  status: 'pending' | 'accepted' | 'expired';
  invited_by: string;
  created_at: string;
  expires_at: string;
  expires_in_days: number;
  accepted_at?: string;
  accepted_by?: string;
  admin_notes?: string;
}

interface Group {
  id: number;
  name: string;
}

interface CreateInvitationData {
  email: string;
  name: string;
  group_id: number;
  role_in_group: 'admin' | 'member';
  can_be_scheduled: boolean;
  professional_type: 'md' | 'app' | 'rn' | 'other';
  license_number?: string;
  specialty?: string;
  certifications?: string[];
  years_experience?: number;
  supervising_provider: boolean;
  admin_notes?: string;
}

const UserInvitationManagement: React.FC = () => {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newInvitation, setNewInvitation] = useState<CreateInvitationData>({
    email: '',
    name: '',
    group_id: 0,
    role_in_group: 'member',
    can_be_scheduled: true,
    professional_type: 'other',
    years_experience: undefined,
    supervising_provider: false,
    certifications: [],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadInvitations();
    loadGroups();
  }, []);

  const loadInvitations = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch('/api/invitations', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setInvitations(data);
      } else {
        console.error('Failed to load invitations');
      }
    } catch (error) {
      console.error('Error loading invitations:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadGroups = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch('/api/groups', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setGroups(data.groups || []);
      } else {
        console.error('Failed to load groups');
      }
    } catch (error) {
      console.error('Error loading groups:', error);
    }
  };

  const handleCreateInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch('/api/invitations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newInvitation),
      });

      const data = await response.json();

      if (response.ok) {
        setShowCreateForm(false);
        setNewInvitation({
          email: '',
          name: '',
          group_id: 0,
          role_in_group: 'member',
          can_be_scheduled: true,
          professional_type: 'other',
          years_experience: undefined,
          supervising_provider: false,
          certifications: [],
        });
        loadInvitations();
        
        if (data.user_existed) {
          alert('User already existed and was added to the group directly.');
        } else {
          alert('Invitation sent successfully!');
        }
      } else {
        setError(data.message || 'Failed to create invitation');
      }
    } catch (error) {
      setError('An error occurred while creating the invitation');
      console.error('Error creating invitation:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendInvitation = async (invitationId: number) => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/invitations/${invitationId}/resend`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        alert('Invitation resent successfully!');
        loadInvitations();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to resend invitation');
      }
    } catch (error) {
      console.error('Error resending invitation:', error);
      alert('An error occurred while resending the invitation');
    }
  };

  const handleDeleteInvitation = async (invitationId: number) => {
    if (!confirm('Are you sure you want to delete this invitation?')) {
      return;
    }

    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/invitations/${invitationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        loadInvitations();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to delete invitation');
      }
    } catch (error) {
      console.error('Error deleting invitation:', error);
      alert('An error occurred while deleting the invitation');
    }
  };

  const getStatusBadge = (invitation: Invitation) => {
    switch (invitation.status) {
      case 'pending':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">Pending</span>;
      case 'accepted':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">Accepted</span>;
      case 'expired':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">Expired</span>;
      default:
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">{invitation.status}</span>;
    }
  };

  const getProfessionalTypeLabel = (type: string) => {
    switch (type) {
      case 'md': return 'MD';
      case 'app': return 'APP (NP/PA)';
      case 'rn': return 'RN';
      default: return 'Other';
    }
  };

  if (loading) {
    return <div className="p-6">Loading invitations...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">User Invitations</h2>
        <button 
          onClick={() => setShowCreateForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Invite New User
        </button>
      </div>

      {showCreateForm && (
        <div className="bg-white border border-gray-200 rounded-lg shadow">
          <div className="px-4 py-3 border-b border-gray-200">
            <h3 className="text-lg font-medium">Invite New User</h3>
          </div>
          <div className="p-4">{/* form content */}
            <form onSubmit={handleCreateInvitation} className="space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded">
                  {error}
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={newInvitation.email}
                    onChange={(e) => setNewInvitation({ ...newInvitation, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newInvitation.name}
                    onChange={(e) => setNewInvitation({ ...newInvitation, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Group *
                  </label>
                  <select
                    required
                    value={newInvitation.group_id}
                    onChange={(e) => setNewInvitation({ ...newInvitation, group_id: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value={0}>Select a group</option>
                    {groups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Role in Group
                  </label>
                  <select
                    value={newInvitation.role_in_group}
                    onChange={(e) => setNewInvitation({ ...newInvitation, role_in_group: e.target.value as 'admin' | 'member' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Professional Type
                  </label>
                  <select
                    value={newInvitation.professional_type}
                    onChange={(e) => setNewInvitation({ ...newInvitation, professional_type: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="other">Other</option>
                    <option value="md">MD</option>
                    <option value="app">APP (NP/PA)</option>
                    <option value="rn">RN</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">
                    License Number
                  </label>
                  <input
                    type="text"
                    value={newInvitation.license_number || ''}
                    onChange={(e) => setNewInvitation({ ...newInvitation, license_number: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Specialty
                  </label>
                  <input
                    type="text"
                    value={newInvitation.specialty || ''}
                    onChange={(e) => setNewInvitation({ ...newInvitation, specialty: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Years of Experience
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={newInvitation.years_experience || ''}
                    onChange={(e) => setNewInvitation({ ...newInvitation, years_experience: e.target.value ? parseInt(e.target.value) : undefined })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={newInvitation.can_be_scheduled}
                    onChange={(e) => setNewInvitation({ ...newInvitation, can_be_scheduled: e.target.checked })}
                    className="mr-2"
                  />
                  Can be scheduled for call duties
                </label>
                
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={newInvitation.supervising_provider}
                    onChange={(e) => setNewInvitation({ ...newInvitation, supervising_provider: e.target.checked })}
                    className="mr-2"
                  />
                  Can supervise APPs (Mid-level providers)
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Admin Notes
                </label>
                <textarea
                  value={newInvitation.admin_notes || ''}
                  onChange={(e) => setNewInvitation({ ...newInvitation, admin_notes: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Internal notes about this person (not visible to the invitee)"
                />
              </div>

              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Sending...' : 'Send Invitation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {invitations.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-lg shadow">
            <div className="p-6 text-center text-gray-500">
              No invitations found. Click "Invite New User" to get started.
            </div>
          </div>
        ) : (
          invitations.map((invitation) => (
            <div key={invitation.id} className="bg-white border border-gray-200 rounded-lg shadow">
              <div className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <h3 className="text-lg font-semibold">{invitation.name}</h3>
                      {getStatusBadge(invitation)}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                      <div>
                        <p><span className="font-medium">Email:</span> {invitation.email}</p>
                        <p><span className="font-medium">Group:</span> {invitation.group}</p>
                        <p><span className="font-medium">Role:</span> {invitation.role_in_group}</p>
                      </div>
                      <div>
                        <p><span className="font-medium">Professional Type:</span> {getProfessionalTypeLabel(invitation.professional_type)}</p>
                        {invitation.specialty && (
                          <p><span className="font-medium">Specialty:</span> {invitation.specialty}</p>
                        )}
                        {invitation.years_experience && (
                          <p><span className="font-medium">Experience:</span> {invitation.years_experience} years</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="mt-3 text-sm text-gray-500">
                      <p>Invited by {invitation.invited_by} on {invitation.created_at}</p>
                      {invitation.status === 'pending' && (
                        <p>Expires on {invitation.expires_at} ({invitation.expires_in_days} days remaining)</p>
                      )}
                      {invitation.status === 'accepted' && invitation.accepted_at && (
                        <p>Accepted on {invitation.accepted_at} by {invitation.accepted_by}</p>
                      )}
                    </div>
                    
                    {invitation.admin_notes && (
                      <div className="mt-3 p-2 bg-gray-50 rounded text-sm">
                        <span className="font-medium">Admin Notes:</span> {invitation.admin_notes}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex space-x-2 ml-4">
                    {invitation.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleResendInvitation(invitation.id)}
                          className="px-3 py-1 text-sm border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          Resend
                        </button>
                        <button
                          onClick={() => handleDeleteInvitation(invitation.id)}
                          className="px-3 py-1 text-sm border border-red-300 rounded-md text-red-700 bg-white hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default UserInvitationManagement;
