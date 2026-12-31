const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('./db');
const { requireAdmin } = require('./auth');
const { usernameError, passwordError, monthStart } = require('./validators');

const router = express.Router();
const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};
const resources = new Set([
  'users',
  'bookings',
  'subjects',
  'payments',
  'expenses',
  'attendance',
  'tutor-attendance',
  'messages',
  'grade-prices',
  'monthly-plans',
]);
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
const categories = ['Salaries', 'Rent', 'Electricity', 'Internet', 'Supplies', 'Maintenance', 'Other'];
const paymentMethods = ['Cash', 'Card', 'Transfer'];
const bookingStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
const sessionTypes = ['In person', 'Online'];
const attendanceStatuses = ['present', 'absent'];
const tutorAttendanceStatuses = ['present', 'absent', 'late', 'excused'];
const universityGrade = 'University';

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function requiredText(value, label, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new HttpError(400, `${label} is required and must be at most ${maxLength} characters.`);
  }
  return value.trim();
}

function optionalText(value, label, maxLength) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.trim().length > maxLength) {
    throw new HttpError(400, `${label} must be at most ${maxLength} characters.`);
  }
  return value.trim() || null;
}

function positiveId(value, label) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new HttpError(400, `${label} must be a valid ID.`);
  }
  return parsed;
}

function optionalId(value, label) {
  return value === undefined || value === null || value === '' ? null : positiveId(value, label);
}

function amountValue(value, label, allowZero = false, max = 99999999.99) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || (!allowZero && parsed === 0) || parsed > max) {
    throw new HttpError(400, `${label} must be a valid ${allowZero ? 'non-negative' : 'positive'} amount.`);
  }
  return parsed.toFixed(2);
}

function validDate(value, label) {
  if (typeof value !== 'string' || !datePattern.test(value) || Number(value.slice(0, 4)) < 1000) {
    throw new HttpError(400, `${label} must be a valid date.`);
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, `${label} must be a valid date.`);
  }
  return value;
}

function validMonth(value) {
  const start = monthStart(value);
  if (!start) {
    throw new HttpError(400, 'Plan month must be a valid year and month.');
  }
  return start;
}

function enumValue(value, allowed, label) {
  if (!allowed.includes(value)) {
    throw new HttpError(400, `${label} is invalid.`);
  }
  return value;
}

function validTime(value) {
  if (typeof value !== 'string' || !timePattern.test(value)) {
    throw new HttpError(400, 'Session time is invalid.');
  }
  return value;
}

function usernameValue(value) {
  const username = requiredText(value, 'Username', 50);
  const error = usernameError(username);
  if (error) throw new HttpError(400, error);
  return username;
}

async function passwordHash(value, required) {
  if ((value === undefined || value === '') && !required) return null;
  const error = passwordError(value);
  if (error) throw new HttpError(400, error);
  return bcrypt.hash(value, 12);
}

function recordId(req) {
  return positiveId(req.params.id, 'Record ID');
}

async function ensureUpdated(result, table, column, id, label) {
  if (result.affectedRows !== 0) return;
  const [rows] = await pool.execute(`SELECT ${column} FROM ${table} WHERE ${column} = ?`, [id]);
  if (!rows.length) throw new HttpError(404, `${label} not found.`);
}

