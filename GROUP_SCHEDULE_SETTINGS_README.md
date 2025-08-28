# Group Schedule Settings CRUD System

This document describes the comprehensive Group Schedule Settings CRUD system that allows schedule administrators to configure core schedule properties for their groups.

## Overview

The Group Schedule Settings system provides a complete administrative interface for configuring:
- **Shift Definitions**: What constitutes a shift, default timings, and duration
- **Role Requirements**: Which roles must be filled, minimum/maximum counts, and qualifications
- **Scheduling Rules**: Maximum consecutive days, gap requirements, holiday rotation
- **AI Settings**: Optimization preferences, auto-fill options, fairness algorithms
- **Notification Settings**: When and how to notify users of assignments and changes

## System Components

### Backend Components

#### 1. Data Transfer Objects (DTOs)

**app/Data/Forms/GroupScheduleSettingsFormData.php**
- Comprehensive form data class with 20+ configuration fields
- Handles validation for all schedule settings
- Provides methods for converting to rules data and getting defaults
- Uses Spatie Laravel Data for type-safe data handling

**app/Data/Resources/GroupScheduleSettingsResourceData.php**
- API response resource for schedule settings
- Includes calculated statistics (active roles, schedulable users)
- Transforms Group model data into structured response format

#### 2. API Controller

**app/Http/Controllers/Api/GroupScheduleSettingsController.php**
- Full CRUD controller with 8 endpoints:
  - `show()` - Get current settings for a group
  - `update()` - Update settings with validation
  - `resetToDefaults()` - Reset all settings to system defaults
  - `validateSettings()` - Validate configuration and provide feedback
  - `getShiftTemplates()` - Get available shift template presets
  - `updateShiftTemplates()` - Save custom shift templates
  - `getRoleRequirements()` - Get available roles for requirements
  - `updateRoleRequirements()` - Save role requirement configuration

- **Authorization**: Admin-only access via `isGroupAdmin()` middleware
- **Validation**: Comprehensive validation with helpful error messages
- **Transactions**: Database transactions for complex updates

#### 3. API Routes

**routes/api.php**
```php
// Group Schedule Settings (Admin only)
Route::get('groups/{group}/settings', [GroupScheduleSettingsController::class, 'show']);
Route::put('groups/{group}/settings', [GroupScheduleSettingsController::class, 'update']);
Route::post('groups/{group}/settings/reset', [GroupScheduleSettingsController::class, 'resetToDefaults']);
Route::post('groups/{group}/settings/validate', [GroupScheduleSettingsController::class, 'validateSettings']);

// Shift Templates Management (Admin only)
Route::get('groups/{group}/settings/shift-templates', [GroupScheduleSettingsController::class, 'getShiftTemplates']);
Route::put('groups/{group}/settings/shift-templates', [GroupScheduleSettingsController::class, 'updateShiftTemplates']);

// Role Requirements Management (Admin only)
Route::get('groups/{group}/settings/role-requirements', [GroupScheduleSettingsController::class, 'getRoleRequirements']);
Route::put('groups/{group}/settings/role-requirements', [GroupScheduleSettingsController::class, 'updateRoleRequirements']);
```

### Frontend Components

#### 1. Main Settings Component

**resources/js/components/GroupScheduleSettings.tsx**
- Modal-based settings interface with tabbed navigation
- Four main tabs: General Settings, Shift Templates, Role Requirements, AI & Automation
- Real-time validation and error handling
- Statistics display showing current group status
- Save/Cancel/Reset functionality with confirmation dialogs

#### 2. Shift Templates Manager

**resources/js/components/ShiftTemplatesManager.tsx**
- Complete shift template management interface
- Add/Edit/Delete shift templates with validation
- Template duplication for easy customization
- Day selection with visual indicators
- Time and duration configuration
- Weekend policy overrides
- Required roles assignment

#### 3. Role Requirements Manager

**resources/js/components/RoleRequirementsManager.tsx**
- Role requirement configuration interface
- Priority levels: Required, Preferred, Optional
- Minimum/Maximum count settings per role
- Qualifications management (add/remove tags)
- Shift-specific vs. global requirements
- Visual priority indicators with color coding

