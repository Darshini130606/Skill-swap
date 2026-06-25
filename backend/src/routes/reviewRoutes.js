const router = require('express').Router();
const { auth } = require('../middleware/auth');
const c = require('../controllers/reviewController');
const { requireFields } = require('../middleware/validate');

router.post('/', auth(), requireFields(['session_id', 'reviewee_id', 'rating']), c.create);
router.get('/top-mentors', c.topMentors);
router.get('/leaderboard', c.leaderboard);

module.exports = router;
