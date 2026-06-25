const pool = require('../config/db');

async function notify(io, userId, type, title, body, meta = {}) {
  const [result] = await pool.execute(
    'INSERT INTO ss_notifications (user_id,type,title,body,meta_json) VALUES (?,?,?,?,?)',
    [userId, type, title, body, JSON.stringify(meta)]
  );
  const notification = { id: result.insertId, user_id: userId, type, title, body, meta, is_read: 0, created_at: new Date() };
  if (io) io.to(`user:${userId}`).emit('notification:new', notification);
  return notification;
}

module.exports = { notify };
