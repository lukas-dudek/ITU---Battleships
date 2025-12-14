# Account Feature (Lukáš)

Owns everything related to identity: login/registration flows, profile overview, personal stats, and history filtering.
## NOTE:
## THIS IS IMPLEMENTED BUT WE DECIDED BASICALLY NOT TO USE REGISTRATION - NO EXTRA POINTS, WE JUST AUTOMATICALLY LOGIN AS GUEST.

## Directory Map
```
account/
├─ components/
│  ├─ AuthForm.tsx          # Shared form used by login/register pages
│  ├─ ProfileSummary.tsx    # Displays core user info + ELO
│  └─ StatsGrid.tsx         # Card with key performance metrics
├─ pages/
│  ├─ LoginPage.tsx
│  ├─ RegisterPage.tsx
│  ├─ ProfileOverviewPage.tsx
│  └─ StatsHistoryPage.tsx
└─ README.md
```

## Routing & Layout
- `/login` & `/register` render inside `PublicLayout`, making them accessible before authentication.
- `/profile` and `/profile/history` run under `ProtectedLayout`, so they require a session once guest mode is removed.

## Hooks & Data Flow
- Use `useAuth()` (from `src/providers/AuthProvider.tsx`) for login/register/logout/refresh actions and to access the `user` object.
- When backend endpoints arrive, implement the functions in `src/lib/api.ts` (`auth.*` + `stats.*`) and the forms/grids will display live data automatically.
- Add form validation or captcha inside `AuthForm` to keep the logic centralized.

## Extending the Feature
1. Replace static placeholders in `ProfileOverviewPage` and `StatsHistoryPage` with components that call the stats API (React Query recommended).
2. Add profile editing modals or tabs inside `ProfileOverviewPage`.
3. Wire history filters (variant, opponent, date) to the `stats.fetchHistory` response and render a table/timeline.