async function listRecords(resource) {
  const queries = {
    users: `
      SELECT id, full_name, username, phone, role, grade, created_at
      FROM users ORDER BY id DESC`,
    bookings: `
      SELECT b.id, b.student_id, u.full_name AS student_name, b.subject_id,
             s.name AS subject, b.session_date, b.session_time, b.session_type,
             b.status, b.price, b.created_at
      FROM bookings b
      JOIN users u ON u.id = b.student_id
      JOIN subjects s ON s.id = b.subject_id
      ORDER BY b.session_date DESC, b.session_time DESC`,
    subjects: 'SELECT id, name FROM subjects ORDER BY name',
    payments: `
      SELECT p.id, p.student_id, u.full_name AS student_name, p.booking_id,
             p.amount, p.method, p.paid_on, p.note
      FROM payments p LEFT JOIN users u ON u.id = p.student_id
      ORDER BY p.paid_on DESC, p.id DESC`,
    expenses: `
      SELECT id, category, description, amount, spent_on
      FROM expenses ORDER BY spent_on DESC, id DESC`,
    attendance: `
      SELECT a.booking_id AS id, a.booking_id, a.status, a.marked_at,
             u.full_name AS student_name, s.name AS subject, b.session_date
      FROM attendance a
      JOIN bookings b ON b.id = a.booking_id
      JOIN users u ON u.id = b.student_id
      JOIN subjects s ON s.id = b.subject_id
      ORDER BY b.session_date DESC`,
    'tutor-attendance': `
      SELECT id, tutor_name, attended_on, status, notes, created_at
      FROM tutor_attendance ORDER BY attended_on DESC, id DESC`,
    messages: `
      SELECT id, name, email, subject, message, is_read, created_at
      FROM messages ORDER BY created_at DESC`,
    'grade-prices': `
      SELECT id, grade_name, monthly_price
      FROM monthly_grade_prices ORDER BY id`,
    'monthly-plans': `
      SELECT p.id, p.student_id, u.full_name AS student_name, u.username,
             p.plan_month, p.grade_name, p.monthly_price, p.subject_details,
             p.payment_status, p.created_at
      FROM student_monthly_plans p
      JOIN users u ON u.id = p.student_id
      ORDER BY p.plan_month DESC, p.id DESC`,
  };
  const [rows] = await pool.query(queries[resource]);
  return rows;
}

