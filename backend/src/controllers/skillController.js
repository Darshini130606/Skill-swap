const pool = require('../config/db');

exports.create = async (req, res, next) => {
  try {
    const level = ['beginner', 'intermediate', 'advanced', 'expert'].includes(req.body.level) ? req.body.level : 'beginner';
    const [result] = await pool.execute(
      'INSERT INTO ss_skills (name,category,description,level,experience,created_by) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE category=VALUES(category),description=VALUES(description),level=VALUES(level),experience=VALUES(experience),id=LAST_INSERT_ID(id)',
      [String(req.body.name || '').trim(), String(req.body.category || '').trim(), req.body.description || null, level, req.body.experience || null, req.user.id]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) { next(error); }
};

exports.list = async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM ss_skills ORDER BY popularity_score DESC, name ASC');
    res.json(rows);
  } catch (error) { next(error); }
};

exports.addUserSkill = async (req, res, next) => {
  try {
    const type = ['offered', 'wanted'].includes(req.body.type) ? req.body.type : null;
    const level = ['beginner', 'intermediate', 'advanced', 'expert'].includes(req.body.level) ? req.body.level : 'beginner';
    if (!type) return res.status(422).json({ message: 'Skill type must be offered or wanted' });
    await pool.execute('REPLACE INTO ss_user_skills (user_id,skill_id,type,level,experience) VALUES (?,?,?,?,?)', [req.user.id, req.body.skill_id, type, level, req.body.experience || null]);
    res.json({ message: 'Skill saved' });
  } catch (error) { next(error); }
};

exports.removeUserSkill = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM ss_user_skills WHERE user_id=? AND skill_id=? AND type=?', [req.user.id, req.params.skillId, req.query.type || 'offered']);
    res.json({ message: 'Skill removed' });
  } catch (error) { next(error); }
};

exports.categories = async (req, res, next) => {
  try { const [rows] = await pool.execute('SELECT category, COUNT(*) total FROM ss_skills GROUP BY category ORDER BY total DESC'); res.json(rows); } catch (error) { next(error); }
};

exports.trending = async (req, res, next) => {
  try { const [rows] = await pool.execute('SELECT * FROM ss_skills ORDER BY popularity_score DESC, created_at DESC LIMIT 12'); res.json(rows); } catch (error) { next(error); }
};
