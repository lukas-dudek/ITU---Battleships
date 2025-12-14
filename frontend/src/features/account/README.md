# Account Feature
**Author:** Lukáš Dudek (xdudekl00)

This module handles user identity, authentication, and profile statistics.

> **Status Note:** This feature is **fully implemented and functional** (including registration, login, and stats tracking). However, based on feedback during the project, the team decided to prioritize "Guest Play" as the primary flow to reduce friction for new users. As a result, this feature serves as a secondary/advanced layer for users who want to track their ELO and history.

## Directory Map
```
account/
├─ components/
│  ├─ AuthForm.tsx          # Login/Register form with validation
│  ├─ ProfileSummary.tsx    # User profile card with ELO & Winrate
│  └─ StatsGrid.tsx         # Detailed statistics grid
├─ pages/
│  ├─ LoginPage.tsx         # /login
│  ├─ RegisterPage.tsx      # /register
│  ├─ ProfileOverviewPage.tsx # /profile - User dashboard
│  └─ StatsHistoryPage.tsx  # /profile/history - Detailed match log
└─ README.md
```

## Features
- **JWT Authentication**: Secure login/registration loop.
- **Profile Management**: View personal stats (ELO, Win Rate, Total Matches).
- **Match History**: Detailed log of past games (Win/Loss/Draw).