#### 4. Admin Dashboard

**resources/js/pages/GroupScheduleAdminPage.tsx**
- Overview dashboard for all administered groups
- Quick access to settings for each group
- Recent activity tracking
- Quick actions for bulk operations and analytics

## Configuration Options

### General Settings
- **Group Name & Description**: Basic group information
- **Time Zone**: Schedule time zone (Eastern, Central, Mountain, Pacific)
- **DST Policy**: Daylight Saving Time handling
- **Default Shift Settings**: Start time, duration, weekend policy

### Scheduling Rules
- **Max Consecutive Days**: Limit continuous work days (1-14)
- **Min Gap Hours**: Required rest between shifts (1-72)
- **Holiday Rotation**: Years between holiday assignments (1-5)
- **Back-to-Back Shifts**: Allow consecutive shifts
- **Auto-Assign Backup**: Automatic backup coverage
- **Role Coverage**: Require all roles to be filled

### AI & Automation
- **AI Optimization**: Enable intelligent schedule building
- **Auto-Fill Gaps**: Automatically assign to unfilled shifts
- **Fairness Algorithm**: Strict, Balanced, or Flexible distribution
- **Notification Settings**: Assignment and change notifications
- **Lead Time**: How far in advance to notify (1-168 hours)

### Shift Templates
Templates define reusable shift patterns:
- **Name & Description**: Template identification
- **Time & Duration**: When shifts start and how long they last
- **Days of Week**: Which days the template applies to
- **Weekend Policy**: Override group weekend settings
- **Required Roles**: Which roles must be filled for this shift type

### Role Requirements
Define staffing requirements per role:
- **Priority Level**: Required, Preferred, or Optional
- **Count Range**: Minimum and maximum staff per shift
- **Qualifications**: Required certifications or experience
- **Shift Specific**: Requirements vary by individual shifts
- **Notes**: Additional requirement details

## Usage Flow

### For Group Administrators

1. **Access Settings**: From the admin dashboard, click "Settings" on any group card
2. **Configure General**: Set basic schedule parameters and rules
3. **Define Shifts**: Create shift templates for different schedule types
4. **Set Role Requirements**: Define which roles are needed and in what quantities
5. **Configure AI**: Set up automation and notification preferences
6. **Validate**: Use the validation tool to check for conflicts or issues
7. **Save**: Save all changes with automatic validation

### API Integration

```typescript
// Get current settings
const response = await fetch(`/api/groups/${groupId}/settings`, {
  headers: { 'Authorization': `Bearer ${token}` }
});

// Update settings
await fetch(`/api/groups/${groupId}/settings`, {
  method: 'PUT',
  headers: { 
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(settingsData)
});

// Validate configuration
const validation = await fetch(`/api/groups/${groupId}/settings/validate`, {
  method: 'POST',
  body: JSON.stringify(settingsData)
});
```

## Security & Authorization

- **Admin-Only Access**: All endpoints require group admin privileges
- **Input Validation**: Comprehensive server-side validation
- **CSRF Protection**: Laravel Sanctum token-based authentication
- **Rate Limiting**: API rate limiting for security
- **Audit Trail**: All changes are logged for accountability

## Integration with Existing System

The CRUD system integrates seamlessly with existing EasyCall components:

- **Groups & Roles**: Uses existing Group and Role models
- **User Management**: Leverages current user/group relationships
- **Scheduling Engine**: Settings directly impact schedule generation
- **AI System**: Configuration drives AI optimization behavior
- **Notifications**: Settings control when and how users are notified

## Testing & Validation

- **Settings Validation**: Real-time validation with helpful feedback
- **Conflict Detection**: Identifies contradictory settings
- **Preview Mode**: See how settings affect schedule generation
- **Reset Functionality**: Safe reset to system defaults
- **Export/Import**: Share configurations between groups

## Future Enhancements

Planned improvements include:
- **Configuration Templates**: Save and reuse setting profiles
- **Bulk Operations**: Apply settings to multiple groups
- **Advanced Analytics**: Detailed reporting on setting effectiveness
- **Approval Workflows**: Multi-step approval for critical changes
- **Integration APIs**: Connect with external scheduling systems
