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

Add screenshots of the application here, such as:
- Home page
- Login page
- Admin dashboard
- Student and tutor management pages

## Conclusion

The AKOUM Tutoring Center Management System aims to simplify the daily management of a tutoring center by organizing its information and administrative operations in one web-based platform.

## Future Improvements

- Student registration and student-specific dashboard.
- Online deployment.
- Additional reporting and notification features.