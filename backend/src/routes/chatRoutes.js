const router = require('express').Router();
const { auth, permit } = require('../middleware/auth');
const c = require('../controllers/chatController');

router.get('/exchange/:exchangeId', auth(), c.messages);
router.get('/logs', auth(), permit('admin'), c.adminLogs);

module.exports = router;
