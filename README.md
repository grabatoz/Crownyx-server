# Crown Excel Trading CMS

A comprehensive Content Management System for Crown Excel Trading LLC e-commerce landing page, built with NestJS (backend) and React (frontend).

## Features

### Backend (NestJS + Prisma + PostgreSQL)
- ✅ JWT Authentication with role-based access control
- ✅ Products Management (full CRUD with rich features)
- ✅ Categories Management (with Arabic support and reordering)
- ✅ Featured Product Management (Hero section)
- ✅ Site Settings Management
- ✅ Translations/i18n Management (English/Arabic)
- ✅ About Page Content Management
- ✅ Media Library (file uploads)
- ✅ Reviews Moderation
- ✅ Dashboard with statistics

### Frontend (React + Tailwind CSS)
- ✅ Modern, responsive UI with dark mode support
- ✅ Authentication flow
- ✅ Dashboard with quick stats
- ✅ Products management interface
- ✅ Categories, Settings, Translations, and other CMS pages
- ✅ Toast notifications
- ✅ Protected routes

## Tech Stack

### Backend
- **NestJS** - Progressive Node.js framework
- **Prisma** - Next-generation ORM
- **PostgreSQL** - Database
- **JWT** - Authentication
- **bcrypt** - Password hashing
- **Multer** - File uploads
- **class-validator** - DTO validation

### Frontend
- **React 18** - UI library
- **React Router** - Routing
- **Tailwind CSS** - Styling
- **React Hook Form** - Form handling
- **Yup** - Validation
- **TipTap** - Rich text editor (ready for use)
- **Axios** - HTTP client
- **React Hot Toast** - Notifications
- **Vite** - Build tool

## Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- Git

## Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd crown-excel-landing-backend
```

### 2. Install backend dependencies

```bash
npm install
```

### 3. Set up environment variables

Copy `.env.example` to `.env` and configure:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/crown_excel_db?schema=public"
NODE_ENV=development
PORT=3000
API_PREFIX=api/v1
JWT_SECRET=your-secret-key-here
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
```

### 4. Set up database

```bash
# Generate Prisma Client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# (Optional) Open Prisma Studio to view data
npm run prisma:studio
```

### 5. Install frontend dependencies

```bash
cd cms-frontend
npm install
```

### 6. Create uploads directory

```bash
mkdir -p uploads
```

## Running the Application

### Backend

```bash
# Development mode
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

Backend will run on `http://localhost:3000`

### Frontend

```bash
cd cms-frontend
npm run dev
```

Frontend will run on `http://localhost:5173`

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/register` - Register
- `POST /api/v1/auth/refresh` - Refresh token
- `GET /api/v1/auth/me` - Get current user
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password

### Products
- `GET /api/v1/products` - List products (with pagination, search, filters)
- `GET /api/v1/products/:id` - Get product by ID
- `POST /api/v1/products` - Create product
- `PATCH /api/v1/products/:id` - Update product
- `DELETE /api/v1/products/:id` - Delete product
- `POST /api/v1/products/:id/duplicate` - Duplicate product
- `GET /api/v1/products/category/:categoryId` - Get products by category

### Categories
- `GET /api/v1/categories` - List categories
- `GET /api/v1/categories/:id` - Get category by ID
- `POST /api/v1/categories` - Create category
- `PATCH /api/v1/categories/:id` - Update category
- `DELETE /api/v1/categories/:id` - Delete category
- `PUT /api/v1/categories/reorder` - Reorder categories

### Featured
- `GET /api/v1/featured` - Get featured product
- `PUT /api/v1/featured` - Update featured product

### Settings
- `GET /api/v1/settings` - Get site settings
- `PUT /api/v1/settings` - Update site settings

### Translations
- `GET /api/v1/translations` - List translations
- `POST /api/v1/translations` - Create translation
- `PATCH /api/v1/translations/:id` - Update translation
- `DELETE /api/v1/translations/:id` - Delete translation
- `GET /api/v1/translations/export` - Export translations
- `POST /api/v1/translations/import` - Import translations

### About
- `GET /api/v1/about` - Get about page content
- `PUT /api/v1/about` - Update about page content

### Media
- `GET /api/v1/media` - List media files
- `POST /api/v1/media/upload` - Upload file
- `DELETE /api/v1/media/:id` - Delete media file

### Reviews
- `GET /api/v1/reviews` - List reviews
- `GET /api/v1/reviews/pending` - Get pending reviews
- `POST /api/v1/reviews` - Create review
- `PUT /api/v1/reviews/:id/approve` - Approve review
- `PUT /api/v1/reviews/:id/reject` - Reject review
- `DELETE /api/v1/reviews/:id` - Delete review

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Database Schema

The Prisma schema includes:

- **User** - Authentication and user management
- **Product** - Products with full details (images, specs, features, reviews)
- **Category** - Categories with Arabic support
- **FeaturedProduct** - Hero section featured product
- **SiteSettings** - Site configuration
- **Translation** - i18n translations
- **AboutPage** - About page content (timeline, stats, team)
- **Media** - Media library
- **Review** - Product reviews with moderation

## User Roles

- **ADMIN** - Full access
- **EDITOR** - Can create/edit content
- **MODERATOR** - Can moderate reviews
- **CUSTOMER** - Read-only access

## Development

### Backend Scripts

```bash
npm run start:dev    # Start in development mode
npm run build        # Build for production
npm run start:prod   # Start in production mode
npm run lint         # Run ESLint
npm run test         # Run tests
npm run prisma:generate  # Generate Prisma Client
npm run prisma:migrate   # Run database migrations
npm run prisma:studio    # Open Prisma Studio
```

### Frontend Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

## Project Structure

```
crown-excel-landing-backend/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── auth/                   # Authentication module
│   ├── products/               # Products module
│   ├── categories/             # Categories module
│   ├── featured/               # Featured product module
│   ├── settings/               # Settings module
│   ├── translations/           # Translations module
│   ├── about/                  # About page module
│   ├── media/                  # Media module
│   ├── reviews/                # Reviews module
│   ├── dashboard/              # Dashboard module
│   └── common/                 # Shared utilities
└── cms-frontend/
    └── src/
        ├── components/         # React components
        ├── pages/              # Page components
        ├── services/           # API services
        └── context/            # React context
```

## Next Steps

1. **Create Admin User**: Use Prisma Studio or create a seed script to create an admin user
2. **Configure File Storage**: Update media upload to use Cloudinary or S3
3. **Enhance Frontend**: Complete the remaining CMS pages with full CRUD functionality
4. **Add Rich Text Editor**: Integrate TipTap for detailed product descriptions
5. **Implement Image Upload**: Add drag & drop image upload with preview
6. **Add RTL Support**: Enhance Arabic content editing
7. **Add Dark Mode Toggle**: Implement theme switching
8. **Add Search**: Implement global search across all content
9. **Add Keyboard Shortcuts**: Add common action shortcuts
10. **Add Auto-save**: Implement draft auto-save functionality

## License

Private - Crown Excel Trading LLC

## Support

For issues and questions, please contact the development team.

---

<p align="center">
  <img src="docs/crownyx-logo.png" alt="CrownYX Logo" width="140" />
</p>
<p align="center"><strong>CrownYX</strong></p>
