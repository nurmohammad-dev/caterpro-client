# CaterPro Client

Frontend web application for **CaterPro**, a full-stack catering booking and event management platform. Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, Better Auth, and Recharts.


## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & UI:** Tailwind CSS, shadcn/ui, Lucide React
- **Authentication:** Better Auth (`useSession`, `authClient.updateUser`)
- **Charts & Analytics:** Recharts
- **Backend Integration:** `apiAuthFetch` helper with Bearer token authentication against `caterpro-server`

## Key Features

### Public & Discovery
- Browse catering packages and inspect full details at `/packages/[id]`.

### Customer Experience
- Manage personal profile, avatar URL, contact number, and address at `/dashboard/profile`.
- Track catering bookings, event status badges, and Stripe payment status.

### Catering Manager Dashboard (`/dashboard/manager`)
- **Live Analytics & KPIs:** 8 KPI cards (Pending Requests, Active Events, Completed Events, Paid Revenue, Awaiting Payment, My Packages, Average Rating, Rejected/Cancelled).
- **Interactive Charts:** `3M / 6M / 12M` timeframe toggle with `MonthlyRevenueChart` and `StatusDonutChart` backed by MongoDB aggregations.
- **Schedule & Top Performers:** Upcoming active events list and top-performing packages ranked by bookings and revenue.
- **Booking & Payment Management:** Search and filter bookings by status, advance lifecycle actions (`Accept`, `Reject`, `Start Preparation`, `Mark In Progress`, `Mark Completed`) with inline confirmation for sensitive steps, and search verified payment records.
- **Package Management:** Quick access to `/dashboard/manager/packages`.
- **Business Profile Editor:** Manager-only Catering Business Profile section (`businessName`, `description`, `businessImage` with live preview) in `/dashboard/profile`.

### Admin Dashboard
- **User Management (`AdminUsersClient`):** Role tabs (`All Users`, `Managers`, `Customers`, `Admins`), account status filter (`All Statuses`, `Active Only`, `Deactivated`), debounced search (`name`, `email`, `businessName`), pagination, inline role assignment, and `Activate / Deactivate` controls with self-protection.
- **User Activity Modal:** View role-specific analytics, upcoming events, top packages, and manager business profile details in a modal.
- **Platform Oversight (`AdminOversightClient`):** Review bookings, guest counts (`guestCount`), and payment statuses across the platform.

## Project Structure

```text
caterpro-client/
├── src/
│   ├── app/
│   │   ├── dashboard/
│   │   │   ├── manager/
│   │   │   │   └── packages/
│   │   │   └── profile/
│   │   └── packages/
│   │       └── [id]/
│   ├── components/
│   │   ├── dashboard/
│   │   │   ├── AdminOversightClient.tsx
│   │   │   ├── AdminUsersClient.tsx
│   │   │   ├── AnalyticsCharts.tsx
│   │   │   ├── ManagerDashboardClient.tsx
│   │   │   ├── ProfileClient.tsx
│   │   │   └── StatusBadge.tsx
│   │   └── ui/                     # shadcn/ui components
│   ├── lib/
│   │   ├── api.ts                  # apiAuthFetch helper
│   │   ├── auth-client.ts          # Better Auth client hooks
│   │   ├── format.ts               # Currency, date, initials & role helpers
│   │   └── utils.ts
│   └── types/
│       └── index.ts                # Shared TypeScript interfaces
├── package.json
└── tsconfig.json
```

## Environment Variables

Create a `.env.local` file in the project root matching the keys used in `src/lib/api.ts`, `src/lib/auth-client.ts`, and your Better Auth config (or `.env.example`):

```env
# Verify exact variable names against your .env.local / .env.example
# NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
# BETTER_AUTH_SECRET=<your_better_auth_secret>
# BETTER_AUTH_URL=http://localhost:3000
# MONGODB_URI=<your_mongodb_connection_string>
```

## Getting Started

```bash
# 1. Clone the repository
git clone <YOUR_CATERPRO_CLIENT_REPO_URL>
cd caterpro-client

# 2. Install dependencies
npm install

# 3. Configure .env.local (see Environment Variables above)

# 4. Run the development server
npm run dev

# 5. Type-check & build for production
npx tsc --noEmit
npm run build
npm start
```

Open `http://localhost:3000` in your browser once both client and server are running.

## Demo Accounts

Replace these placeholders with dedicated test accounts after deployment (do not expose real admin passwords in a public repository):

| Role | Email | Password |
| --- | --- | --- |
| Admin | `<demo-admin@example.com>` | `<demo-password>` |
| Catering Manager | `<demo-manager@example.com>` | `<demo-password>` |
| Customer | `<demo-customer@example.com>` | `<demo-password>` |

## Production Deployment Checklist

- Point your client API base URL env var to the live `caterpro-server` URL.
- Update `BETTER_AUTH_URL` and `trustedOrigins` to include the deployed frontend domain.
- Ensure your backend's `BETTER_AUTH_URL` matches this deployed frontend URL so JWKS verification succeeds.
- Verify Stripe checkout success/cancel redirect URLs on the live domain.
- Confirm `npx tsc --noEmit && npm run build` passes cleanly.

## License

MIT *(update if using a different license)*