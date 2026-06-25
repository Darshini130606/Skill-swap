const pool = require('../config/db');
const { notify } = require('../services/notificationService');

exports.create = async (req, res, next) => {
  try {
    if (Number(req.body.receiver_id) === Number(req.user.id)) return res.status(422).json({ message: 'You cannot request an exchange with yourself' });
    const [[receiver]] = await pool.execute('SELECT id,status FROM ss_users WHERE id=? AND status="active"', [req.body.receiver_id]);
    if (!receiver) return res.status(404).json({ message: 'Receiver not found or inactive' });
    const [result] = await pool.execute(
      'INSERT INTO ss_exchange_requests (requester_id,receiver_id,offered_skill_id,wanted_skill_id,message,status) VALUES (?,?,?,?,?,"pending")',
      [req.user.id, req.body.receiver_id, req.body.offered_skill_id, req.body.wanted_skill_id, req.body.message || null]
    );
    await notify(req.app.get('io'), req.body.receiver_id, 'exchange_request_received', 'Exchange request received', 'A learner wants to swap skills with you.', { exchange_id: result.insertId });
    res.status(201).json({ id: result.insertId });
  } catch (error) { next(error); }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const status = req.body.status;
    const allowed = ['accepted', 'rejected', 'cancelled', 'completed'];
    if (!allowed.includes(status)) return res.status(422).json({ message: 'Invalid exchange status' });
    const [[before]] = await pool.execute('SELECT * FROM ss_exchange_requests WHERE id=? AND (requester_id=? OR receiver_id=?)', [req.params.id, req.user.id, req.user.id]);
    if (!before) return res.status(404).json({ message: 'Exchange not found' });
    if (status === 'cancelled' && before.requester_id !== req.user.id) return res.status(403).json({ message: 'Only the requester can cancel this exchange' });
    if (['accepted', 'rejected'].includes(status) && before.receiver_id !== req.user.id) return res.status(403).json({ message: 'Only the receiver can respond to this exchange' });
    await pool.execute('UPDATE ss_exchange_requests SET status=?, responded_at=NOW() WHERE id=?', [status, req.params.id]);
    const [[exchange]] = await pool.execute('SELECT * FROM ss_exchange_requests WHERE id=?', [req.params.id]);
    const target = exchange.requester_id === req.user.id ? exchange.receiver_id : exchange.requester_id;
    await notify(req.app.get('io'), target, `request_${status}`, `Request ${status}`, `Your exchange request was ${status}.`, { exchange_id: req.params.id });
    res.json({ message: 'Exchange updated' });
  } catch (error) { next(error); }
};

exports.history = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT er.*, ru.full_name requester_name, au.full_name receiver_name, os.name offered_skill, ws.name wanted_skill
       FROM ss_exchange_requests er
       JOIN ss_users ru ON ru.id=er.requester_id JOIN ss_users au ON au.id=er.receiver_id
       JOIN ss_skills os ON os.id=er.offered_skill_id JOIN ss_skills ws ON ws.id=er.wanted_skill_id
       WHERE er.requester_id=? OR er.receiver_id=? ORDER BY er.created_at DESC`,
      [req.user.id, req.user.id]
    );
    res.json(rows);
  } catch (error) { next(error); }
};
