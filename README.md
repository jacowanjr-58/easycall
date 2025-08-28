# EasyCall - Medical Scheduling Platform

**A comprehensive medical scheduling system built with Laravel 12 and React 18, designed for healthcare professionals and medical practices.**

## 🏥 About EasyCall

EasyCall is a professional-grade medical scheduling platform that enables healthcare professionals (MDs, PAs, NPs) to create, manage, and participate in on-call schedules. The system provides intelligent scheduling algorithms, advanced preference management, professional supervision pairing, and comprehensive administrative tools.

## ✨ Core Features

### 🔐 **Professional Authentication & Profiles**

-   **Medical Professional Types**: MD, PA, NP with specialties and credentials
-   **Administrator Roles**: Office admin, hospital admin, group admin
-   **Professional Credentials**: License numbers, board certifications, hospital affiliations
-   **Comprehensive Specialties**: 40+ medical specialties across all categories
-   **Years of Experience**: Professional experience tracking

### 👥 **Group Management & Administration**

-   **Multi-Group Support**: Create and manage multiple medical practices/groups
-   **Role-Based Permissions**: Admin, member, readonly access levels
-   **User Invitation System**: Email-based user creation and invitation workflow
-   **Member Management**: Add/remove members, change roles, track participation
-   **Group Settings**: Timezone, shift preferences, custom policies

### 📅 **Advanced Scheduling System**

-   **Interactive Schedule Board**: FullCalendar drag-and-drop interface
-   **Multiple Scheduling Algorithms**: Round-robin, load-balancing, preference-based, AI-optimized
-   **Custom Role Management**: Group admins can create custom roles per schedule
-   **User Opt-Out System**: Providers can opt out of specific roles (select N/A)
-   **Real-Time Conflict Detection**: Automatic detection and resolution suggestions
-   **Bulk Operations**: Mass schedule editing, copying templates, bulk assignments

### 🏥 **Medical Supervision & Pairing**

-   **APP-MD Pairing**: Link Advanced Practice Providers (NPs/PAs) with supervising MDs
-   **Professional Credentials**: Track and validate medical licenses and certifications
-   **Role Pairing Rules**: Configurable supervision requirements per schedule
-   **Assistant Call Roles**: Specialized roles for supervised medical professionals

### 🎯 **Enhanced Preference Management**

-   **Individual Preferences**: Custom preferences per user per group
-   **Scheduling Constraints**: Ideal shifts per month, preferred days, max consecutive days
-   **Availability Settings**: Time-based availability, shift type preferences
-   **Workload Preferences**: Balanced distribution based on provider capacity
-   **Weekend & Holiday Settings**: Flexible availability for special periods
-   **Call Schedule Preferences**: Primary, backup, or no-call preferences

### 🏖️ **Comprehensive Time-Off Management**

-   **Multiple Time-Off Types**: Vacation, sick leave, personal, conference, emergency
-   **Admin Approval Workflow**: Request, review, approve/deny system
-   **Coverage Arrangements**: Track coverage assignments for time-off periods
-   **Partial Day Support**: Half-day and custom time-off periods
-   **Emergency Contacts**: Notification system for emergency time-off

### 🤖 **Intelligent Automation**

-   **AI-Powered Autofill**: Smart schedule generation respecting all constraints
-   **Preference Learning**: System learns from schedule patterns and adjustments
-   **Fairness Algorithms**: Balanced workload distribution across providers
-   **Vacation Integration**: Automatic respect for approved time-off
-   **Conflict Prevention**: Real-time validation and conflict resolution

### 📊 **Analytics & Reporting**

-   **Schedule Analytics**: Workload distribution, assignment history, utilization reports
-   **Performance Metrics**: Algorithm efficiency, conflict rates, user satisfaction
-   **Export Capabilities**: ICS calendar feeds, PDF reports, Excel exports
-   **Audit Trail**: Complete tracking of schedule changes and administrative actions

## 🚀 Technology Stack

### Backend

-   **Laravel 12**: Modern PHP framework with latest features
-   **PostgreSQL**: Robust relational database with advanced features
-   **Laravel Sanctum**: Secure API authentication and session management
-   **Spatie Laravel Data**: Type-safe data objects with automatic validation
-   **Laravel Wayfinder**: Type-safe route generation for frontend integration
-   **Laravel Mail**: Professional email system for invitations and notifications

### Frontend

