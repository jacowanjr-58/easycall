# EasyCall - On-Call Scheduling Application

**A sophisticated physician on-call scheduling system built with Laravel 12 and React 18, following Laravel Boost architecture patterns.**

## 🏥 About EasyCall

EasyCall is a comprehensive on-call scheduling application designed specifically for medical groups and physician practices. It provides intelligent scheduling, rule-based automation, vacation management, and seamless calendar integration with popular platforms like Outlook, Google Calendar, and Cozi.

### Key Features

- **Drag & Drop Scheduling**: Interactive FullCalendar interface for easy schedule management
- **Rule-Based Autofill**: Intelligent assignment algorithms respecting fairness, vacations, and preferences
- **Multi-Group Support**: Manage multiple physician groups with different policies
- **Vacation Management**: Track and respect provider availability
- **Calendar Integration**: Export to ICS format for external calendar apps
- **Epic EHR Ready**: Designed for future Epic MyChart integration
- **Type-Safe Development**: Full TypeScript integration with Laravel Data objects

## 🚀 Technology Stack

### Backend
- **Laravel 12**: Modern PHP framework with latest features
- **PostgreSQL**: Robust relational database
- **Laravel Sanctum**: API authentication
- **Spatie Laravel Data**: Type-safe data objects with validation
- **Laravel Wayfinder**: Type-safe route generation

### Frontend
- **React 18**: Modern component-based UI
- **TypeScript**: Full type safety across the stack
- **Inertia.js**: SPA architecture without API complexity
- **FullCalendar**: Professional scheduling interface
- **TailwindCSS 4**: Utility-first styling
- **Vite**: Lightning-fast build tool

### Architecture
- **Laravel Boost Patterns**: Clean separation of concerns
- **Resource Data Objects**: For API responses and data presentation
- **Form Data Objects**: For validation and input handling
- **Type-Safe APIs**: Automatic TypeScript generation from PHP classes

## 📊 Database Schema

### Core Entities
- **Groups**: Medical practice groups with timezone and policy settings
- **Providers**: Physicians, PAs, NPs with specialties and availability
- **Roles**: On-call positions (Primary, Backup, Weekend, etc.)
- **Assignments**: Schedule entries linking providers to shifts
- **Vacations**: Provider time-off tracking
- **Rules**: Configurable business logic for autofill algorithms

## 🛠 Installation & Setup

### Prerequisites
- PHP 8.2+
- Node.js 18+
- PostgreSQL 13+
- Laravel Herd (recommended) or standard Laravel setup

### Quick Start
```bash
# Clone and install dependencies
git clone <repository>
cd app.easycall.io
composer install
npm install

# Database setup
createdb easycall
cp .env.example .env
# Configure database connection in .env
php artisan migrate --seed

# Start development servers
# With Herd: Access at http://app.easycall.test
# Or: php artisan serve
npm run dev
```

### Environment Configuration
```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=easycall
DB_USERNAME=your_username
DB_PASSWORD=your_password
```

## 🏗 Laravel Boost Architecture

### Data Objects Structure
```
app/Data/
├── Resources/          # API response objects
│   ├── GroupResourceData.php
│   ├── ProviderResourceData.php
│   ├── AssignmentResourceData.php
│   └── ...
└── Forms/              # Validation objects
    ├── GroupFormData.php
    ├── ProviderFormData.php
    ├── AssignmentFormData.php
    └── ...
```

### API Endpoints
```
GET    /api/groups/{group}/schedule    # Fetch schedule events
POST   /api/groups/{group}/assignments # Create assignment
PUT    /api/assignments/{assignment}   # Update assignment
DELETE /api/assignments/{assignment}   # Delete assignment
POST   /api/groups/{group}/autofill    # Auto-generate schedule
GET    /calendar/{group}/feed.ics      # ICS calendar feed
```

### TypeScript Integration
All PHP Data classes automatically generate TypeScript interfaces:
```typescript
interface GroupResourceData {
  id: number;
  name: string;
  time_zone: string;
  default_shift_start: string;
  default_shift_length_hours: number;
  // ... more properties
}
```

## 🎯 Usage Examples

### Creating a Schedule Assignment
```php
// Using Form Data for validation
$assignment = AssignmentFormData::from($request)->toModel();
$assignment->save();

// Return typed response
return AssignmentResourceData::from($assignment);
```

### Autofill Algorithm
The intelligent autofill respects:
- Provider vacation schedules
- Fair distribution of shifts
- Role eligibility rules
- Group policies (weekends, DST)
- Historical assignment patterns

### Frontend Integration
```typescript
// Type-safe API calls
const assignment: AssignmentResourceData = await api.post('/assignments', {
  group_id: 1,
  provider_id: 2,
  role_id: 1,
  date: '2025-08-26',
  shift_start: '07:00:00',
  shift_length_hours: 24
});
```

## 📅 Calendar Integration

### ICS Feed Support
```
GET /calendar/{group}/feed.ics
```
Provides standard ICS format compatible with:
- Microsoft Outlook
- Google Calendar
- Apple Calendar
- Cozi Family Calendar
- Any RFC 5545 compliant calendar application

## 🔧 Development

### Running Tests
```bash
php artisan test
npm test
```

### Code Generation
```bash
# Generate new Data classes
php artisan make:data UserResourceData --resource
php artisan make:data UserFormData --form

# Cache Data structures for performance
php artisan data:cache-structures
```

### Database Seeding
The application includes comprehensive seeders:
```bash
php artisan db:seed --class=EasyCallSeeder
```
Creates sample groups, providers, and assignments for development.

## 🚀 Deployment

### Production Setup
1. Configure environment variables
2. Run migrations: `php artisan migrate --force`
3. Cache configuration: `php artisan config:cache`
4. Cache Data structures: `php artisan data:cache-structures`
5. Build frontend: `npm run build`

### Herd Deployment
EasyCall is optimized for Laravel Herd:
- Automatic SSL certificates
- Zero-configuration local domains
- Seamless PHP version management

## 🔐 Security

- Sanctum API authentication
- CSRF protection on all forms
- Input validation via Data objects
- Database query parameter binding
- Authorization policies (planned)

## 🤝 Contributing

This project follows Laravel Boost patterns and modern PHP/TypeScript practices. Please ensure:
- Data objects for all API interactions
- TypeScript interfaces for frontend types
- Comprehensive validation rules
- Clean separation of concerns

## 📄 License

MIT License - see LICENSE file for details.

---

**Built with ❤️ for healthcare professionals using Laravel Boost architecture patterns.**
