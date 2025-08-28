import React, { useState } from 'react';
import dayjs from 'dayjs';

interface BulkOperation {
  id: string;
  type: 'copy_template' | 'bulk_delete' | 'bulk_edit' | 'mass_vacation' | 'bulk_reassign';
  label: string;
  description: string;
  icon: string;
  requiresSelection?: boolean;
  requiresDateRange?: boolean;
  requiresProvider?: boolean;
}

interface BulkOperationModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedEvents: any[];
  providers: Array<{ id: number; name: string; email: string }>;
  roles: Array<{ id: number; name: string; color: string }>;
  onExecute: (operation: BulkOperation, config: any) => Promise<void>;
}

const bulkOperations: BulkOperation[] = [
  {
    id: 'copy_template',
    type: 'copy_template',
    label: 'Copy Schedule Template',
    description: 'Copy selected assignments to another time period',
    icon: 'M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z',
    requiresSelection: true,
    requiresDateRange: true
  },
  {
    id: 'bulk_delete',
    type: 'bulk_delete',
    label: 'Delete Assignments',
    description: 'Remove multiple assignments at once',
    icon: 'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
    requiresSelection: true
  },
  {
    id: 'bulk_edit',
    type: 'bulk_edit',
    label: 'Edit Assignments',
    description: 'Modify properties of multiple assignments',
    icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
    requiresSelection: true
  },
  {
    id: 'mass_vacation',
    type: 'mass_vacation',
    label: 'Bulk Vacation Entry',
    description: 'Enter vacation time for multiple providers',
    icon: 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    requiresDateRange: true,
    requiresProvider: true
  },
  {
    id: 'bulk_reassign',
    type: 'bulk_reassign',
    label: 'Bulk Reassignment',
    description: 'Reassign multiple shifts to different providers',
    icon: 'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4',
    requiresSelection: true,
    requiresProvider: true
  }
];