-   **React 18**: Modern component-based UI with hooks and context
-   **TypeScript**: Full type safety across the entire application
-   **Inertia.js**: SPA architecture without API complexity
-   **FullCalendar**: Professional-grade scheduling interface
-   **TailwindCSS 4**: Modern utility-first styling with custom design system
-   **Vite**: Lightning-fast build tool with hot module replacement

### Architecture

-   **Laravel Boost Patterns**: Clean separation of concerns and maintainable code
-   **Resource Data Objects**: Structured API responses and data presentation
-   **Form Data Objects**: Comprehensive validation and input handling
-   **Type-Safe APIs**: Automatic TypeScript generation from PHP classes
-   **Multi-Tenant Design**: Secure data isolation per medical group

## 📊 Database Schema

### Core Entities

-   **Groups**: Medical practice groups with policies and settings
-   **Users**: Medical professionals with credentials and specialties
-   **Providers**: Group-specific provider profiles and preferences
-   **Roles**: Customizable on-call positions (Primary, Backup, Weekend, etc.)
-   **Assignments**: Schedule entries linking providers to specific shifts
-   **Vacations**: Comprehensive time-off tracking with approval workflow
-   **Rules**: Configurable business logic for intelligent scheduling

### Advanced Features

-   **Role Pairing Rules**: APP-MD supervision requirements and pairing logic
-   **User Pairing Preferences**: Individual preferences for professional supervision
-   **User Invitations**: Email-based invitation and account creation system
-   **Professional Credentials**: Medical license and certification tracking

## 🛠 Installation & Setup

### Prerequisites

-   PHP 8.2+ with required extensions
-   Node.js 18+ with npm or yarn
-   PostgreSQL 13+ database server
-   Laravel Herd (recommended) or standard LAMP/LEMP setup
-   Composer for PHP dependency management

### Quick Start

```bash
# Clone repository and install dependencies
git clone <repository-url>
cd easycall
composer install
npm install

# Database configuration
createdb easycall
cp .env.example .env
# Configure database credentials in .env file

# Run migrations and seed sample data
php artisan migrate --seed

# Start development environment
# Option 1: Laravel Herd (recommended)
# Access at http://easycall.test

# Option 2: Traditional development server
php artisan serve
npm run dev
```

### Environment Configuration

```env
# Database Configuration
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=easycall
DB_USERNAME=your_username
DB_PASSWORD=your_password

# Mail Configuration (for invitations)
MAIL_MAILER=smtp
MAIL_HOST=your_smtp_host
MAIL_PORT=587
MAIL_USERNAME=your_email
MAIL_PASSWORD=your_password
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=noreply@easycall.com
MAIL_FROM_NAME="EasyCall Medical Scheduling"

# Application Settings
APP_NAME="EasyCall"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://easycall.test
```

## 🏗 Laravel Boost Architecture

### Data Objects Structure

```
app/Data/
├── Resources/          # API response objects
│   ├── GroupResourceData.php
│   ├── ProviderResourceData.php
│   ├── AssignmentResourceData.php
│   ├── RoleResourceData.php
│   ├── VacationResourceData.php
│   └── RuleResourceData.php
└── Forms/              # Validation objects
    ├── GroupFormData.php
    ├── ProviderFormData.php
    ├── AssignmentFormData.php
    ├── AutofillScheduleFormData.php
    └── ScheduleEventsFormData.php
```

### API Endpoints

#### Core Scheduling

```
GET    /api/groups                      # List user's groups
POST   /api/groups                      # Create new group
GET    /api/groups/{group}              # Get group details
PUT    /api/groups/{group}              # Update group
DELETE /api/groups/{group}              # Delete group

GET    /api/groups/{group}/schedule     # Fetch schedule events
POST   /api/groups/{group}/assignments  # Create assignment
PUT    /api/assignments/{assignment}    # Update assignment
DELETE /api/assignments/{assignment}    # Delete assignment
POST   /api/groups/{group}/autofill     # Auto-generate schedule
```

#### Role Management

```
GET    /api/groups/{group}/roles        # List group roles
POST   /api/groups/{group}/roles        # Create custom role
PUT    /api/roles/{role}                # Update role
DELETE /api/roles/{role}                # Delete role
```

#### User Management & Invitations

