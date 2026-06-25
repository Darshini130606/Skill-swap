const pool = require('../config/db');
const { notify } = require('../services/notificationService');

exports.create = async (req, res, next) => {
  try {
    const [[exchange]] = await pool.execute('SELECT * FROM ss_exchange_requests WHERE id=? AND status="accepted" AND (requester_id=? OR receiver_id=?)', [req.body.exchange_id, req.user.id, req.user.id]);
    if (!exchange) return res.status(404).json({ message: 'Accepted exchange not found' });
    const mentorId = req.body.mentor_id || exchange.receiver_id;
    const learnerId = req.body.learner_id || exchange.requester_id;
    const skillId = req.body.skill_id || exchange.wanted_skill_id;
    const [result] = await pool.execute(
      'INSERT INTO ss_sessions (exchange_id,mentor_id,learner_id,skill_id,session_date,session_time,duration_minutes,meeting_link,notes,status) VALUES (?,?,?,?,?,?,?,?,?,"upcoming")',
      [req.body.exchange_id, mentorId, learnerId, skillId, req.body.session_date, req.body.session_time, req.body.duration_minutes || 60, req.body.meeting_link || null, req.body.notes || null]
    );
    await notify(req.app.get('io'), learnerId, 'session_scheduled', 'Session scheduled', 'A new skill session has been scheduled.', { session_id: result.insertId });
    res.status(201).json({ id: result.insertId });
  } catch (error) { next(error); }
};

exports.update = async (req, res, next) => {
  try {
    await pool.execute('UPDATE ss_sessions SET status=?, notes=COALESCE(?,notes) WHERE id=? AND (mentor_id=? OR learner_id=?)', [req.body.status, req.body.notes || null, req.params.id, req.user.id, req.user.id]);
    if (req.body.status === 'completed') await pool.execute('UPDATE ss_users SET xp=xp+50 WHERE id IN (SELECT learner_id FROM ss_sessions WHERE id=? UNION SELECT mentor_id FROM ss_sessions WHERE id=?)', [req.params.id, req.params.id]);
    res.json({ message: 'Session updated' });
  } catch (error) { next(error); }
};

exports.calendar = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT s.*, sk.name skill_name, m.full_name mentor_name, l.full_name learner_name
       FROM ss_sessions s JOIN ss_skills sk ON sk.id=s.skill_id JOIN ss_users m ON m.id=s.mentor_id JOIN ss_users l ON l.id=s.learner_id
       WHERE s.mentor_id=? OR s.learner_id=? ORDER BY s.session_date, s.session_time`,
      [req.user.id, req.user.id]
    );
    res.json(rows);
  } catch (error) { next(error); }
};
