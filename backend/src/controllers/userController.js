const pool = require('../config/db');
const { sanitize } = require('../services/authService');

exports.me = async (req, res, next) => {
  try {
    const [[user]] = await pool.execute('SELECT * FROM ss_users WHERE id=?', [req.user.id]);
    const [skills] = await pool.execute(`SELECT us.*, s.name, s.category FROM ss_user_skills us JOIN ss_skills s ON s.id=us.skill_id WHERE us.user_id=?`, [req.user.id]);
    res.json({ user: sanitize(user), skills });
  } catch (error) { next(error); }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const profilePhoto = req.files?.profile_photo?.[0] ? `/uploads/profile_photos/${req.files.profile_photo[0].filename}` : req.body.profile_photo;
    await pool.execute(
      `UPDATE ss_users SET
        full_name=COALESCE(NULLIF(?,''),full_name),
        bio=COALESCE(?,bio),
        department=COALESCE(NULLIF(?,''),department),
        college=COALESCE(NULLIF(?,''),college),
        experience_level=COALESCE(NULLIF(?,''),experience_level),
        linkedin_url=COALESCE(?,linkedin_url),
        github_url=COALESCE(?,github_url),
        portfolio_url=COALESCE(?,portfolio_url),
        profile_photo=COALESCE(?,profile_photo)
       WHERE id=?`,
      [
        req.body.full_name || '',
        req.body.bio ?? null,
        req.body.department || '',
        req.body.college || '',
        req.body.experience_level || '',
        req.body.linkedin_url ?? null,
        req.body.github_url ?? null,
        req.body.portfolio_url ?? null,
        profilePhoto || null,
        req.user.id
      ]
    );
    if (req.files?.certificate?.length) {
      for (const file of req.files.certificate) await pool.execute('INSERT INTO ss_user_certificates (user_id,title,file_path) VALUES (?,?,?)', [req.user.id, file.originalname, `/uploads/certificates/${file.filename}`]);
    }
    res.json({ message: 'Profile updated' });
  } catch (error) { next(error); }
};

exports.list = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`SELECT id,full_name,email,role,status,department,college,experience_level,xp,profile_photo,created_at FROM ss_users ORDER BY created_at DESC LIMIT 200`);
    res.json(rows);
  } catch (error) { next(error); }
};

exports.approve = async (req, res, next) => {
  try {
    const [result] = await pool.execute('UPDATE ss_users SET status="active", approved_at=NOW() WHERE id=? AND role<>"admin"', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'User not found or cannot be approved' });
    await pool.execute('INSERT INTO ss_activity_logs (actor_id,action,entity_type,entity_id) VALUES (?,?,?,?)', [req.user.id, 'approved_user', 'user', req.params.id]);
    res.json({ message: 'User approved' });
  } catch (error) { next(error); }
};
