const router = require('express').Router();
const { auth } = require('../middleware/auth');
const c = require('../controllers/matchController');

router.get('/suggestions', auth(), c.suggestions);
router.get('/mentors', auth(), c.suggestions);
router.get('/learners', auth(), c.suggestions);

module.exports = router;