async function createRecord(resource, body) {
  if (resource === 'users') {
    const fullName = requiredText(body.full_name, 'Full name', 100);
    const username = usernameValue(body.username);
    const hash = await passwordHash(body.password, true);
    const phone = optionalText(body.phone, 'Phone', 20);
    const grade = optionalText(body.grade, 'Grade', 30);
    const role = enumValue(body.role || 'student', ['admin', 'student'], 'Role');
    const [result] = await pool.execute(
      'INSERT INTO users (full_name, username, password_hash, phone, role, grade) VALUES (?, ?, ?, ?, ?, ?)',
      [fullName, username, hash, phone, role, grade],
    );
    return result.insertId;
  }
  if (resource === 'subjects') {
    const name = requiredText(body.name, 'Subject name', 60);
    const [result] = await pool.execute(
      'INSERT INTO subjects (name) VALUES (?)',
      [name],
    );
    return result.insertId;
  }
  if (resource === 'bookings') {
    const studentId = positiveId(body.student_id, 'Student');
    const subjectId = positiveId(body.subject_id, 'Subject');
    const sessionDate = validDate(body.session_date, 'Session date');
    const sessionTime = validTime(body.session_time);
    const sessionType = enumValue(body.session_type, sessionTypes, 'Session type');
    const status = enumValue(body.status, bookingStatuses, 'Booking status');
    const price = amountValue(body.price, 'Price', true, 999999.99);
    const [students] = await pool.execute(
      "SELECT id FROM users WHERE id = ? AND role = 'student'",
      [studentId],
    );
    if (!students.length) throw new HttpError(400, 'Choose an existing student account.');
    const [result] = await pool.execute(
      `INSERT INTO bookings
        (student_id, subject_id, session_date, session_time, session_type, status, price)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [studentId, subjectId, sessionDate, sessionTime, sessionType, status, price],
    );
    return result.insertId;
  }
  if (resource === 'payments') {
    const studentId = optionalId(body.student_id, 'Student');
    if (studentId) await assertStudent(studentId);
    const bookingId = optionalId(body.booking_id, 'Booking');
    const amount = amountValue(body.amount, 'Amount');
    const method = enumValue(body.method, paymentMethods, 'Payment method');
    const paidOn = validDate(body.paid_on, 'Payment date');
    const note = optionalText(body.note, 'Note', 200);
    const [result] = await pool.execute(
      'INSERT INTO payments (student_id, booking_id, amount, method, paid_on, note) VALUES (?, ?, ?, ?, ?, ?)',
      [studentId, bookingId, amount, method, paidOn, note],
    );
    return result.insertId;
  }
  if (resource === 'expenses') {
    const category = enumValue(body.category, categories, 'Expense category');
    const description = requiredText(body.description, 'Description', 200);
    const amount = amountValue(body.amount, 'Amount');
    const spentOn = validDate(body.spent_on, 'Expense date');
    const [result] = await pool.execute(
      'INSERT INTO expenses (category, description, amount, spent_on) VALUES (?, ?, ?, ?)',
      [category, description, amount, spentOn],
    );
    return result.insertId;
  }
  if (resource === 'attendance') {
    const bookingId = positiveId(body.booking_id, 'Booking');
    const status = enumValue(body.status, attendanceStatuses, 'Attendance status');
    await pool.execute(
      `INSERT INTO attendance (booking_id, status) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status), marked_at = CURRENT_TIMESTAMP`,
      [bookingId, status],
    );
    return bookingId;
  }
  if (resource === 'tutor-attendance') {
    const tutorName = requiredText(body.tutor_name, 'Tutor name', 100);
    const attendedOn = validDate(body.attended_on, 'Attendance date');
    const status = enumValue(body.status, tutorAttendanceStatuses, 'Attendance status');
    const notes = optionalText(body.notes, 'Notes', 200);
    const [result] = await pool.execute(
      'INSERT INTO tutor_attendance (tutor_name, attended_on, status, notes) VALUES (?, ?, ?, ?)',
      [tutorName, attendedOn, status, notes],
    );
    return result.insertId;
  }
  if (resource === 'grade-prices') {
    const gradeName = requiredText(body.grade_name, 'Grade', 30);
    if (gradeName === universityGrade) {
      throw new HttpError(400, 'University pricing is entered for each monthly plan.');
    }
    const monthlyPrice = amountValue(body.monthly_price, 'Monthly price');
    const [result] = await pool.execute(
      'INSERT INTO monthly_grade_prices (grade_name, monthly_price) VALUES (?, ?)',
      [gradeName, monthlyPrice],
    );
    return result.insertId;
  }
  if (resource === 'monthly-plans') {
    const plan = await monthlyPlanValues(body);
    const [result] = await pool.execute(
      `INSERT INTO student_monthly_plans
        (student_id, plan_month, grade_name, monthly_price, subject_details, payment_status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [plan.studentId, plan.planMonth, plan.gradeName, plan.monthlyPrice, plan.subjectDetails, plan.paymentStatus],
    );
    return result.insertId;
  }
  throw new HttpError(405, 'This record type cannot be created here.');
}

