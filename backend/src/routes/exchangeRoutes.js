const router = require('express').Router();
const { auth } = require('../middleware/auth');
const c = require('../controllers/exchangeController');
const { requireFields } = require('../middleware/validate');

router.get('/', auth(), c.history);
router.post('/', auth(), requireFields(['receiver_id', 'offered_skill_id', 'wanted_skill_id']), c.create);
router.patch('/:id/status', auth(), requireFields(['status']), c.updateStatus);

module.exports = router;
