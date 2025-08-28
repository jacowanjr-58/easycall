import React from 'react';

export interface ScheduleConflict {
  id: string;
  type: 'double_booking' | 'vacation_conflict' | 'preference_violation' | 'cross_group' | 'availability_conflict' | 'workload_exceeded';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  details: {
    provider_id?: number;
    provider_name?: string;
    conflicting_assignment_id?: number;
    conflicting_group_id?: number;
    conflicting_group_name?: string;
    vacation_start?: string;
    vacation_end?: string;
    preference_violated?: string;
    suggested_action?: string;
  };
  can_override: boolean;
  auto_resolve_options?: Array<{
    id: string;
    label: string;
    description: string;
    action: string;
  }>;
}

interface ConflictAlertProps {
  conflicts: ScheduleConflict[];
  onResolve?: (conflictId: string, resolution: string) => void;
  onOverride?: (conflictId: string) => void;
  onDismiss?: (conflictId: string) => void;
  className?: string;
}

const getConflictIcon = (type: ScheduleConflict['type']) => {
  switch (type) {
    case 'double_booking':
      return 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.864-.833-2.634 0L4.168 16.5c-.77.833.192 2.5 1.732 2.5z';
    case 'vacation_conflict':
      return 'M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0';
    case 'preference_violation':
      return 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z';
    case 'cross_group':
      return 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z';
    case 'availability_conflict':
      return 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z';
    case 'workload_exceeded':
      return 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z';
    default:
      return 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.864-.833-2.634 0L4.168 16.5c-.77.833.192 2.5 1.732 2.5z';
  }
};

const getConflictColors = (severity: ScheduleConflict['severity']) => {
  switch (severity) {
    case 'critical':
      return {
        border: 'border-red-200',
        bg: 'bg-red-50',
        icon: 'text-red-600',
        text: 'text-red-800',
        button: 'bg-red-600 hover:bg-red-700 text-white'
      };
    case 'warning':
      return {
        border: 'border-yellow-200',
        bg: 'bg-yellow-50',
        icon: 'text-yellow-600',
        text: 'text-yellow-800',
        button: 'bg-yellow-600 hover:bg-yellow-700 text-white'
      };
    case 'info':
      return {
        border: 'border-blue-200',
        bg: 'bg-blue-50',
        icon: 'text-blue-600',
        text: 'text-blue-800',
        button: 'bg-blue-600 hover:bg-blue-700 text-white'
      };
  }
};

const ConflictAlert: React.FC<ConflictAlertProps> = ({
  conflicts,
  onResolve,
  onOverride,
  onDismiss,
  className = ''
}) => {
  if (conflicts.length === 0) return null;

  const criticalConflicts = conflicts.filter(c => c.severity === 'critical');
  const warningConflicts = conflicts.filter(c => c.severity === 'warning');
  const infoConflicts = conflicts.filter(c => c.severity === 'info');

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Critical Conflicts */}
      {criticalConflicts.map((conflict) => {
        const colors = getConflictColors(conflict.severity);
        return (
          <div
            key={conflict.id}
            className={`border-2 ${colors.border} ${colors.bg} rounded-xl p-4 animate-pulse`}
          >
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className={`w-6 h-6 ${colors.icon}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={getConflictIcon(conflict.type)} />
                </svg>
              </div>
              <div className="ml-3 flex-1">
                <div className="flex items-center justify-between">
                  <h4 className={`text-sm font-medium ${colors.text}`}>
                    {conflict.title}
                  </h4>
                  <span className="text-xs font-medium px-2 py-1 rounded-full bg-red-100 text-red-800">
                    CRITICAL
                  </span>
                </div>
                <p className={`text-sm ${colors.text} mt-1`}>
                  {conflict.description}
                </p>
                
                {/* Conflict Details */}
                {conflict.details && (
                  <div className="mt-3 p-3 bg-white rounded-lg border border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                      {conflict.details.provider_name && (
                        <div><span className="font-medium">Provider:</span> {conflict.details.provider_name}</div>
                      )}
                      {conflict.details.conflicting_group_name && (
                        <div><span className="font-medium">Conflicting Group:</span> {conflict.details.conflicting_group_name}</div>
                      )}
                      {conflict.details.vacation_start && (
                        <div><span className="font-medium">Vacation:</span> {conflict.details.vacation_start} - {conflict.details.vacation_end}</div>
                      )}
                      {conflict.details.preference_violated && (
                        <div><span className="font-medium">Preference:</span> {conflict.details.preference_violated}</div>
                      )}
                      {conflict.details.suggested_action && (
                        <div className="md:col-span-2"><span className="font-medium">Suggestion:</span> {conflict.details.suggested_action}</div>
                      )}
                    </div>
                  </div>
                )}

                {/* Auto-resolve options */}
                {conflict.auto_resolve_options && conflict.auto_resolve_options.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-medium text-gray-700 mb-2">Quick Solutions:</p>
                    <div className="space-y-2">
                      {conflict.auto_resolve_options.map((option) => (
                        <button
                          key={option.id}
                          onClick={() => onResolve?.(conflict.id, option.action)}
                          className="w-full text-left p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <div className="text-xs font-medium text-gray-900">{option.label}</div>
                          <div className="text-xs text-gray-600">{option.description}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="mt-4 flex space-x-2">
                  {conflict.can_override && (
                    <button
                      onClick={() => onOverride?.(conflict.id)}
                      className="px-3 py-1 text-xs font-medium bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                    >
                      Override
                    </button>
                  )}
                  <button
                    onClick={() => onDismiss?.(conflict.id)}
                    className="px-3 py-1 text-xs font-medium border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Warning and Info Conflicts (Collapsed) */}
      {(warningConflicts.length > 0 || infoConflicts.length > 0) && (
        <details className="group">
          <summary className="cursor-pointer p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">
                {warningConflicts.length + infoConflicts.length} Additional Conflict{warningConflicts.length + infoConflicts.length > 1 ? 's' : ''}
              </span>
              <svg className="w-4 h-4 text-gray-500 group-open:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </summary>
          
          <div className="mt-3 space-y-3">
            {[...warningConflicts, ...infoConflicts].map((conflict) => {
              const colors = getConflictColors(conflict.severity);
              return (
                <div
                  key={conflict.id}
                  className={`border ${colors.border} ${colors.bg} rounded-lg p-3`}
                >
                  <div className="flex items-start">
                    <div className="flex-shrink-0">
                      <svg className={`w-5 h-5 ${colors.icon}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={getConflictIcon(conflict.type)} />
                      </svg>
                    </div>
                    <div className="ml-3 flex-1">
                      <div className="flex items-center justify-between">
                        <h5 className={`text-sm font-medium ${colors.text}`}>
                          {conflict.title}
                        </h5>
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${conflict.severity === 'warning' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'}`}>
                          {conflict.severity.toUpperCase()}
                        </span>
                      </div>
                      <p className={`text-xs ${colors.text} mt-1`}>
                        {conflict.description}
                      </p>
                      
                      <div className="mt-2 flex space-x-2">
                        {conflict.can_override && (
                          <button
                            onClick={() => onOverride?.(conflict.id)}
                            className="px-2 py-1 text-xs font-medium bg-gray-600 hover:bg-gray-700 text-white rounded-md transition-colors"
                          >
                            Override
                          </button>
                        )}
                        <button
                          onClick={() => onDismiss?.(conflict.id)}
                          className="px-2 py-1 text-xs font-medium border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-md transition-colors"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
};

export default ConflictAlert;