async function updateRecord(resource, req) {
  const id = recordId(req);
  const { body } = req;

  if (resource === 'users') {
    const [existingRows] = await pool.execute('SELECT id, role FROM users WHERE id = ?', [id]);
    const existing = existingRows[0];
    if (!existing) throw new HttpError(404, 'User not found.');
    const fullName = requiredText(body.full_name, 'Full name', 100);
    const username = usernameValue(body.username);
    const phone = optionalText(body.phone, 'Phone', 20);
    const grade = optionalText(body.grade, 'Grade', 30);
    const role = enumValue(body.role, ['admin', 'student'], 'Role');
    if (id === req.user.id && role !== 'admin') {
      throw new HttpError(400, 'You cannot remove your own administrator access.');
    }
    if (existing.role === 'admin' && role !== 'admin') await ensureAnotherAdmin(id);
    const hash = await passwordHash(body.password, false);
    if (hash) {
      await pool.execute(
        'UPDATE users SET full_name = ?, username = ?, password_hash = ?, phone = ?, role = ?, grade = ? WHERE id = ?',
        [fullName, username, hash, phone, role, grade, id],
      );
    } else {
      await pool.execute(
        'UPDATE users SET full_name = ?, username = ?, phone = ?, role = ?, grade = ? WHERE id = ?',
        [fullName, username, phone, role, grade, id],
      );
    }
    return;
  }
  if (resource === 'subjects') {
    const name = requiredText(body.name, 'Subject name', 60);
    const [result] = await pool.execute('UPDATE subjects SET name = ? WHERE id = ?', [name, id]);
    await ensureUpdated(result, 'subjects', 'id', id, 'Subject');
    return;
  }
  if (resource === 'bookings') {
    const studentId = positiveId(body.student_id, 'Student');
    const subjectId = positiveId(body.subject_id, 'Subject');
    const sessionDate = validDate(body.session_date, 'Session date');
    const sessionTime = validTime(body.session_time);
    const sessionType = enumValue(body.session_type, sessionTypes, 'Session type');
    const status = enumValue(body.status, bookingStatuses, 'Booking status');
    const price = amountValue(body.price, 'Price', true, 999999.99);
    const [students] = await pool.execute(
      "SELECT id FROM users WHERE id = ? AND role = 'student'",
      [studentId],
    );
    if (!students.length) throw new HttpError(400, 'Choose an existing student account.');
    const [result] = await pool.execute(
      `UPDATE bookings SET student_id = ?, subject_id = ?, session_date = ?, session_time = ?,
       session_type = ?, status = ?, price = ? WHERE id = ?`,
      [studentId, subjectId, sessionDate, sessionTime, sessionType, status, price, id],
    );
    await ensureUpdated(result, 'bookings', 'id', id, 'Booking');
    return;
  }
  if (resource === 'payments') {
    const studentId = optionalId(body.student_id, 'Student');
    if (studentId) await assertStudent(studentId);
    const bookingId = optionalId(body.booking_id, 'Booking');
    const amount = amountValue(body.amount, 'Amount');
    const method = enumValue(body.method, paymentMethods, 'Payment method');
    const paidOn = validDate(body.paid_on, 'Payment date');
    const note = optionalText(body.note, 'Note', 200);
    const [result] = await pool.execute(
      'UPDATE payments SET student_id = ?, booking_id = ?, amount = ?, method = ?, paid_on = ?, note = ? WHERE id = ?',
      [studentId, bookingId, amount, method, paidOn, note, id],
    );
    await ensureUpdated(result, 'payments', 'id', id, 'Payment');
    return;
  }
  if (resource === 'expenses') {
    const category = enumValue(body.category, categories, 'Expense category');
    const description = requiredText(body.description, 'Description', 200);
    const amount = amountValue(body.amount, 'Amount');
    const spentOn = validDate(body.spent_on, 'Expense date');
    const [result] = await pool.execute(
      'UPDATE expenses SET category = ?, description = ?, amount = ?, spent_on = ? WHERE id = ?',
      [category, description, amount, spentOn, id],
    );
    await ensureUpdated(result, 'expenses', 'id', id, 'Expense');
    return;
  }
  if (resource === 'attendance') {
    const bookingId = positiveId(body.booking_id, 'Booking');
    const status = enumValue(body.status, attendanceStatuses, 'Attendance status');
    await pool.execute(
      `INSERT INTO attendance (booking_id, status) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status), marked_at = CURRENT_TIMESTAMP`,
      [bookingId, status],
    );
    return;
  }
  if (resource === 'tutor-attendance') {
    const tutorName = requiredText(body.tutor_name, 'Tutor name', 100);
    const attendedOn = validDate(body.attended_on, 'Attendance date');
    const status = enumValue(body.status, tutorAttendanceStatuses, 'Attendance status');
    const notes = optionalText(body.notes, 'Notes', 200);
    const [result] = await pool.execute(
      'UPDATE tutor_attendance SET tutor_name = ?, attended_on = ?, status = ?, notes = ? WHERE id = ?',
      [tutorName, attendedOn, status, notes, id],
    );
    await ensureUpdated(result, 'tutor_attendance', 'id', id, 'Tutor attendance record');
    return;
  }
  if (resource === 'messages') {
    if (typeof body.is_read !== 'boolean') throw new HttpError(400, 'Message read status is invalid.');
    const [result] = await pool.execute('UPDATE messages SET is_read = ? WHERE id = ?', [body.is_read, id]);
    await ensureUpdated(result, 'messages', 'id', id, 'Message');
    return;
  }
  if (resource === 'grade-prices') {
    const gradeName = requiredText(body.grade_name, 'Grade', 30);
    if (gradeName === universityGrade) {
      throw new HttpError(400, 'University pricing is entered for each monthly plan.');
    }
    const monthlyPrice = amountValue(body.monthly_price, 'Monthly price');
    const [result] = await pool.execute(
      'UPDATE monthly_grade_prices SET grade_name = ?, monthly_price = ? WHERE id = ?',
      [gradeName, monthlyPrice, id],
    );
    await ensureUpdated(result, 'monthly_grade_prices', 'id', id, 'Grade price');
    return;
  }
  if (resource === 'monthly-plans') {
    const plan = await monthlyPlanValues(body);
    const [result] = await pool.execute(
      `UPDATE student_monthly_plans SET student_id = ?, plan_month = ?, grade_name = ?,
       monthly_price = ?, subject_details = ?, payment_status = ? WHERE id = ?`,
      [plan.studentId, plan.planMonth, plan.gradeName, plan.monthlyPrice, plan.subjectDetails, plan.paymentStatus, id],
    );
    await ensureUpdated(result, 'student_monthly_plans', 'id', id, 'Monthly plan');
    return;
  }
  throw new HttpError(405, 'This record type cannot be edited here.');
}

