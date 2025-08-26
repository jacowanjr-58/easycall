export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at?: string;
}

export interface Group {
    id: number;
    name: string;
    time_zone: string;
    default_shift_start: string;
    default_shift_length_hours: number;
    weekend_policy: string;
    dst_policy: string;
    created_at: string;
    updated_at: string;
}

export interface Provider {
    id: number;
    name: string;
    email?: string;
    type: 'MD' | 'DO' | 'PA' | 'NP';
    active: boolean;
    home_calendar_connection?: any;
    created_at: string;
    updated_at: string;
}

export interface Role {
    id: number;
    name: string;
    created_at: string;
    updated_at: string;
}

export interface Assignment {
    id: number;
    group_id: number;
    role_id: number;
    provider_id: number;
    start_at: string;
    end_at: string;
    source: string;
    uid?: string;
    notes?: string;
    created_at: string;
    updated_at: string;
    group: Group;
    role: Role;
    provider: Provider;
}

export interface PageProps<T extends Record<string, unknown> = Record<string, unknown>> {
    auth: {
        user: User;
    };
    ziggy: any;
}

export type PageComponent<T = {}> = React.ComponentType<T & PageProps>;
