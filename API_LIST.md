# API Endpoints List

All APIs are prefixed with `/api/v1` (configurable via `API_PREFIX` environment variable).

---

## 📱 CMS APIs (Content Management System)

*These APIs are for managing content and require authentication. Most require ADMIN or EDITOR roles.*

### Authentication
- `POST /api/v1/auth/login` - Login user (returns accessToken + user)
- `POST /api/v1/auth/logout` - Logout (no-op; client discards token)
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/refresh` - Refresh JWT token (requires auth)
- `GET /api/v1/auth/me` - Get current user profile (requires auth)
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password with token

### Products Management
- `POST /api/v1/products` - Create product (ADMIN, EDITOR)
- `PATCH /api/v1/products/:id` - Update product (ADMIN, EDITOR)
- `DELETE /api/v1/products/:id` - Delete product (ADMIN)
- `POST /api/v1/products/:id/duplicate` - Duplicate product (ADMIN, EDITOR)

### Categories Management
- `POST /api/v1/categories` - Create category (ADMIN, EDITOR)
- `PATCH /api/v1/categories/:id` - Update category (ADMIN, EDITOR)
- `DELETE /api/v1/categories/:id` - Delete category (ADMIN)
- `PUT /api/v1/categories/reorder` - Reorder categories (ADMIN, EDITOR)

### Featured Product
- `PUT /api/v1/featured` - Update featured product (ADMIN, EDITOR)

### Carousel (CMS)
- `GET /api/v1/carousel` - List all slides for management (ADMIN, EDITOR)
- `POST /api/v1/carousel/slides` - Create slide (ADMIN, EDITOR)
- `PATCH /api/v1/carousel/slides/:id` - Update slide (ADMIN, EDITOR)
- `DELETE /api/v1/carousel/slides/:id` - Delete slide (ADMIN, EDITOR)
- `PUT /api/v1/carousel/slides/reorder` - Reorder slides (ADMIN, EDITOR)

### Settings
- `PUT /api/v1/settings` - Update site settings (ADMIN)

### Translations
- `POST /api/v1/translations` - Create translation (ADMIN, EDITOR)
- `PATCH /api/v1/translations/:id` - Update translation (ADMIN, EDITOR)
- `DELETE /api/v1/translations/:id` - Delete translation (ADMIN)
- `GET /api/v1/translations/export` - Export translations (ADMIN, EDITOR)
- `POST /api/v1/translations/import` - Import translations (ADMIN, EDITOR)

### About Page
- `PUT /api/v1/about` - Update about page content (ADMIN, EDITOR)

### Media Library
- `GET /api/v1/media` - List media files (ADMIN, EDITOR)
- `GET /api/v1/media/:id` - Get media file by ID (ADMIN, EDITOR)
- `POST /api/v1/media/upload` - Upload file (ADMIN, EDITOR)
- `DELETE /api/v1/media/:id` - Delete media file (ADMIN, EDITOR)

### Reviews Management
- `GET /api/v1/reviews` - List all reviews (ADMIN, EDITOR, MODERATOR)
- `GET /api/v1/reviews/pending` - Get pending reviews (ADMIN, EDITOR, MODERATOR)
- `GET /api/v1/reviews/:id` - Get review by ID (ADMIN, EDITOR, MODERATOR)
- `PATCH /api/v1/reviews/:id` - Update review (ADMIN, EDITOR, MODERATOR)
- `PUT /api/v1/reviews/:id/approve` - Approve review (ADMIN, EDITOR, MODERATOR)
- `PUT /api/v1/reviews/:id/reject` - Reject review (ADMIN, EDITOR, MODERATOR)
- `DELETE /api/v1/reviews/:id` - Delete review (ADMIN, EDITOR)

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics (ADMIN, EDITOR)

### Health Check
- `GET /api/v1/health` - Health check endpoint

---

## 🛒 E-commerce APIs (Public Website)

*These APIs are for the public-facing e-commerce website. Most are publicly accessible without authentication.*

### Carousel (Public – landing hero)
- `GET /api/v1/carousel/slides` - List carousel slides (title, subTitle, description, mediaType, mediaUrl per slide)

### Products (Public)
- `GET /api/v1/products` - List products (with pagination, search, filters)
  - Query params: `page`, `limit`, `categoryId`, `status`, `search`, `isFeatured`
- `GET /api/v1/products/:id` - Get product by ID
- `GET /api/v1/products/category/:categoryId` - Get products by category

### Categories (Public)
- `GET /api/v1/categories` - List all categories
- `GET /api/v1/categories/:id` - Get category by ID

### Featured Product (Public)
- `GET /api/v1/featured` - Get featured product

### Settings (Public)
- `GET /api/v1/settings` - Get site settings

### Translations (Public)
- `GET /api/v1/translations` - List translations
  - Query param: `section` (optional)
- `GET /api/v1/translations/:id` - Get translation by ID

### About Page (Public)
- `GET /api/v1/about` - Get about page content

### Reviews (Public/Customer)
- `POST /api/v1/reviews` - Create review (public, no auth required)

### Orders
- *No endpoints currently implemented*

### Users
- *No endpoints currently implemented*

---

## 🔐 Authentication & Authorization

### User Roles
- **ADMIN** - Full access to all CMS features
- **EDITOR** - Can create/edit content (products, categories, translations, etc.)
- **MODERATOR** - Can moderate reviews
- **CUSTOMER** - Read-only access (for future e-commerce features)

### Authentication
Most CMS endpoints require:
1. JWT token in `Authorization: Bearer <token>` header
2. Appropriate role permissions (checked via `@Roles()` decorator)

Public endpoints (E-commerce section) do not require authentication.

---

## 📝 Notes

- Base URL: `http://localhost:3000` (default)
- API Prefix: `/api/v1` (configurable)
- Static files: `/uploads/*` (served directly)
- File upload limit: 10MB per file
- Pagination: Supported via `page` and `limit` query parameters
