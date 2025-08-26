# Laravel Boost Quick Reference

## 🚀 Command Reference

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
# Access at: http://app.easycall.test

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

## 📁 File Organization

### Data Objects
```
app/Data/
├── Resources/     # API responses (OUT)
├── Forms/         # Form validation (IN)
└── Filters/       # Query filters
```

### TypeScript Types
```
resources/js/types/
└── api.ts         # Generated interfaces
```

## 🎯 Code Patterns

### Resource Data Object
```php
#[TypeScript]
class GroupResourceData extends Data
{
    public function __construct(
        public int $id,
        public string $name,
        // Lazy relationships
        public null|Lazy|DataCollection $providers,
    ) {}
}
```

### Form Data Object
```php
#[TypeScript]
class GroupFormData extends Data
{
    public function __construct(
        #[Required, StringType]
        public string $name,
    ) {}

    public function toModel(): Group
    {
        return new Group($this->toArray());
    }
}
```

### Controller Usage
```php
public function store(GroupFormData $data)
{
    $group = $data->toModel();
    $group->save();
    
    return GroupResourceData::from($group);
}
```

### TypeScript Integration
```typescript
interface GroupResourceData {
  id: number;
  name: string;
  providers?: ProviderResourceData[];
}

const group: GroupResourceData = await api.get('/groups/1');
```

## 🔧 Configuration Files

### Key Environment Variables
```env
DB_CONNECTION=pgsql
DB_DATABASE=easycall
DB_USERNAME=your_username
DB_PASSWORD=your_password
```

### Package Dependencies
```json
{
  "spatie/laravel-data": "^4.0",
  "spatie/typescript-transformer": "^2.5",
  "inertiajs/inertia-laravel": "^2.0",
  "@vitejs/plugin-react": "^5.0"
}
```

## 🏗 Database Schema

### Core Tables
- `groups` - Medical practice groups
- `providers` - Physicians, PAs, NPs
- `roles` - On-call positions
- `assignments` - Schedule entries
- `vacations` - Time-off tracking
- `rules` - Business logic

### Key Relationships
```php
Group -> hasMany(Provider)
Group -> hasMany(Assignment)
Assignment -> belongsTo(Group, Provider, Role)
Provider -> hasMany(Vacation)
```

## 🌐 API Endpoints

### Schedule Management
```
GET    /api/groups/{group}/schedule
POST   /api/groups/{group}/assignments
PUT    /api/assignments/{assignment}
DELETE /api/assignments/{assignment}
POST   /api/groups/{group}/autofill
```

### Calendar Integration
```
GET /calendar/{group}/feed.ics
```

## 🎨 Frontend Components

### FullCalendar Integration
```typescript
const events: CalendarEvent[] = assignments.map(assignment => ({
  id: assignment.id,
  title: `${assignment.role.name}: ${assignment.provider.name}`,
  start: `${assignment.date}T${assignment.shift_start}`,
  end: moment(start).add(assignment.shift_length_hours, 'hours'),
}));
```

## 🧪 Testing

### Feature Test Example
```php
$response = $this->postJson('/api/assignments', [
    'group_id' => 1,
    'provider_id' => 2,
    'role_id' => 1,
    'date' => '2025-08-26',
    'shift_start' => '07:00:00',
    'shift_length_hours' => 24
]);

$response->assertStatus(201);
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

---

**Quick reference for Laravel Boost patterns in EasyCall application.**
