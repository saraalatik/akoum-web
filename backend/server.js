require('dotenv').config({ path: require('node:path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('./db');
const adminRoutes = require('./adminRoutes');
const { cookieName, cookieOptions, requireAuth, requireRole } = require('./auth');
const { usernameError, passwordError } = require('./validators');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.includes('generate-a-long')) {
  throw new Error('Set JWT_SECRET to a locally generated random value of at least 32 characters in backend/.env.');
}

const app = express();
app.disable('x-powered-by');
app.use(helmet());
const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS.'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '32kb' }));
app.use((req, res, next) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) req.body = {};
  next();
});
app.use(cookieParser());

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Try again in 15 minutes.' },
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.get('/api/subjects', async (req, res, next) => {
  try {
    const [subjects] = await pool.query('SELECT id, name FROM subjects ORDER BY name');
    return res.json(subjects);
  } catch (error) {
    return next(error);
  }
});

app.get('/api/grade-prices', async (req, res, next) => {
  try {
    const [prices] = await pool.query(
      'SELECT grade_name, monthly_price FROM monthly_grade_prices ORDER BY id',
    );
    return res.json(prices);
  } catch (error) {
    return next(error);
  }
});

function startSession(res, user) {
  const token = jwt.sign(
    { sub: String(user.id) },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '8h', issuer: 'akoum-admin' },
  );
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: 8 * 60 * 60 * 1000 });
}

// Signup always creates a student, never an admin
app.post('/api/auth/signup', loginLimiter, async (req, res, next) => {
  try {
    const fullName = typeof req.body.full_name === 'string' ? req.body.full_name.trim() : '';
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    const { password } = req.body;
    if (fullName.length < 2 || fullName.length > 100) {
      return res.status(400).json({ error: 'Full name must be 2 to 100 characters.' });
    }
    const invalid = usernameError(username) || passwordError(password);
    if (invalid) return res.status(400).json({ error: invalid });

    const hash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      "INSERT INTO users (full_name, username, password_hash, role) VALUES (?, ?, ?, 'student')",
      [fullName, username, hash],
    );
    const user = { id: result.insertId, username, full_name: fullName, role: 'student' };
    startSession(res, user);
    return res.status(201).json({ user });
  } catch (error) {
    return next(error);
  }
});

app.post('/api/auth/login', loginLimiter, async (req, res, next) => {
  try {
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!username || !password) return res.status(400).json({ error: 'Username and password are required.' });

    const [users] = await pool.execute(
      'SELECT id, username, full_name, password_hash, role FROM users WHERE username = ? LIMIT 1',
      [username],
    );
    const user = users[0];
    const passwordMatches = user ? await bcrypt.compare(password, user.password_hash) : false;
    if (!passwordMatches) return res.status(401).json({ error: 'Wrong username or password.' });

    startSession(res, user);
    return res.json({
      user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role },
    });
  } catch (error) {
    return next(error);
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie(cookieName, cookieOptions);
  res.sendStatus(204);
});

app.get('/api/auth/me', requireAuth, (req, res) => res.json({ user: req.user }));

app.post('/api/messages', async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim() : '';
    const cleanMessage = typeof message === 'string' ? message.trim() : '';
    const validSubjects = ['General question', 'Monthly plan', 'Book a session', 'Other'];
    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({ error: 'Please enter a name between 2 and 100 characters.' });
    }
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail) || cleanEmail.length > 150) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!validSubjects.includes(subject)) {
      return res.status(400).json({ error: 'Please choose a valid message subject.' });
    }
    if (cleanMessage.length < 10 || cleanMessage.length > 500) {
      return res.status(400).json({ error: 'Message must be between 10 and 500 characters.' });
    }
    await pool.execute(
      'INSERT INTO messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
      [cleanName, cleanEmail, subject, cleanMessage],
    );
    return res.status(201).json({ message: 'Your message has been sent.' });
  } catch (error) {
    return next(error);
  }
});

// A student can only read his or her own records
app.get('/api/my/records', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    const [plans] = await pool.execute(
      `SELECT id, plan_month, grade_name, monthly_price, payment_status
       FROM student_monthly_plans WHERE student_id = ? ORDER BY plan_month DESC`,
      [req.user.id],
    );
    const [attendance] = await pool.execute(
      `SELECT id, attended_on, status FROM student_daily_attendance
       WHERE student_id = ? ORDER BY attended_on DESC`,
      [req.user.id],
    );
    return res.json({ plans, attendance });
  } catch (error) {
    return next(error);
  }
});

app.use('/api/admin', adminRoutes);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === 'ER_DUP_ENTRY') {
    if (error.sqlMessage && error.sqlMessage.includes('uq_student_plan_month')) {
      return res.status(409).json({ error: 'This student already has a plan for that month.' });
    }
    if (error.sqlMessage && (
      error.sqlMessage.includes('uq_student_attendance_date')
      || error.sqlMessage.includes('uq_tutor_attendance_date')
    )) {
      return res.status(409).json({ error: 'An attendance record already exists for that person and date.' });
    }
    return res.status(409).json({ error: 'A record with the same unique value already exists.' });
  }
  if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({ error: 'This record is still used by another record.' });
  }
  console.error(error);
  return res.status(error.status || 500).json({
    error: error.status ? error.message : 'The server could not complete the request.',
  });
});

const port = Number(process.env.PORT || 5000);
pool.getConnection()
  .then((connection) => {
    connection.release();
    app.listen(port, () => console.log(`AKOUM API listening on http://localhost:${port}`));
  })
  .catch((error) => {
    console.error('Could not connect to MySQL. Check that XAMPP MySQL is running and backend/.env matches it.');
    console.error(error.message);
    process.exitCode = 1;
  });