const BulkOperationModal: React.FC<BulkOperationModalProps> = ({
  isOpen,
  onClose,
  selectedEvents,
  providers,
  roles,
  onExecute
}) => {
  const [activeOperation, setActiveOperation] = useState<BulkOperation | null>(null);
  const [config, setConfig] = useState({
    startDate: dayjs().format('YYYY-MM-DD'),
    endDate: dayjs().add(7, 'days').format('YYYY-MM-DD'),
    providerId: null as number | null,
    roleId: null as number | null,
    preserveProviders: true,
    adjustForConflicts: true,
    reason: '',
    vacationType: 'planned' as 'planned' | 'emergency' | 'sick',
    notifyAffected: true
  });
  const [executing, setExecuting] = useState(false);

  const handleExecute = async () => {
    if (!activeOperation) return;
    
    setExecuting(true);
    try {
      await onExecute(activeOperation, {
        ...config,
        selectedEvents: selectedEvents
      });
      onClose();
      setActiveOperation(null);
    } catch (error) {
      console.error('Error executing bulk operation:', error);
    } finally {
      setExecuting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-slide-in-up">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center mr-3">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900">Bulk Operations</h3>
                <p className="text-gray-600">
                  {selectedEvents.length > 0 
                    ? `${selectedEvents.length} assignment${selectedEvents.length > 1 ? 's' : ''} selected`
                    : 'Manage multiple assignments at once'
                  }
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6">
          {!activeOperation ? (
            // Operation Selection
            <div className="space-y-4">
              <h4 className="text-lg font-medium text-gray-900">Choose an Operation</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bulkOperations.map((operation) => {
                  const canExecute = !operation.requiresSelection || selectedEvents.length > 0;
                  
                  return (
                    <button
                      key={operation.id}
                      onClick={() => canExecute && setActiveOperation(operation)}
                      disabled={!canExecute}
                      className={`p-4 text-left border-2 rounded-xl transition-all ${
                        canExecute
                          ? 'border-gray-200 hover:border-blue-300 hover:bg-blue-50 cursor-pointer'
                          : 'border-gray-100 bg-gray-50 cursor-not-allowed opacity-60'
                      }`}
                    >
                      <div className="flex items-start">
                        <div className="flex-shrink-0">
                          <svg className="w-6 h-6 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={operation.icon} />
                          </svg>
                        </div>
                        <div className="ml-3">
                          <h5 className="font-medium text-gray-900">{operation.label}</h5>
                          <p className="text-sm text-gray-600 mt-1">{operation.description}</p>
                          {operation.requiresSelection && selectedEvents.length === 0 && (
                            <p className="text-xs text-orange-600 mt-2">Requires selection of assignments</p>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            // Operation Configuration
            <div className="space-y-6">
              <div className="flex items-center">
                <button
                  onClick={() => setActiveOperation(null)}
                  className="mr-3 p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <div>
                  <h4 className="text-lg font-medium text-gray-900">{activeOperation.label}</h4>
                  <p className="text-sm text-gray-600">{activeOperation.description}</p>
                </div>
              </div>

              {/* Date Range */}
              {activeOperation.requiresDateRange && (
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-3">Date Range</h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Start Date</label>
                      <input
                        type="date"
                        value={config.startDate}
                        onChange={(e) => setConfig(prev => ({ ...prev, startDate: e.target.value }))}
                        className="input-enhanced w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">End Date</label>
                      <input
                        type="date"
                        value={config.endDate}
                        onChange={(e) => setConfig(prev => ({ ...prev, endDate: e.target.value }))}
                        className="input-enhanced w-full"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Provider Selection */}
              {activeOperation.requiresProvider && (
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-3">
                    {activeOperation.type === 'mass_vacation' ? 'Select Providers' : 'Target Provider'}
                  </h5>
                  <select
                    value={config.providerId || ''}
                    onChange={(e) => setConfig(prev => ({ ...prev, providerId: Number(e.target.value) }))}
                    className="input-enhanced w-full"
                  >
                    <option value="">Select a provider...</option>
                    {providers.map(provider => (
                      <option key={provider.id} value={provider.id}>{provider.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Copy Template Options */}
              {activeOperation.type === 'copy_template' && (
                <div className="space-y-4">
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={config.preserveProviders}
                        onChange={(e) => setConfig(prev => ({ ...prev, preserveProviders: e.target.checked }))}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">Preserve original provider assignments</span>
                    </label>
                  </div>
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={config.adjustForConflicts}
                        onChange={(e) => setConfig(prev => ({ ...prev, adjustForConflicts: e.target.checked }))}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">Automatically adjust for conflicts</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Bulk Edit Options */}
              {activeOperation.type === 'bulk_edit' && (
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-3">Change Role</h5>
                  <select
                    value={config.roleId || ''}
                    onChange={(e) => setConfig(prev => ({ ...prev, roleId: Number(e.target.value) }))}
                    className="input-enhanced w-full"
                  >
                    <option value="">Keep current roles</option>
                    {roles.map(role => (
                      <option key={role.id} value={role.id}>{role.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Vacation Type */}
              {activeOperation.type === 'mass_vacation' && (
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-3">Vacation Type</h5>
                  <select
                    value={config.vacationType}
                    onChange={(e) => setConfig(prev => ({ ...prev, vacationType: e.target.value as any }))}
                    className="input-enhanced w-full"
                  >
                    <option value="planned">Planned Vacation</option>
                    <option value="emergency">Emergency Leave</option>
                    <option value="sick">Sick Leave</option>
                  </select>
                </div>
              )}

              {/* Reason/Notes */}
              <div>
                <h5 className="text-sm font-medium text-gray-700 mb-3">
                  {activeOperation.type === 'bulk_delete' ? 'Reason for Deletion' : 'Notes (Optional)'}
                </h5>
                <textarea
                  value={config.reason}
                  onChange={(e) => setConfig(prev => ({ ...prev, reason: e.target.value }))}
                  placeholder={
                    activeOperation.type === 'bulk_delete' 
                      ? 'Explain why these assignments are being deleted...'
                      : 'Add any notes about this operation...'
                  }
                  className="input-enhanced w-full min-h-[80px] resize-y"
                />
              </div>

              {/* Notification Options */}
              <div>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={config.notifyAffected}
                    onChange={(e) => setConfig(prev => ({ ...prev, notifyAffected: e.target.checked }))}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Notify affected providers</span>
                </label>
              </div>

              {/* Preview */}
              {selectedEvents.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Affected Assignments</h5>
                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {selectedEvents.slice(0, 5).map((event, index) => (
                      <div key={index} className="text-xs text-gray-600">
                        {event.title} - {dayjs(event.start).format('MMM D, YYYY')}
                      </div>
                    ))}
                    {selectedEvents.length > 5 && (
                      <div className="text-xs text-gray-500">
                        ...and {selectedEvents.length - 5} more
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {activeOperation && (
          <div className="p-6 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setActiveOperation(null)}
                className="btn-secondary-enhanced"
              >
                Back
              </button>
              <button
                onClick={handleExecute}
                disabled={executing}
                className="btn-enhanced disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {executing ? (
                  <>
                    <div className="loading-spinner-enhanced mr-2 w-4 h-4"></div>
                    Executing...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Execute Operation
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BulkOperationModal;
