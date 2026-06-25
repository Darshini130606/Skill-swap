const router = require('express').Router();
const c = require('../controllers/authController');
const { requireFields } = require('../middleware/validate');

router.post('/register', requireFields(['full_name', 'email', 'password']), c.register);
router.post('/login', requireFields(['email', 'password']), c.login);
router.post('/verify-email', requireFields(['token']), c.verifyEmail);
router.post('/forgot-password', requireFields(['email']), c.forgotPassword);
router.post('/reset-password', requireFields(['token', 'password']), c.resetPassword);

module.exports = router;