async function ensureAnotherAdmin(excludedId) {
  const [rows] = await pool.execute("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND id <> ?", [excludedId]);
  if (Number(rows[0].count) === 0) {
    throw new HttpError(400, 'The center must keep at least one administrator.');
  }
}

async function assertStudent(studentId) {
  const [students] = await pool.execute(
    "SELECT id FROM users WHERE id = ? AND role = 'student'",
    [studentId],
  );
  if (!students.length) throw new HttpError(400, 'Choose an existing student account.');
}

async function monthlyPlanValues(body) {
  const studentId = positiveId(body.student_id, 'Student');
  await assertStudent(studentId);
  const planMonth = validMonth(body.plan_month);
  const gradeName = requiredText(body.grade_name, 'Grade', 30);
  const paymentStatus = enumValue(body.payment_status || 'unpaid', ['unpaid', 'paid'], 'Payment status');
  let monthlyPrice;
  let subjectDetails = null;

  if (gradeName === universityGrade) {
    monthlyPrice = amountValue(body.monthly_price, 'Monthly price');
    subjectDetails = requiredText(body.subject_details, 'Requested subjects', 200);
  } else {
    const [prices] = await pool.execute(
      'SELECT monthly_price FROM monthly_grade_prices WHERE grade_name = ?',
      [gradeName],
    );
    if (!prices.length) throw new HttpError(400, 'Choose a grade with a configured monthly price.');
    monthlyPrice = prices[0].monthly_price;
  }

  return { studentId, planMonth, gradeName, monthlyPrice, subjectDetails, paymentStatus };
}

