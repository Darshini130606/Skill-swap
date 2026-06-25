const pool = require('../config/db');

exports.user = async (req, res, next) => {
  try {
    const [[stats]] = await pool.execute(
      `SELECT
      (SELECT COUNT(*) FROM ss_user_skills WHERE user_id=? AND type='offered') offered,
      (SELECT COUNT(*) FROM ss_user_skills WHERE user_id=? AND type='wanted') wanted,
      (SELECT COUNT(*) FROM ss_exchange_requests WHERE requester_id=? OR receiver_id=?) exchanges,
      (SELECT COUNT(*) FROM ss_sessions WHERE (mentor_id=? OR learner_id=?) AND status='upcoming') upcoming,
      (SELECT AVG(rating) FROM ss_reviews WHERE reviewee_id=?) rating`,
      [req.user.id, req.user.id, req.user.id, req.user.id, req.user.id, req.user.id, req.user.id]
    );
    const [notifications] = await pool.execute('SELECT * FROM ss_notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 10', [req.user.id]);
    res.json({ stats, notifications });
  } catch (error) { next(error); }
};

exports.admin = async (req, res, next) => {
  try {
    const [[totals]] = await pool.execute(`SELECT
      (SELECT COUNT(*) FROM ss_users) users,
      (SELECT COUNT(*) FROM ss_skills) skills,
      (SELECT COUNT(*) FROM ss_sessions) sessions,
      (SELECT COUNT(*) FROM ss_exchange_requests) exchanges,
      (SELECT COUNT(*) FROM ss_reviews) reviews,
      (SELECT COUNT(*) FROM ss_users WHERE status='active') active_users`);
    const [topSkills] = await pool.execute('SELECT name,popularity_score FROM ss_skills ORDER BY popularity_score DESC LIMIT 8');
    const [growth] = await pool.execute(`SELECT DATE(created_at) day, COUNT(*) users FROM ss_users GROUP BY DATE(created_at) ORDER BY day DESC LIMIT 14`);
    res.json({ totals, topSkills, growth });
  } catch (error) { next(error); }
};
