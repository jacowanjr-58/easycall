# EasyCall Development Guide

## Laravel Boost Architecture Implementation

This document outlines the Laravel Boost patterns implemented in EasyCall and serves as a reference for development practices.

## Data Object Architecture

### Resource Data Objects
Located in `app/Data/Resources/`, these objects represent data going OUT of the application (API responses, views):

```php
// Example: GroupResourceData.php
#[TypeScript]
class GroupResourceData extends Data
{
    public function __construct(
        public int $id,
        public string $name,
        public string $time_zone,
        // ... other properties
        
        // Lazy-loaded relationships
        #[DataCollectionOf(ProviderResourceData::class)]
        public null|Lazy|DataCollection $providers,
    ) {}
}
```

**Key Features:**
- `#[TypeScript]` attribute for automatic type generation
- Lazy-loaded relationships to avoid N+1 queries
- Immutable data transfer objects
- Automatic serialization for APIs

### Form Data Objects
Located in `app/Data/Forms/`, these objects handle data coming INTO the application (form submissions, API requests):

```php
// Example: GroupFormData.php
#[TypeScript]
class GroupFormData extends Data
{
    public function __construct(
        #[Required, StringType, Min(1), Max(255)]
        public string $name,
        
        #[Required, StringType]
        public string $time_zone,
        // ... validation attributes
    ) {}

    public function toModel(): Group
    {
        return new Group($this->toArray());
    }

    public function updateModel(Group $group): Group
    {
        return $group->fill($this->toArray());
    }
}
```

**Key Features:**
- Built-in validation attributes
- `toModel()` method for creating new models
- `updateModel()` method for updating existing models
- Type-safe form handling

## Directory Structure

```
app/Data/
├── Resources/              # Data going OUT (API responses)
│   ├── GroupResourceData.php
│   ├── ProviderResourceData.php
│   ├── AssignmentResourceData.php
│   ├── RoleResourceData.php
│   ├── RuleResourceData.php
│   └── VacationResourceData.php
│
├── Forms/                  # Data coming IN (form submissions)
│   ├── GroupFormData.php
│   ├── ProviderFormData.php
│   ├── AssignmentFormData.php
│   └── AutofillScheduleFormData.php
│
└── Filters/               # Query filtering (future)
    └── ScheduleFilterData.php
```

## Controller Patterns

### Using Data Objects in Controllers

```php
class ScheduleController extends Controller
{
    public function index(Request $request, Group $group)
    {
        $assignments = $group->assignments()
            ->with(['provider', 'role'])
            ->whereBetween('date', [$from, $to])
            ->get();
            
        // Transform to Resource Data
        $events = $assignments->map(function($assignment) {
            return AssignmentResourceData::from($assignment);
        });
        
        return response()->json($events);
    }

    public function store(AssignmentFormData $data, Group $group)
    {
        // Data is automatically validated
        $assignment = $data->toModel();
        $assignment->group_id = $group->id;
        $assignment->save();
        
        // Return typed response
        return AssignmentResourceData::from($assignment);
    }
}
```

## TypeScript Integration

### Automatic Type Generation
All Data classes marked with `#[TypeScript]` generate corresponding TypeScript interfaces:

```typescript
// Generated in resources/js/types/api.ts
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

export interface GroupFormData {
  name: string;
  time_zone: string;
  default_shift_start: string;
  default_shift_length_hours: number;
  weekend_policy: 'include' | 'exclude' | 'optional';
  dst_policy: 'auto' | 'manual';
}
```

### Frontend Usage
```typescript
// Type-safe API calls
const createAssignment = async (data: AssignmentFormData): Promise<AssignmentResourceData> => {
  const response = await api.post('/assignments', data);
  return response.data;
};

// FullCalendar integration
const events: CalendarEvent[] = assignments.map((assignment: AssignmentResourceData) => ({
  id: assignment.id,
  title: `${assignment.role.name}: ${assignment.provider.name}`,
  start: `${assignment.date}T${assignment.shift_start}`,
  end: moment(`${assignment.date}T${assignment.shift_start}`)
    .add(assignment.shift_length_hours, 'hours')
    .toISOString(),
  extendedProps: {
    role_id: assignment.role_id,
    provider_id: assignment.provider_id,
    notes: assignment.notes
  }
}));
```

## Database Design

