# PulseGMS — React Frontend for GMS Backend

Component-based React + TypeScript + Tailwind CSS UI connected to the **gms-mvp** Spring Boot backend (`http://localhost:9090`).

## Modules Implemented

| Module | Route | Backend Controller |
|---|---|---|
| Login / Signup | `/login`, `/signup` | `AuthController` (`/api/auth/**`) |
| Dashboard | `/dashboard` | `DashboardController` (`/api/dashboard`) |
| Members | `/members` | `MemberController` (`/api/members/**`, unwraps `ApiSuccessResponse<T>`) |
| Membership Plans | `/plans` | `PlanController` (`/api/plans/**`) |
| Memberships & Renewals | `/memberships` | `MembershipController` (`/api/memberships/**`) |
| Payments & Printable Receipts | `/payments` | `PaymentController` (`/api/payments/**`) |
| Reports & Analytics | `/reports` | `ReportController` (`/api/reports`) |
| Gym Settings | `/settings` | `MeController` (`/api/me/gym`) |
| My Profile | `/profile` | `MeController` (`/api/me/profile`) |
| Super Admin Gym Onboarding | `/superadmin/gyms` | `SuperAdminGymController` (`/api/superadmin/gyms`) |

## Quick Start

1. Start MySQL with the `gms` schema loaded.
2. Start the Spring Boot backend (`gms-mvp`) on port **9090**.
3. Run the React frontend:

```bash
cd gms-frontend
npm install
npm run dev
```

Open **http://localhost:5173**. In development, Vite proxies `/api/*` requests to `http://localhost:9090`.

## Environment Configuration

Copy `.env.example` to `.env` if you want to point directly to another backend URL (leave empty in dev to use the Vite proxy):

```env
VITE_API_BASE_URL=http://localhost:9090
```

## Notes

- **Default Super Admin** (seeded by `DataInitializer` in the backend): `superadmin` / `superadmin123` (configured in `application.properties`). Use it to onboard your first Gym & Gym Owner (`ADMIN`), or sign up via `/signup` for a `STAFF` user on Default Gym (`gymId = 1`).
- Currency (`INR`, `USD`, `EUR`) and Date Format (`dd-MM-yyyy`, `MM-dd-yyyy`, `yyyy-MM-dd`) are automatically synced from **Gym Settings** across every page and printable receipt.