async function deleteRecord(resource, req) {
  const id = recordId(req);
  const tables = {
    subjects: ['subjects', 'id'],
    bookings: ['bookings', 'id'],
    payments: ['payments', 'id'],
    expenses: ['expenses', 'id'],
    'tutor-attendance': ['tutor_attendance', 'id'],
    messages: ['messages', 'id'],
    attendance: ['attendance', 'booking_id'],
    'grade-prices': ['monthly_grade_prices', 'id'],
    'monthly-plans': ['student_monthly_plans', 'id'],
  };
  if (resource === 'users') {
    const [users] = await pool.execute('SELECT id, role FROM users WHERE id = ?', [id]);
    if (!users.length) throw new HttpError(404, 'User not found.');
    if (id === req.user.id) throw new HttpError(400, 'You cannot delete your own account.');
    if (users[0].role === 'admin') await ensureAnotherAdmin(id);
    const [result] = await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    if (!result.affectedRows) throw new HttpError(404, 'User not found.');
    return;
  }
  const table = tables[resource];
  if (!table) throw new HttpError(405, 'This record type cannot be deleted here.');
  const [result] = await pool.execute(`DELETE FROM ${table[0]} WHERE ${table[1]} = ?`, [id]);
  if (!result.affectedRows) throw new HttpError(404, 'Record not found.');
}

router.use(requireAdmin);

router.get('/summary', asyncRoute(async (req, res) => {
  const [monthIncome] = await pool.execute(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM payments
     WHERE paid_on >= DATE_FORMAT(CURRENT_DATE, '%Y-%m-01') AND paid_on <= CURRENT_DATE`,
  );
  const [allIncome] = await pool.execute(
    'SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE paid_on <= CURRENT_DATE',
  );
  const [monthExpenses] = await pool.execute(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM expenses
     WHERE spent_on >= DATE_FORMAT(CURRENT_DATE, '%Y-%m-01') AND spent_on <= CURRENT_DATE`,
  );
  const [allExpenses] = await pool.execute(
    'SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE spent_on <= CURRENT_DATE',
  );
  const [counts] = await pool.execute(`
    SELECT
      (SELECT COUNT(*) FROM users WHERE role = 'student') AS students,
      (SELECT COUNT(*) FROM bookings) AS bookings,
      (SELECT COUNT(*) FROM messages WHERE is_read = FALSE) AS unread_messages,
      (SELECT COUNT(*) FROM tutor_attendance
       WHERE attended_on >= DATE_FORMAT(CURRENT_DATE, '%Y-%m-01') AND attended_on <= CURRENT_DATE) AS tutor_attendance_month
  `);
  const month = {
    income: Number(monthIncome[0].total),
    expenses: Number(monthExpenses[0].total),
  };
  const allTime = {
    income: Number(allIncome[0].total),
    expenses: Number(allExpenses[0].total),
  };
  month.net = month.income - month.expenses;
  allTime.net = allTime.income - allTime.expenses;
  res.json({ month, allTime, counts: counts[0] });
}));

router.get('/:resource', asyncRoute(async (req, res) => {
  const { resource } = req.params;
  if (!resources.has(resource)) throw new HttpError(404, 'Unknown admin section.');
  res.json(await listRecords(resource));
}));

router.post('/:resource', asyncRoute(async (req, res) => {
  const { resource } = req.params;
  if (!resources.has(resource)) throw new HttpError(404, 'Unknown admin section.');
  const id = await createRecord(resource, req.body);
  res.status(201).json({ id });
}));

router.put('/:resource/:id', asyncRoute(async (req, res) => {
  const { resource } = req.params;
  if (!resources.has(resource)) throw new HttpError(404, 'Unknown admin section.');
  await updateRecord(resource, req);
  res.sendStatus(204);
}));

router.delete('/:resource/:id', asyncRoute(async (req, res) => {
  const { resource } = req.params;
  if (!resources.has(resource)) throw new HttpError(404, 'Unknown admin section.');
  await deleteRecord(resource, req);
  res.sendStatus(204);
}));

module.exports = router;