### Key Tables
- `groups`: Medical practice groups with policies
- `providers`: Physicians, PAs, NPs with specialties
- `roles`: On-call positions (Primary, Backup, etc.)
- `assignments`: Schedule entries
- `vacations`: Provider time-off
- `rules`: Business logic configuration

### Relationships
```php
// Group Model
class Group extends Model
{
    public function providers()
    {
        return $this->hasMany(Provider::class);
    }
    
    public function assignments()
    {
        return $this->hasMany(Assignment::class);
    }
}

// Assignment Model
class Assignment extends Model
{
    public function group()
    {
        return $this->belongsTo(Group::class);
    }
    
    public function provider()
    {
        return $this->belongsTo(Provider::class);
    }
    
    public function role()
    {
        return $this->belongsTo(Role::class);
    }
}
```

## Validation Patterns

### Form Data Validation
```php
class ProviderFormData extends Data
{
    public function __construct(
        #[Required, StringType, Min(1), Max(255)]
        public string $name,

        #[Required, Email, Max(255)]
        public string $email,

        #[StringType, Max(20)]
        public ?string $phone = null,

        #[Required, Exists('groups', 'id')]
        public int $group_id,

        public bool $is_active = true,
    ) {}
}
```

### Custom Validation Rules
```php
// In FormData classes
#[Required, DateFormat('Y-m-d')]
public string $date;

#[Required, In(['include', 'exclude', 'optional'])]
public string $weekend_policy;

#[Required, Min(1), Max(24)]
public int $shift_length_hours;
```

## API Design

### RESTful Endpoints
```
GET    /api/groups                     # List groups
POST   /api/groups                     # Create group
GET    /api/groups/{group}             # Show group
PUT    /api/groups/{group}             # Update group
DELETE /api/groups/{group}             # Delete group

GET    /api/groups/{group}/schedule    # Get schedule
POST   /api/groups/{group}/assignments # Create assignment
PUT    /api/assignments/{assignment}   # Update assignment
DELETE /api/assignments/{assignment}   # Delete assignment

POST   /api/groups/{group}/autofill    # Generate schedule
GET    /calendar/{group}/feed.ics      # ICS calendar feed
```

### Response Formats
```json
// Assignment Resource Response
{
  "id": 1,
  "group_id": 1,
  "provider_id": 2,
  "role_id": 1,
  "date": "2025-08-26",
  "shift_start": "07:00:00",
  "shift_length_hours": 24,
  "notes": null,
  "created_at": "2025-08-25T20:08:08.000000Z",
  "updated_at": "2025-08-25T20:08:08.000000Z",
  "group": { /* GroupResourceData */ },
  "provider": { /* ProviderResourceData */ },
  "role": { /* RoleResourceData */ }
}
```

## Performance Considerations

### Data Object Caching
```bash
# Cache Data structures for production
php artisan data:cache-structures
```

### Lazy Loading
```php
// In Resource Data objects
public null|Lazy|DataCollection $providers;

// Usage in controller
return GroupResourceData::from($group)
    ->include('providers', 'assignments.role');
```

### Database Optimization
- Foreign key indexes on all relationship columns
- Composite indexes on common query patterns
- Pagination for large datasets

## Testing Patterns

### Feature Tests
```php
class ScheduleControllerTest extends TestCase
{
    public function test_can_create_assignment()
    {
        $data = AssignmentFormData::from([
            'group_id' => 1,
            'provider_id' => 2,
            'role_id' => 1,
            'date' => '2025-08-26',
            'shift_start' => '07:00:00',
            'shift_length_hours' => 24
        ]);
        
        $response = $this->postJson('/api/assignments', $data->toArray());
        
        $response->assertStatus(201)
                ->assertJsonStructure(['id', 'group_id', 'provider_id']);
    }
}
```

### Data Object Tests
```php
class AssignmentFormDataTest extends TestCase
{
    public function test_validates_required_fields()
    {
        $this->expectException(ValidationException::class);
        
        AssignmentFormData::validateAndCreate([
            'group_id' => null, // Required field missing
        ]);
    }
}
```

## Deployment Checklist

### Production Setup
1. ✅ Environment configuration
2. ✅ Database migrations
3. ✅ Data structure caching
4. ✅ Frontend build
5. ✅ Queue worker setup
6. ✅ Logging configuration

