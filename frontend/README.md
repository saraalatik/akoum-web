# AKOUM Tutoring Center

AKOUM is a React website backed by an Express API and a MySQL/MariaDB database. The admin area uses database-backed accounts, management screens, attendance, and accounting summaries.

## Requirements

- Node.js and npm
- XAMPP with MySQL/MariaDB

## Database setup

Start **MySQL** in the XAMPP Control Panel.

- For a new database, import `database/akoum_db.sql` in phpMyAdmin. **This setup script drops and recreates the AKOUM tables**, so do not import it over a database containing records you need.
- For an existing database, back it up first, then run `database/migrate_users_and_tutor_attendance.sql` once in phpMyAdmin. This adds unique usernames, removes the users' email field, and adds tutor attendance without dropping records. Existing users receive temporary usernames such as `user12`; admins can change them after signing in.
- After that migration, run `database/migrate_monthly_pricing_and_plans.sql` in phpMyAdmin. It adds monthly grade pricing and student plan tables. It is safe to rerun and does not overwrite prices already edited in Admin. Do not rerun the users/tutor migration if it has already been applied.
- Run `database/migrate_monthly_only_attendance.sql` to add a managed tutor roster and daily student/tutor attendance. Existing booking and attendance tables are kept as legacy data; the dashboard no longer creates, displays, or links payments to bookings.

The contact-message table still stores sender email addresses; email was removed only from user accounts and login.

## Backend setup

From the repository root in PowerShell:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` to match XAMPP's MySQL settings. `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` connect the API to MySQL; they are not set in phpMyAdmin. XAMPP commonly uses `127.0.0.1`, port `3306`, user `root`, and an empty password for a local development install.

Create a JWT secret locally in the backend folder:

```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Put the generated value on the `JWT_SECRET=` line in `backend/.env`. Do not paste it into XAMPP/phpMyAdmin or commit either `.env` file. `.env.example` is safe to share and contains no real secret.

Create the first administrator from an interactive terminal; the password is masked while typing:

```powershell
npm run create-admin
npm run dev
```

The admin creator expects the database tables to exist first. The dashboard requires an administrator account; student accounts can be created by an admin.

## Frontend setup

Open a second terminal at the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Vite runs the website at `http://localhost:5173` and proxies `/api` requests to the backend at `http://localhost:5000`. Leave the backend running while using the website.

## Admin features

- Username/password login with an HTTP-only, signed session cookie
- User and student account management
- Monthly student plans, subjects, and editable grade-based prices
- Monthly all-subject prices: KG1-KG3 $80; Grades 1-6 $100; Grade 7 $120, increasing by $20 per grade through Grade 12 ($220)
- University monthly plans with manually entered prices based on requested subjects
- Existing subject price values are preserved in an upgraded database but no longer drive or appear in the app; individual booking prices remain available
- Payments and expenses
- Managed tutor roster plus daily student and tutor attendance marked present/absent
- Contact inbox with read/unread and delete controls
- Current-month and all-time USD income, expenses, and net income

Monthly plan paid/unpaid status is tracked manually and is separate from Payments. Marking a plan paid does not add income to the financial totals; record the actual payment under Payments. Financial totals use recorded payments as income and recorded expenses as outgoings. Expenses default to the “Other” category when none is selected. They are operational summaries, not a substitute for accounting advice or verified financial statements.

## Useful commands

```powershell
cd frontend
npm run lint
npm run build
```
