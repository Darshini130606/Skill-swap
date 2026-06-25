const pool = require('../config/db');
const { notify } = require('../services/notificationService');

exports.create = async (req, res, next) => {
  try {
    const [result] = await pool.execute('INSERT INTO ss_reviews (session_id,reviewer_id,reviewee_id,rating,comment) VALUES (?,?,?,?,?)', [req.body.session_id, req.user.id, req.body.reviewee_id, req.body.rating, req.body.comment]);
    if (Number(req.body.rating) >= 4) await pool.execute('UPDATE ss_users SET xp=xp+25 WHERE id=?', [req.body.reviewee_id]);
    await notify(req.app.get('io'), req.body.reviewee_id, 'review_received', 'Review received', 'Someone reviewed your session.', { review_id: result.insertId });
    res.status(201).json({ id: result.insertId });
  } catch (error) { next(error); }
};

exports.topMentors = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`SELECT u.id,u.full_name,u.profile_photo,u.department,AVG(r.rating) avg_rating,COUNT(r.id) reviews FROM ss_users u JOIN ss_reviews r ON r.reviewee_id=u.id WHERE u.role IN ('mentor','learner') GROUP BY u.id ORDER BY avg_rating DESC,reviews DESC LIMIT 20`);
    res.json(rows);
  } catch (error) { next(error); }
};

exports.leaderboard = async (req, res, next) => {
  try { const [rows] = await pool.execute('SELECT id,full_name,profile_photo,xp,badge FROM ss_users WHERE status="active" ORDER BY xp DESC LIMIT 50'); res.json(rows); } catch (error) { next(error); }
};