### Laravel Herd Setup
1. ✅ Local domain configuration
2. ✅ SSL certificate setup
3. ✅ PHP version management
4. ✅ Database connection

## 🏗 Recent Updates (August 26, 2025)

### ✅ Authorization System Implemented
- **Multi-tenant user management**: Users can belong to multiple groups with different roles (admin, member, readonly)
- **Group-level permissions**: `GroupPolicy` and `AssignmentPolicy` with proper authorization checks
- **Database structure**: New `group_user` pivot table with role-based access control
- **User relationship methods**: `isGroupAdmin()`, `canBeScheduled()`, `roleInGroup()`

### ✅ Hybrid AI Scheduling Engine
- **`SchedulingEngine` service**: Comprehensive scheduling system with multiple algorithms
- **Algorithm options**: Round-robin, load balancing, preference-based, AI-optimized, and hybrid
- **Intelligent scoring system**: Combines multiple factors for optimal assignment selection
  - Load balancing (30% weight)
  - User preferences (25% weight) 
  - Historical patterns (20% weight)
  - Rule compliance (15% weight)
  - Fairness randomness (10% weight)
- **Vacation conflict detection**: Automatically respects time-off requests
- **Enhanced `AutofillScheduleFormData`**: Supports algorithm selection and AI instructions

### ✅ User Preference System
- **`UserPreference` model**: Individual scheduling preferences per user per group
- **`UserPreferenceFormData`**: Comprehensive preference configuration including:
  - Preferred/avoided days and times
  - Workload preferences (0-200 scale)
  - AI optimization settings
  - Availability constraints
- **`SchedulingRule` model**: Group-specific rules with priority system

### ✅ Database Enhancements
```sql
-- New tables added:
- group_user (user-group relationships with roles)
- scheduling_rules (flexible rule configurations)  
- user_preferences (individual scheduling preferences)
```

### ✅ API Improvements
- **Enhanced autofill endpoint**: Now supports algorithm selection and returns detailed results
- **Proper authorization**: All endpoints use new policy system
- **TypeScript integration**: All new data structures auto-generate frontend types

### 🔧 Updated Models
- **User model**: Added group relationship methods and role checking
- **Group model**: Added user relationships and admin/schedulable user queries
- **Assignment model**: Enhanced with AI-generated tracking

---

## Future Enhancements

### Planned Features
- Authorization policies using Spatie Permission
- Real-time updates with Laravel Reverb
- Advanced reporting with Laravel Excel
- Mobile app using Laravel Sanctum API
- Epic MyChart integration
- SMS notifications for schedule changes

### Architecture Improvements
- Event sourcing for audit trails
- CQRS pattern for complex queries
- Redis caching for frequently accessed data
- Elasticsearch for advanced search capabilities

---

## 🚀 Quick Command Reference

### Data Object Generation
```bash
# Create Resource Data (for API responses)
php artisan make:data GroupResourceData --resource

# Create Form Data (for validation)
php artisan make:data GroupFormData --form

# Cache Data structures for performance
php artisan data:cache-structures
```

### Development Server
```bash
# With Laravel Herd (recommended)
# Access at: http://easycall.test

# Or traditional serve
php artisan serve

# Frontend development
npm run dev
```

### Database Operations
```bash
# Run migrations and seed data
php artisan migrate --seed

# Specific seeder
php artisan db:seed --class=EasyCallSeeder

# Refresh database
php artisan migrate:fresh --seed
```

## 🔧 Configuration

### Key Environment Variables
```env
DB_CONNECTION=pgsql
DB_DATABASE=easycall
DB_USERNAME=your_username
DB_PASSWORD=your_password
```

## 🚨 Troubleshooting

### Common Issues
1. **Vite Build Errors**: Remove wayfinder plugin temporarily
2. **Database Connection**: Check PostgreSQL service and credentials
3. **Type Generation**: Ensure `#[TypeScript]` attributes on Data classes
4. **Permission Denied**: Check file permissions in storage/ and bootstrap/cache/

### Debug Commands
```bash
# Check Data structures
php artisan data:cache-structures

# Clear caches
php artisan cache:clear
php artisan config:clear
php artisan view:clear

# Database status
php artisan migrate:status
```

**This guide serves as the definitive reference for EasyCall's Laravel Boost architecture implementation.**