```
GET    /api/groups/{group}/members      # List group members
POST   /api/groups/{group}/invite       # Invite user to group
PUT    /api/group-members/{member}      # Update member role
DELETE /api/group-members/{member}      # Remove member

POST   /api/user-invitations            # Create user invitation
GET    /api/user-invitations            # List invitations
POST   /api/user-invitations/{token}/accept  # Accept invitation
```

#### Professional Pairing

```
GET    /api/groups/{group}/pairing-rules     # List pairing rules
POST   /api/groups/{group}/pairing-rules     # Create pairing rule
PUT    /api/pairing-rules/{rule}             # Update pairing rule
DELETE /api/pairing-rules/{rule}             # Delete pairing rule

GET    /api/users/{user}/pairing-preferences # Get user pairing preferences
PUT    /api/users/{user}/pairing-preferences # Update pairing preferences
```

#### Administrative Features

```
GET    /api/groups/{group}/user-preferences  # List user preferences (admin)
PUT    /api/groups/{group}/users/{user}/preferences  # Update user preferences (admin)
GET    /api/groups/{group}/audit-trail       # View schedule change history
```

#### Calendar Integration

```
GET    /calendar/{group}/feed.ics       # ICS calendar feed
GET    /api/groups/{group}/export       # Export schedule data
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
    custom_roles: RoleResourceData[];
    members: ProviderResourceData[];
    // ... more properties
}

interface RolePairingRuleResourceData {
    id: number;
    group_id: number;
    primary_role_id: number;
    required_role_id: number;
    required_professional_type: "MD" | "PA" | "NP";
    is_required: boolean;
    created_at: string;
}

interface UserInvitationResourceData {
    id: number;
    email: string;
    first_name: string;
    last_name: string;
    professional_type: "MD" | "PA" | "NP";
    status: "pending" | "accepted" | "expired";
    invited_by: string;
    created_at: string;
    expires_at: string;
}
```

## 🎯 Usage Examples

### Creating Custom Roles

```php
// Group admin creates custom role
$role = GroupRoleFormData::from($request)->toModel();
$role->group_id = $group->id;
$role->save();

return RoleResourceData::from($role);
```

### Setting Up APP-MD Pairing

```php
// Create pairing rule for NP requiring MD supervision
$pairingRule = RolePairingRuleFormData::from([
    'group_id' => $group->id,
    'primary_role_id' => $npRole->id,
    'required_role_id' => $mdRole->id,
    'required_professional_type' => 'MD',
    'is_required' => true
])->toModel();

$pairingRule->save();
```

### User Invitation Workflow

```php
// Admin invites new user to group
$invitation = UserInvitationFormData::from([
    'email' => 'doctor@hospital.com',
    'first_name' => 'Dr. Jane',
    'last_name' => 'Smith',
    'professional_type' => 'MD',
    'group_id' => $group->id
])->toModel();

// Send invitation email
Mail::to($invitation->email)->send(new InviteUser($invitation));
```

### Advanced Preference Management

```php
// Admin updates user preferences for specific group
$preferences = AdminPreferenceFormData::from($request);
$user->updatePreferencesForGroup($group, $preferences->toArray());

return UserPreferenceResourceData::from($user, $group);
```

### Intelligent Autofill System

The advanced autofill algorithms consider multiple factors:

**Core Constraints:**

-   Provider vacation schedules and time-off requests
-   Professional credentials and role eligibility
-   APP-MD pairing requirements for supervision
-   User opt-out preferences (N/A selections)
-   Group policies (weekends, holidays, DST handling)

**Preference Integration:**

-   Ideal shifts per month targets
-   Preferred days of the week
-   Maximum consecutive days limits
-   Minimum rest periods between shifts
-   Weekend and holiday availability
-   Shift type preferences (day vs. night)

**Fairness Algorithms:**

-   Historical assignment pattern analysis
-   Workload distribution balancing
-   Experience level considerations
-   Learning from schedule adjustments

### Frontend Integration

```typescript
// Type-safe API calls with full typing
const assignment: AssignmentResourceData = await api.post("/assignments", {
    group_id: 1,
    provider_id: 2,
    role_id: 1,
    date: "2025-08-26",
    shift_start: "07:00:00",
    shift_length_hours: 24,
});

// Custom role management
const customRole: RoleResourceData = await api.post("/groups/1/roles", {
    name: "Senior Attending",
    description: "Senior physician with supervisory responsibilities",
    color: "#FF6B6B",
    sort_order: 1,
});

// User invitation workflow
const invitation: UserInvitationResourceData = await api.post(
    "/user-invitations",
    {
        email: "newdoctor@hospital.com",
        first_name: "Dr. Sarah",
        last_name: "Johnson",
        professional_type: "MD",
        specialty: "Emergency Medicine",
        license_number: "MD123456",
        group_id: 1,
    }
);
```

