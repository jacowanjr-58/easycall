import React, { useState } from 'react';
import GroupScheduleSettings from '../components/GroupScheduleSettings';

const GroupScheduleAdminPage: React.FC = () => {
  const [selectedGroup, setSelectedGroup] = useState<{ id: number; name: string } | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Mock data for demonstration - in real app this would come from API
  const mockGroups = [
    { id: 1, name: 'Emergency Department', memberCount: 25, activeSchedules: 3 },
    { id: 2, name: 'ICU Night Staff', memberCount: 18, activeSchedules: 2 },
    { id: 3, name: 'Surgery Department', memberCount: 32, activeSchedules: 4 },
    { id: 4, name: 'Pediatric Unit', memberCount: 15, activeSchedules: 2 },
  ];

  const handleOpenSettings = (group: { id: number; name: string }) => {
    setSelectedGroup(group);
    setShowSettings(true);
  };

  const handleCloseSettings = () => {
    setShowSettings(false);
    setSelectedGroup(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <h1 className="text-2xl font-bold text-gray-900">Group Schedule Administration</h1>
            <p className="mt-1 text-sm text-gray-600">
              Manage schedule settings, shift templates, and role requirements for your groups
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Groups Overview */}
        <div className="mb-8">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Your Groups</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mockGroups.map((group) => (
              <div
                key={group.id}
                className="bg-white rounded-lg shadow border border-gray-200 hover:shadow-md transition-shadow"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-medium text-gray-900">{group.name}</h3>
                    <div className="flex space-x-1">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        Admin
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm text-gray-600 mb-4">
                    <div className="flex justify-between">
                      <span>Members:</span>
                      <span className="font-medium">{group.memberCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Active Schedules:</span>
                      <span className="font-medium">{group.activeSchedules}</span>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleOpenSettings(group)}
                      className="flex-1 px-3 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 transition-colors"
                    >
                      ⚙️ Settings
                    </button>
                    <button className="px-3 py-2 text-sm font-medium text-blue-600 bg-white border border-blue-600 rounded-md hover:bg-blue-50 transition-colors">
                      📋 View Schedules
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow border border-gray-200">
          <div className="p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <button className="flex items-center justify-center p-4 text-sm font-medium text-gray-700 bg-gray-50 border border-gray-300 rounded-md hover:bg-gray-100 transition-colors">
                <span className="mr-2">📊</span>
                Schedule Analytics
              </button>
              <button className="flex items-center justify-center p-4 text-sm font-medium text-gray-700 bg-gray-50 border border-gray-300 rounded-md hover:bg-gray-100 transition-colors">
                <span className="mr-2">🔄</span>
                Bulk Operations
              </button>
              <button className="flex items-center justify-center p-4 text-sm font-medium text-gray-700 bg-gray-50 border border-gray-300 rounded-md hover:bg-gray-100 transition-colors">
                <span className="mr-2">📤</span>
                Export Settings
              </button>
              <button className="flex items-center justify-center p-4 text-sm font-medium text-gray-700 bg-gray-50 border border-gray-300 rounded-md hover:bg-gray-100 transition-colors">
                <span className="mr-2">📥</span>
                Import Templates
              </button>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="mt-8 bg-white rounded-lg shadow border border-gray-200">
          <div className="p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h2>
            <div className="space-y-3">
              {[
                {
                  action: 'Updated shift templates',
                  group: 'Emergency Department',
                  time: '2 hours ago',
                  user: 'Dr. Smith',
                },
                {
                  action: 'Modified role requirements',
                  group: 'ICU Night Staff',
                  time: '5 hours ago',
                  user: 'Admin User',
                },
                {
                  action: 'Changed AI optimization settings',
                  group: 'Surgery Department',
                  time: '1 day ago',
                  user: 'Dr. Johnson',
                },
                {
                  action: 'Reset to default settings',
                  group: 'Pediatric Unit',
                  time: '2 days ago',
                  user: 'Admin User',
                },
              ].map((activity, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">{activity.action}</p>
                    <p className="text-sm text-gray-600">
                      {activity.group} • by {activity.user}
                    </p>
                  </div>
                  <span className="text-sm text-gray-500">{activity.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      {showSettings && selectedGroup && (
        <GroupScheduleSettings
          groupId={selectedGroup.id}
          groupName={selectedGroup.name}
          onClose={handleCloseSettings}
        />
      )}
    </div>
  );
};

export default GroupScheduleAdminPage;
