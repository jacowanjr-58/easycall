import axios from 'axios';
import { ScheduleConflict } from '../components/ConflictAlert';

export interface ConflictCheckRequest {
  group_id: number;
  assignments: Array<{
    id?: number;
    provider_id: number;
    role_id: number;
    start: string;
    end: string;
  }>;
  include_preferences?: boolean;
  include_vacations?: boolean;
  include_cross_group?: boolean;
}

export interface ConflictResolution {
  conflict_id: string;
  resolution_type: 'reassign' | 'split_shift' | 'swap_provider' | 'adjust_time' | 'cancel_assignment' | 'override';
  details: {
    new_provider_id?: number;
    new_start_time?: string;
    new_end_time?: string;
    split_points?: string[];
    swap_with_assignment_id?: number;
  };
}

class ConflictDetectionService {
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  /**
   * Check for conflicts in a set of assignments
   */
  async checkConflicts(request: ConflictCheckRequest): Promise<ScheduleConflict[]> {
    try {
      const response = await axios.post('/api/schedule/check-conflicts', request, {
        headers: { Authorization: `Bearer ${this.token}` }
      });
      return response.data.conflicts || [];
    } catch (error) {
      console.error('Error checking conflicts:', error);
      return [];
    }
  }

  /**
   * Get conflicts for a specific time range
   */
  async getConflictsInRange(groupId: number, startDate: string, endDate: string): Promise<ScheduleConflict[]> {
    try {
      const response = await axios.get(`/api/groups/${groupId}/conflicts`, {
        params: { start: startDate, end: endDate },
        headers: { Authorization: `Bearer ${this.token}` }
      });
      return response.data.conflicts || [];
    } catch (error) {
      console.error('Error fetching conflicts:', error);
      return [];
    }
  }

  /**
   * Resolve a conflict automatically
   */
  async resolveConflict(conflictId: string, resolution: ConflictResolution): Promise<boolean> {
    try {
      await axios.post('/api/schedule/resolve-conflict', {
        conflict_id: conflictId,
        resolution
      }, {
        headers: { Authorization: `Bearer ${this.token}` }
      });
      return true;
    } catch (error) {
      console.error('Error resolving conflict:', error);
      return false;
    }
  }

  /**
   * Override a conflict (mark as accepted despite conflict)
   */
  async overrideConflict(conflictId: string, reason?: string): Promise<boolean> {
    try {
      await axios.post('/api/schedule/override-conflict', {
        conflict_id: conflictId,
        reason
      }, {
        headers: { Authorization: `Bearer ${this.token}` }
      });
      return true;
    } catch (error) {
      console.error('Error overriding conflict:', error);
      return false;
    }
  }

  /**
   * Get suggested resolutions for a conflict
   */
  async getSuggestedResolutions(conflictId: string): Promise<Array<{
    id: string;
    label: string;
    description: string;
    action: string;
    confidence: number;
  }>> {
    try {
      const response = await axios.get(`/api/schedule/conflict/${conflictId}/suggestions`, {
        headers: { Authorization: `Bearer ${this.token}` }
      });
      return response.data.suggestions || [];
    } catch (error) {
      console.error('Error fetching suggestions:', error);
      return [];
    }
  }

  /**
   * Generate mock conflicts for testing
   */
  generateMockConflicts(groupId: number): ScheduleConflict[] {
    return [
      {
        id: 'conflict_1',
        type: 'double_booking',
        severity: 'critical',
        title: 'Double Booking Detected',
        description: 'Dr. Smith is assigned to two overlapping shifts',
        details: {
          provider_id: 1,
          provider_name: 'Dr. Smith',
          conflicting_assignment_id: 123,
          suggested_action: 'Reassign one of the shifts to another available provider'
        },
        can_override: true,
        auto_resolve_options: [
          {
            id: 'reassign_1',
            label: 'Reassign to Dr. Johnson',
            description: 'Move the 2nd shift to Dr. Johnson who is available',
            action: 'reassign:2'
          },
          {
            id: 'split_shift',
            label: 'Split the longer shift',
            description: 'Split the 12-hour shift into two 6-hour shifts',
            action: 'split:6h'
          }
        ]
      },
      {
        id: 'conflict_2',
        type: 'vacation_conflict',
        severity: 'critical',
        title: 'Vacation Conflict',
        description: 'Dr. Williams is scheduled during approved vacation time',
        details: {
          provider_id: 2,
          provider_name: 'Dr. Williams',
          vacation_start: '2025-09-01',
          vacation_end: '2025-09-07',
          suggested_action: 'Find coverage or reschedule assignment'
        },
        can_override: false,
        auto_resolve_options: [
          {
            id: 'find_coverage',
            label: 'Find Coverage',
            description: 'Search for available providers to cover this shift',
            action: 'find_coverage'
          }
        ]
      },
      {
        id: 'conflict_3',
        type: 'preference_violation',
        severity: 'warning',
        title: 'Preference Violation',
        description: 'Dr. Brown prefers to avoid weekend shifts',
        details: {
          provider_id: 3,
          provider_name: 'Dr. Brown',
          preference_violated: 'Avoid weekend assignments',
          suggested_action: 'Consider swapping with a provider who prefers weekends'
        },
        can_override: true,
        auto_resolve_options: [
          {
            id: 'swap_weekend',
            label: 'Swap with Dr. Davis',
            description: 'Dr. Davis has indicated preference for weekend shifts',
            action: 'swap:4'
          }
        ]
      },
      {
        id: 'conflict_4',
        type: 'cross_group',
        severity: 'warning',
        title: 'Cross-Group Assignment',
        description: 'Dr. Anderson has overlapping assignment in Emergency Department',
        details: {
          provider_id: 4,
          provider_name: 'Dr. Anderson',
          conflicting_group_name: 'Emergency Department',
          suggested_action: 'Coordinate with Emergency Department or reassign'
        },
        can_override: true
      },
      {
        id: 'conflict_5',
        type: 'workload_exceeded',
        severity: 'info',
        title: 'High Workload Alert',
        description: 'Dr. Garcia will exceed preferred workload (150% vs 100% preference)',
        details: {
          provider_id: 5,
          provider_name: 'Dr. Garcia',
          suggested_action: 'Consider redistributing some assignments to balance workload'
        },
        can_override: true
      }
    ];
  }
}

export default ConflictDetectionService;
