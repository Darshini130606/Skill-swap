const pool = require('../config/db');

exports.messages = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT m.*, su.full_name sender_name FROM ss_messages m JOIN ss_users su ON su.id=m.sender_id
       WHERE exchange_id=? AND (? IN (sender_id,receiver_id) OR ?='admin') ORDER BY created_at ASC`,
      [req.params.exchangeId, req.user.id, req.user.role]
    );
    res.json(rows);
  } catch (error) { next(error); }
};

exports.adminLogs = async (req, res, next) => {
  try { const [rows] = await pool.execute('SELECT * FROM ss_messages ORDER BY created_at DESC LIMIT 500'); res.json(rows); } catch (error) { next(error); }
};
