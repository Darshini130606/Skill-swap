const pool = require('../config/db');

function scoreMatch(a, b) {
  let score = 0;
  if (a.offered_skill_id === b.wanted_skill_id) score += 45;
  if (a.wanted_skill_id === b.offered_skill_id) score += 45;
  if (a.category && a.category === b.category) score += 5;
  if (a.college && a.college === b.college) score += 3;
  if (a.experience_level && b.experience_level && a.experience_level !== b.experience_level) score += 2;
  return Math.min(100, score);
}

async function suggestions(userId) {
  const [mine] = await pool.execute(
    `SELECT u.id user_id,u.full_name,u.department,u.college,u.experience_level, so.skill_id offered_skill_id, sw.skill_id wanted_skill_id, s.category
     FROM ss_users u
     LEFT JOIN ss_user_skills so ON so.user_id=u.id AND so.type='offered'
     LEFT JOIN ss_user_skills sw ON sw.user_id=u.id AND sw.type='wanted'
     LEFT JOIN ss_skills s ON s.id=so.skill_id
     WHERE u.id=?`,
    [userId]
  );
  const [others] = await pool.execute(
    `SELECT u.id user_id,u.full_name,u.profile_photo,u.department,u.college,u.experience_level, so.skill_id offered_skill_id, sw.skill_id wanted_skill_id, s.name offered_skill, s.category
     FROM ss_users u
     LEFT JOIN ss_user_skills so ON so.user_id=u.id AND so.type='offered'
     LEFT JOIN ss_user_skills sw ON sw.user_id=u.id AND sw.type='wanted'
     LEFT JOIN ss_skills s ON s.id=so.skill_id
     WHERE u.id<>? AND u.status='active'`,
    [userId]
  );
  const best = [];
  mine.forEach((m) => others.forEach((o) => {
    const score = scoreMatch(m, o);
    if (score >= 45) best.push({ ...o, score });
  }));
  return best.sort((a, b) => b.score - a.score).slice(0, 20);
}

module.exports = { suggestions, scoreMatch };
