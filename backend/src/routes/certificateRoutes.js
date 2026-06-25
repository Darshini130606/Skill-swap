const router = require('express').Router();
const { auth } = require('../middleware/auth');
const c = require('../controllers/certificateController');

router.get('/', auth(), c.history);
router.post('/generate', auth(), c.generate);

module.exports = router;
