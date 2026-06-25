const certificateService = require('../services/certificateService');
const pool = require('../config/db');

exports.generate = async (req, res, next) => {
  try { res.status(201).json(await certificateService.generateCertificate({ ...req.body, userId: req.body.user_id || req.user.id })); } catch (error) { next(error); }
};

exports.history = async (req, res, next) => {
  try { const [rows] = await pool.execute('SELECT * FROM ss_certificates WHERE user_id=? ORDER BY issued_at DESC', [req.user.id]); res.json(rows); } catch (error) { next(error); }
};
