const authService = require('../services/authService');

exports.register = async (req, res, next) => {
  try {
    const result = await authService.register(req.body);
    res.status(201).json({ message: 'Registration submitted for admin approval', ...result });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') error.status = 409, error.message = 'Email already registered';
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try { res.json(await authService.login(req.body.email, req.body.password)); } catch (error) { next(error); }
};

exports.verifyEmail = async (req, res, next) => {
  try { res.json({ verified: await authService.verifyEmail(req.body.token) }); } catch (error) { next(error); }
};

exports.forgotPassword = async (req, res, next) => {
  try { res.json({ resetToken: await authService.forgotPassword(req.body.email), message: 'If the email exists, a reset token has been generated.' }); } catch (error) { next(error); }
};

exports.resetPassword = async (req, res, next) => {
  try { res.json({ reset: await authService.resetPassword(req.body.token, req.body.password) }); } catch (error) { next(error); }
};
