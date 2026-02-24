# Crown Excel CMS Frontend

React-based Content Management System frontend for Crown Excel Trading.

## Setup

```bash
npm install
npm run dev
```

## Environment Variables

Create a `.env` file:

```env
VITE_API_URL=http://localhost:3000/api/v1
```

## Features

- Modern React 18 with hooks
- Tailwind CSS for styling
- React Router for navigation
- React Hook Form for forms
- Axios for API calls
- Toast notifications
- Dark mode support (ready)

## Pages

- `/login` - Authentication
- `/dashboard` - Dashboard with stats
- `/products` - Products list
- `/products/new` - Create product
- `/products/:id/edit` - Edit product
- `/categories` - Categories management
- `/featured` - Featured product
- `/settings` - Site settings
- `/translations` - i18n management
- `/about` - About page content
- `/media` - Media library
- `/reviews` - Reviews moderation
