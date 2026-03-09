# Sky Leads

Real Estate CRM & Marketing Platform for the Egyptian market.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend:** Supabase (PostgreSQL, Auth, Edge Functions, Realtime)
- **Charts:** Recharts
- **State:** React Query, React Context

## Getting Started

```sh
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run tests
npm test
```

## Environment Variables

Copy `.env.example` to `.env` and fill in your Supabase credentials:

```sh
cp .env.example .env
```

## Project Structure

```
src/
  components/   # Reusable UI and feature components
  pages/        # Route-level page components
  hooks/        # Custom React hooks
  contexts/     # React Context providers
  config/       # App constants and configuration
  lib/          # Utility functions
  integrations/ # Third-party service clients (Supabase)
  assets/       # Static assets (images, logos)
  test/         # Test setup and test files
supabase/
  functions/    # Supabase Edge Functions
  migrations/   # Database migration files
```

## Deployment

The project is configured for deployment on Vercel, Netlify, or any static hosting platform.

```sh
npm run build   # Output: dist/
```
