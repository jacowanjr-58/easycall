# EasyCall Scheduler – Full Specification & Architecture Guide

## Overview
EasyCall is a multi-tenant, role-based on-call scheduling system for physician groups.  
It combines **manual scheduling, rule-based automation, and fairness optimization**, built on a **Laravel 12 + React + TypeScript** stack using the **Laravel Boost data object architecture**.

---

## 1. Users & Roles
- **Target Users**
  - Multi-practice medical groups (initial pilot: 3–5 groups)
- **Roles**
  - Super Admin (system)
  - Group Admin (clinic/department)
  - Physician/Provider (MD/DO)
  - APP (PA/NP) – optionally tied to a Physician for assistant call
- **Multi-group membership**
  - Users can belong to multiple groups/departments

---

## 2. Coverage Model & Shift Types
- Default roles: Primary Call, Secondary Call, PA Call  
- Custom roles can be added per group
- **Role Rules**
  - Prevent conflicting assignments (no provider in two exclusive roles same shift)
  - Some roles allow duplicates
- **Shift Boundaries**
  - Configurable per role
- **Weekend Rules**
  - Customizable handling
- **Holidays**
  - Special handling with weighted fairness or requests

---

## 3. Constraints & Fairness
- User preferences control:
  - Min gap between shifts
  - Max consecutive call days
  - Max calls per month by role
- Eligibility gating by seniority/skills
- Pairing/anti-pairing options (e.g. MD + PA)
- Vacation/blackout requests → admin approval
- Shift swaps: propose → accept → admin approve
- Conflict resolution: Admin reconciliation queue
- Partial shifts & waitlist: future roadmap

---

## 4. Schedule Generation Modes
- **Supported modes**
  - Manual drag-drop (calendar board)
  - Rule-based auto-fill
  - Optimization solver (coverage & fairness)
- **Objective weights**
  - Coverage: 8/10
  - Fairness: 5/10
  - Preferences: 8/10
- **Cadence**
  - Rolling window selected by admin
- **Locking**
  - Freeze individual assignments before regenerating

---

## 5. Integrations
- **Calendars**: Google, Outlook (M365), iCal (two-way sync)
- **EHR**: Push on-call roster to Epic departments (future)
- **Notifications**: Email + Push (SMS optional later)
- **HR/Payroll Export**: CSV call credits/units

---

## 6. Notifications & Policies
- Triggered when:
  - Schedule published
  - Schedule changed
  - Daily "you're on call" reminders
- Quiet hours: Not supported in v1

---

## 7. Multi-Tenant & Branding
- Groups are isolated tenants  
- No white-label branding in v1

---

## 8. Reporting & Analytics
- Reports:
  - Calls per provider by month/role
  - Rule violations & overrides
  - Vacation vs coverage heatmap
  - Fairness score trend
  - Holiday assignments (5-year retention)
- Export: CSV
- Audit logs: detailed with diffs (future)

---

## 9. Mobile & UX
- Platforms: Web responsive (mobile app later)
- **Key screens**
  - Calendar board (month/week, drag-drop)
  - Vacation/blackout entry calendar
  - Time-off request screen
  - Swap/Offer shift
  - Admin rules editor
  - Publishing & version history

---

## 10. Security & Compliance
- No PHI; only roster data
- HIPAA BAA required  
- Retain audit logs for 5 years

---

## 11. Data Model (Quick Hits)
- **User**
  - name, email, role(s), specialty, eligible roles, preferences, blackout windows
- **Group/Dept**
  - name, sites, default rules
- **ShiftType**
  - name, start/end, role requirements
- **Assignment**
  - date, shiftType, user, status (draft/published), source, notes
- **Constraint**
  - type (hard/soft), params, scope
- **Request**
  - vacation, swap; states (requested/approved/denied)
- **Fairness**
  - counters per user per period

---

## 12. Optimization & AI (Future Roadmap)
- Explain assignments
- What-if sliders (re-solve with new weights)
- Preference learning
- Hard no-gos: never generate unstaffed schedule

---

## 13. Release Plan
- v1: Pilot with 3–5 groups
- Rollback: no prior version retention

---

# Technical Architecture

## Laravel Boost Patterns

### Data Object Architecture
- **Resource Data Objects** → API outputs (`app/Data/Resources`)
- **Form Data Objects** → API inputs with validation (`app/Data/Forms`)
- **Filter Data Objects** → Query filtering (`app/Data/Filters`)

### Example: Assignment Data
```php
#[TypeScript]
class AssignmentResourceData extends Data
{
    public function __construct(
        public int $id,
        public int $group_id,
        public int $provider_id,
        public int $role_id,
        public string $date,
        public string $shift_start,
        public int $shift_length_hours,
        public ?string $notes = null
    ) {}
}
```

---

## Controllers & API Design
### REST Endpoints
```
GET    /api/groups/{group}/schedule
POST   /api/groups/{group}/assignments
PUT    /api/assignments/{assignment}
DELETE /api/assignments/{assignment}
POST   /api/groups/{group}/autofill   # Generate schedule
GET    /calendar/{group}/feed.ics     # iCal sync
```

### Example Controller
```php
class ScheduleController extends Controller
{
    public function store(AssignmentFormData $data, Group $group)
    {
        $assignment = $data->toModel();
        $assignment->group_id = $group->id;
        $assignment->save();

        return AssignmentResourceData::from($assignment);
    }
}
```

---

## Database Design
- **Tables**
  - `groups`, `providers`, `roles`, `assignments`, `vacations`, `rules`, `user_preferences`
- **Pivot**
  - `group_user` for user memberships with roles
- **Indexes**
  - Foreign keys + composite for date+group queries

---

## Frontend Integration
- TypeScript interfaces auto-generated from PHP Data objects
- FullCalendar integration for drag-drop UI
- Type-safe API consumption via Axios

---

## Performance
- Data object caching (`php artisan data:cache-structures`)
- Lazy-loaded relationships
- Indexed queries
- Pagination for large schedules

---

## Testing
- **Feature Tests**
  - Schedule CRUD
- **Data Object Tests**
  - Validation of required fields
- **Integration Tests**
  - Rule-based autofill + fairness engine

---

## Deployment
- Environment setup
- DB migrations
- Queue workers
- Logging
- SSL via Laravel Herd

---

# ✅ Conclusion
This document combines **feature specifications** (roles, scheduling rules, constraints, UX flows) with **coding architecture** (Laravel Boost, APIs, data objects, testing).  
It can serve as both a **development blueprint** and **reference guide** for vibe coding EasyCall.