## 📅 Advanced Features

### Professional Supervision System

-   **APP-MD Pairing**: Automatic pairing of Advanced Practice Providers with supervising physicians
-   **Credential Validation**: Track medical licenses, board certifications, and hospital privileges
-   **Supervision Rules**: Configurable requirements per role and schedule type
-   **Professional Development**: Track continuing education and certification renewals

### User Preference Engine

-   **Individual Preferences**: Customizable per user per group for maximum flexibility
-   **Scheduling Constraints**:
    -   Ideal shifts per month (8-24 range)
    -   Preferred days of the week (multi-select)
    -   Maximum consecutive days (1-10 limit)
    -   Minimum rest days between stretches
-   **Workload Management**: Balanced distribution based on capacity and experience
-   **Special Circumstances**: Weekend preferences, holiday availability, call schedule preferences

### Administrative Controls

-   **Scoped Management**: Group admins can only manage users within their groups
-   **Preference Override**: Admins can set and modify user preferences as needed
-   **Invitation System**: Email-based user creation with professional credential collection
-   **Audit Trail**: Complete tracking of all schedule changes and administrative actions

### Calendar Integration & Export

#### ICS Feed Support

```
GET /calendar/{group}/feed.ics
```

Provides RFC 5545 compliant calendar feeds compatible with:

-   **Microsoft Outlook**: Full integration with calendar sync
-   **Google Calendar**: Automatic schedule updates
-   **Apple Calendar**: iOS and macOS native support
-   **Cozi Family Calendar**: Family schedule coordination
-   **Any RFC 5545 compliant application**: Universal compatibility

#### Advanced Export Options

-   **PDF Reports**: Professional schedule printouts with group branding
-   **Excel Exports**: Detailed spreadsheets for payroll and administrative use
-   **Email Notifications**: Automated schedule updates and change notifications
-   **Mobile Calendar Sync**: Real-time updates across all devices

## 🔧 Development

### Running the Application

```bash
# Development environment
php artisan serve
npm run dev

# Access application
# Herd: http://easycall.test
# Standard: http://localhost:8000
```

### Database Management

```bash
# Run fresh migrations
php artisan migrate:fresh --seed

# Run specific seeder
php artisan db:seed --class=EasyCallSeeder

# Create new migration
php artisan make:migration create_new_table

# Generate model with migration
php artisan make:model NewModel -m
```

### Running Tests

```bash
# Backend tests
php artisan test
php artisan test --filter=SchedulingTest

# Frontend tests
npm test
npm run test:watch

# Full test suite
php artisan test && npm test
```

### Code Generation

```bash
# Generate new Data classes
php artisan make:data UserResourceData --resource
php artisan make:data UserFormData --form

# Cache Data structures for performance
php artisan data:cache-structures

# Generate TypeScript interfaces
php artisan typescript:generate

# Clear all caches
php artisan optimize:clear
```

### API Documentation

```bash
# Generate API documentation
php artisan api:generate

# View API docs
# Visit: http://easycall.test/docs
```

## 🚀 Deployment

### Production Setup

```bash
# Environment preparation
cp .env.example .env.production
# Configure production database and mail settings

# Database setup
php artisan migrate --force
php artisan db:seed --class=ProductionSeeder

# Performance optimization
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan data:cache-structures

# Frontend build
npm run build
```

### Laravel Herd Deployment

EasyCall is optimized for Laravel Herd:

-   **Automatic SSL**: Zero-configuration HTTPS certificates
-   **Local Domains**: Clean URLs without port numbers
-   **PHP Management**: Seamless PHP version switching
-   **Database Tools**: Built-in database management
-   **Mail Testing**: Local mail catching for development

### Production Environment Variables

```env
# Production settings
APP_ENV=production
APP_DEBUG=false
APP_URL=https://your-domain.com

# Database (production)
DB_CONNECTION=pgsql
DB_HOST=your-db-host
DB_DATABASE=easycall_production
DB_USERNAME=production_user
DB_PASSWORD=secure_password

# Mail (production)
MAIL_MAILER=smtp
MAIL_HOST=your-smtp-server
MAIL_PORT=587
MAIL_USERNAME=your-email
MAIL_PASSWORD=your-app-password
MAIL_ENCRYPTION=tls

# Cache & Sessions
CACHE_DRIVER=redis
SESSION_DRIVER=redis
QUEUE_CONNECTION=redis

# Security
SESSION_SECURE_COOKIE=true
SANCTUM_STATEFUL_DOMAINS=your-domain.com
```

