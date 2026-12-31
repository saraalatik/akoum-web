# AKOUM Tutoring Center

AKOUM is a React website backed by an Express API and a MySQL/MariaDB database. The admin area uses database-backed accounts, management screens, attendance, and accounting summaries.

## Requirements

- Node.js and npm
- XAMPP with MySQL/MariaDB

## Database setup

Start **MySQL** in the XAMPP Control Panel.

- For a new database, import `database/akoum_db.sql` in phpMyAdmin. **This setup script drops and recreates the AKOUM tables**, so do not import it over a database containing records you need.
- For an existing database, back it up first, then run `database/migrate_users_and_tutor_attendance.sql` once in phpMyAdmin. This adds unique usernames, removes the users' email field, and adds tutor attendance without dropping records. Existing users receive temporary usernames such as `user12`; admins can change them after signing in.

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
- Bookings, subjects/prices, payments, and expenses
- Student booking attendance and tutor attendance records
- Contact inbox with read/unread and delete controls
- Current-month and all-time USD income, expenses, and net income

Financial totals use recorded payments as income and recorded expenses as outgoings. They are operational summaries, not a substitute for accounting advice or verified financial statements.

## Useful commands

```powershell
cd frontend
npm run lint
npm run build
```
