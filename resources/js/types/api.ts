// Auto-generated TypeScript interfaces from Laravel Data classes

export interface GroupResourceData {
  id: number;
  name: string;
  time_zone: string;
  default_shift_start: string;
  default_shift_length_hours: number;
  weekend_policy: string;
  dst_policy: string;
  created_at: string;
  updated_at: string;
  providers?: ProviderResourceData[];
  assignments?: AssignmentResourceData[];
  rules?: RuleResourceData;
}

export interface ProviderResourceData {
  id: number;
  name: string;
  email: string;
  phone?: string;
  specialty?: string;
  group_id: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  group?: GroupResourceData;
  assignments?: AssignmentResourceData[];
  vacations?: VacationResourceData[];
}

export interface RoleResourceData {
  id: number;
  name: string;
  description?: string;
  color?: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  assignments?: AssignmentResourceData[];
}

export interface AssignmentResourceData {
  id: number;
  group_id: number;
  role_id: number;
  provider_id: number;
  date: string;
  shift_start: string;
  shift_length_hours: number;
  uid?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  group?: GroupResourceData;
  role?: RoleResourceData;
  provider?: ProviderResourceData;
}

export interface RuleResourceData {
  id: number;
  group_id: number;
  name: string;
  conditions: any;
  actions: any;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  group?: GroupResourceData;
}

export interface VacationResourceData {
  id: number;
  provider_id: number;
  start_date: string;
  end_date: string;
  reason?: string;
  created_at: string;
  updated_at: string;
  provider?: ProviderResourceData;
}

// Form Data interfaces
export interface GroupFormData {
  name: string;
  time_zone: string;
  default_shift_start: string;
  default_shift_length_hours: number;
  weekend_policy: 'include' | 'exclude' | 'optional';
  dst_policy: 'auto' | 'manual';
}

export interface ProviderFormData {
  name: string;
  email: string;
  phone?: string;
  specialty?: string;
  group_id: number;
  is_active: boolean;
}

export interface AssignmentFormData {
  group_id: number;
  provider_id: number;
  role_id: number;
  date: string;
  shift_start: string;
  shift_length_hours: number;
  notes?: string;
}

// Additional interfaces for FullCalendar integration
export interface CalendarEvent {
  id: number;
  title: string;
  start: string;
  end: string;
  extendedProps: {
    role_id: number;
    provider_id: number;
    notes?: string;
  };
}

export interface AutofillRequest {
  from: string;
  to: string;
  role_id: number;
}
