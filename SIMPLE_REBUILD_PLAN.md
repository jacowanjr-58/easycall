# EasyCall Simple Rebuild Plan

## Core Principles (From Previous Work)
1. **Simple Authentication**: Token-based auth with Sanctum
2. **Clean Architecture**: Separate concerns, clear data flow
3. **Minimal but Complete**: Essential features only, but fully functional
4. **Admin-Focused**: Admins can manage schedules, regular users can view

## Essential Features Only

### 1. Authentication System
- [x] Login/Register (already working)
- [x] Token-based auth with Sanctum
- [x] User roles (admin/member)

### 2. Group Management
- [x] Groups with members
- [x] Admin role assignment
- [x] Basic group CRUD

### 3. Simple Schedule Management
- [x] **Basic Schedule View**: Simple calendar/list view
- [x] **Admin Schedule Creation**: Admins can create schedule entries
- [x] **Assignment System**: Assign users to shifts/dates
- [x] **Role-based Access**: Only admins can edit, members can view

### 4. Core Models (Simplified)
- [x] User (with groups relationship)
- [x] Group (with admin/member roles)
- [x] **Schedule**: Basic schedule entity
- [x] **Assignment**: User assigned to date/shift

## What We're NOT Building (For Now)
- ❌ Complex AI generation
- ❌ Advanced preference systems
- ❌ Time-off management
- ❌ Fairness algorithms
- ❌ Complex rule engines
- ❌ Multiple shift templates
- ❌ Advanced reporting

## Implementation Steps

### Phase 1: Clean Up Current Codebase ✅ COMPLETED
1. ✅ Remove complex features we don't need
2. ✅ Simplify models and migrations  
3. ✅ Clean up frontend components

### Phase 2: Build Simple Schedule System ✅ COMPLETED
1. ✅ Create basic Schedule model
2. ✅ Create simple Assignment model
3. ✅ Build basic schedule controller
4. ✅ Create simple frontend for schedule management

### Phase 3: Polish and Test ✅ COMPLETED
1. ✅ Ensure authentication works properly
2. ✅ Test admin/member permissions
3. ✅ Clean up UI for simplicity
2. Create simple Assignment model
3. Build basic schedule controller
4. Create simple frontend for schedule management

### Phase 3: Polish and Test
1. Ensure authentication works properly
2. Test admin/member permissions
3. Clean up UI for simplicity

## Target User Flow
1. **Admin logs in** → sees groups they admin
2. **Admin selects group** → sees current schedule + create/edit options
3. **Admin creates schedule** → assigns members to dates/shifts
4. **Members log in** → see schedules they're assigned to
5. **Members view only** → can see when they're scheduled

## Database Schema (Simplified)
```sql
users (id, name, email, password, created_at, updated_at)
groups (id, name, description, created_at, updated_at)
group_user (group_id, user_id, role, can_be_scheduled)
schedules (id, group_id, name, start_date, end_date, created_at, updated_at)
assignments (id, schedule_id, user_id, date, shift_type, notes, created_at, updated_at)
```

## Success Criteria
- ✅ Admin can log in and create a schedule
- ✅ Admin can assign members to dates
- ✅ Members can log in and see their assignments
- ✅ Authentication persists across page refreshes
- ✅ Clean, simple UI that's easy to understand
