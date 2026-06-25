const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuid } = require('uuid');
const pool = require('../config/db');

function sign(user) {
  return jwt.sign({ id: user.id, role: user.role, status: user.status, full_name: user.full_name }, process.env.JWT_SECRET || 'change-me', { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

async function register(data) {
  const email = String(data.email || '').trim().toLowerCase();
  const fullName = String(data.full_name || '').trim();
  const role = ['learner', 'mentor'].includes(data.role) ? data.role : 'learner';
  if (!fullName || !email || !email.includes('@')) throw Object.assign(new Error('A valid name and email are required'), { status: 422 });
  if (!data.password || String(data.password).length < 6) throw Object.assign(new Error('Password must be at least 6 characters'), { status: 422 });
  const hash = await bcrypt.hash(data.password, 12);
  const verificationToken = uuid();
  const [result] = await pool.execute(
    `INSERT INTO ss_users (full_name,email,password_hash,role,status,email_verification_token,department,college)
     VALUES (:full_name,:email,:password_hash,:role,'pending',:token,:department,:college)`,
    { full_name: fullName, email, password_hash: hash, role, token: verificationToken, department: data.department || null, college: data.college || null }
  );
  return { id: result.insertId, verificationToken };
}

async function login(email, password) {
  const [[user]] = await pool.execute('SELECT * FROM ss_users WHERE email = ?', [String(email || '').trim().toLowerCase()]);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) throw Object.assign(new Error('Invalid credentials'), { status: 401 });
  if (user.status !== 'active' && user.role !== 'admin') throw Object.assign(new Error(`Account is ${user.status}. Admin approval is required.`), { status: 403 });
  return { token: sign(user), user: sanitize(user) };
}

async function verifyEmail(token) {
  const [result] = await pool.execute('UPDATE ss_users SET email_verified_at = NOW(), email_verification_token = NULL WHERE email_verification_token = ?', [token]);
  return result.affectedRows > 0;
}

async function forgotPassword(email) {
  const resetToken = uuid();
  const [result] = await pool.execute('UPDATE ss_users SET password_reset_token = ?, password_reset_expires = DATE_ADD(NOW(), INTERVAL 1 HOUR) WHERE email = ?', [resetToken, email]);
  return result.affectedRows ? resetToken : null;
}

async function resetPassword(token, password) {
  const hash = await bcrypt.hash(password, 12);
  const [result] = await pool.execute('UPDATE ss_users SET password_hash = ?, password_reset_token = NULL, password_reset_expires = NULL WHERE password_reset_token = ? AND password_reset_expires > NOW()', [hash, token]);
  return result.affectedRows > 0;
}

function sanitize(user) {
  const { password_hash, email_verification_token, password_reset_token, ...safe } = user;
  return safe;
}

module.exports = { register, login, verifyEmail, forgotPassword, resetPassword, sanitize };