### Docker Deployment (Optional)

```bash
# Build Docker image
docker build -t easycall .

# Run with docker-compose
docker-compose up -d

# Database migrations in container
docker-compose exec app php artisan migrate --force
```

## 🔐 Security & Compliance

### Security Features

-   **Laravel Sanctum**: Secure API authentication with CSRF protection
-   **Input Validation**: Comprehensive validation via Data objects
-   **SQL Injection Prevention**: Eloquent ORM with parameter binding
-   **XSS Protection**: Automatic output escaping in React components
-   **Authorization Policies**: Role-based access control throughout application
-   **HTTPS Enforcement**: Production-ready SSL/TLS configuration

### Medical Compliance Considerations

-   **Data Privacy**: HIPAA-ready architecture for protected health information
-   **Audit Logging**: Complete trail of all schedule changes and user actions
-   **Access Controls**: Granular permissions for different user roles
-   **Data Encryption**: Sensitive data encryption at rest and in transit
-   **Backup & Recovery**: Regular automated backups with point-in-time recovery

### Production Security Checklist

-   [ ] Enable HTTPS in production environment
-   [ ] Configure strong session and API security
-   [ ] Set up regular security updates and monitoring
-   [ ] Implement backup and disaster recovery procedures
-   [ ] Review and configure CORS policies
-   [ ] Enable rate limiting for API endpoints
-   [ ] Set up intrusion detection and monitoring

## 🧪 Testing

### Backend Testing

```bash
# Run all tests
php artisan test

# Test specific features
php artisan test --filter=SchedulingTest
php artisan test --filter=UserInvitationTest
php artisan test --filter=PairingRuleTest

# Coverage report
php artisan test --coverage
```

### Frontend Testing

```bash
# Unit tests
npm test

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# Watch mode for development
npm run test:watch
```

### Test Database

```bash
# Create test database
createdb easycall_test

# Run tests with fresh database
php artisan test --env=testing --migrate-fresh
```

## 🤝 Contributing

### Development Guidelines

This project follows Laravel Boost patterns and modern development practices:

**Backend Standards:**

-   Use Data objects for all API interactions (Resource + Form objects)
-   Implement comprehensive validation in Form Data objects
-   Follow Laravel conventions for naming and structure
-   Write feature tests for all API endpoints
-   Use Eloquent relationships properly with type hints

**Frontend Standards:**

-   TypeScript for all components with proper typing
-   React hooks patterns with proper dependency arrays
-   Tailwind CSS for styling following design system
-   Component composition over inheritance
-   Proper error handling and loading states

**Code Quality:**

-   PSR-12 coding standards for PHP
-   ESLint and Prettier for TypeScript/React
-   Comprehensive test coverage (>80% target)
-   Clean commit messages following conventional commits
-   Code review required for all pull requests

### Getting Started

```bash
# Fork and clone repository
git clone your-fork-url
cd easycall

# Install dependencies
composer install
npm install

# Set up development environment
cp .env.example .env
php artisan key:generate
php artisan migrate --seed

# Start development
php artisan serve
npm run dev
```

## 🆘 Support & Documentation

### Getting Help

-   **Documentation**: Comprehensive guides in `/docs` directory
-   **API Reference**: Available at `/docs/api` in development
-   **Issue Tracking**: GitHub Issues for bug reports and feature requests
-   **Community**: Discussions and Q&A in GitHub Discussions

### Performance Monitoring

-   **Application Performance**: Built-in Laravel monitoring
-   **Database Queries**: Debugbar for development query analysis
-   **Frontend Performance**: Vite build optimization and code splitting
-   **Error Tracking**: Integration-ready for services like Sentry

## 📄 License

MIT License - see LICENSE file for details.

### Commercial Use

This software is provided under the MIT license and may be used for commercial purposes. For medical practice use, ensure compliance with local healthcare regulations and data protection laws.

---

**🏥 Built with care for healthcare professionals using modern Laravel Boost architecture patterns.**

_Empowering medical teams with intelligent scheduling solutions._
