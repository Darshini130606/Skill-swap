const router = require('express').Router();
const { auth, permit } = require('../middleware/auth');
const c = require('../controllers/dashboardController');

router.get('/user', auth(), c.user);
router.get('/admin', auth(), permit('admin'), c.admin);

module.exports = router;
