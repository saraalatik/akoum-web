# AKOUM Tutoring Center Management System

## Project Description

AKOUM is a web-based tutoring center management system designed to help manage students, tutors, attendance, payments, expenses, and monthly plans.

The system provides an organized platform for managing tutoring center operations through an administrative dashboard.

## Technologies Used

### Frontend
- React
- JavaScript
- HTML and CSS
- Vite

### Backend
- Node.js
- Express.js
- MySQL
- JWT Authentication
- bcryptjs

## Main Features

- Administrator login and authentication.
- Role-based access control.
- Student management.
- Tutor management.
- Attendance management.
- Payment and expense management.
- Subject and monthly plan management.
- CRUD operations (Create, Read, Update, Delete).
- Input validation and error handling.

## Project Structure

```text
akoum-web/
├── backend/
├── database/
├── frontend/
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/saraalatik/akoum-web.git
cd akoum-web
```

### 2. Set Up the Database

- Install and start MySQL.
- Import `database/akoum_db.sql`.
- Make sure the database is named `akoum_db`.
- Optional: run `database/demo_seed.sql` to add fictional demo tutors and students. Re-running it does not overwrite existing records. Demo student accounts need a password set by an administrator before they can sign in.

### 3. Set Up the Backend


```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` and configure your database credentials and JWT secret.

Start the backend:

Create the admin account:
```bash
npm run create-admin
```
```bash
npm start
```

### 4. Set Up the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL shown by Vite in your browser.

## Screenshots

Screenshots of the deployed home page:

### Desktop

![AKOUM home page on desktop](screenshots/home-desktop.png)

### Mobile

![AKOUM home page on mobile](screenshots/home-mobile.png)

## Conclusion

The AKOUM Tutoring Center Management System aims to simplify the daily management of a tutoring center by organizing its information and administrative operations in one web-based platform.

## Future Improvements

- Student registration and student-specific dashboard.
- Additional reporting and notification features.

## Deployment

### Frontend: GitHub Pages

The repository includes a GitHub Actions workflow that builds `frontend/` and publishes it to GitHub Pages.

1. In GitHub, open **Settings > Pages** and set **Source** to **GitHub Actions**.
2. Add a repository Actions variable named `VITE_API_URL` containing the public backend URL, such as `https://akoum-api.onrender.com`.
3. Push the `main` branch. The workflow will publish the site at `https://saraalatik.github.io/akoum-web/`.

### Backend: Render or Railway

Deploy `backend/` as the application root. Configure these environment variables:

- `NODE_ENV=production`
- `JWT_SECRET` - a random secret of at least 32 characters
- `FRONTEND_ORIGIN=https://saraalatik.github.io`
- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`

Import `database/akoum_db.sql` and any additional migration SQL files into the hosted MySQL database. Render's blueprint is available in `render.yaml`; Railway can deploy the `backend/` directory using `backend/railway.toml`.