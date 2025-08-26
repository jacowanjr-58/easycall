export interface GroupData {
  id: number;
  name: string;
  time_zone: string;
  default_shift_start: string;
  default_shift_length_hours: number;
  weekend_policy: string;
  dst_policy: string;
}

export interface ProviderData {
  id: number;
  name: string;
  email: string | null;
  type: string;
  active: boolean;
}

export interface RoleData {
  id: number;
  name: string;
}

export interface AssignmentData {
  id: number;
  group_id: number;
  role_id: number;
  provider_id: number;
  start_at: string;
  end_at: string;
  source: string;
  notes: string | null;
  provider: ProviderData;
  role: RoleData;
}

export interface ScheduleEvent {
  id?: number;
  title: string;
  start: string;
  end: string;
  extendedProps: {
    role_id: number;
    provider_id: number;
  };
}

export interface RulesData {
  shift: {
    start: string;
    length_hours: number;
  };
  weekend_policy: string;
  max_consecutive_days: number;
  min_gap_hours: number;
  holiday_rotation_years: number;
  roles: Record<string, {
    eligible_types: string[];
    weight: number;
  }>;
}
