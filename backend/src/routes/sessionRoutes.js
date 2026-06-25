const router = require('express').Router();
const { auth } = require('../middleware/auth');
const c = require('../controllers/sessionController');
const { requireFields } = require('../middleware/validate');

router.get('/calendar', auth(), c.calendar);
router.post('/', auth(), requireFields(['exchange_id', 'session_date', 'session_time']), c.create);
router.patch('/:id', auth(), requireFields(['status']), c.update);

module.exports = router;
