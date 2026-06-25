const router = require('express').Router();
const c = require('../controllers/skillController');
const { auth } = require('../middleware/auth');
const { requireFields } = require('../middleware/validate');

router.get('/', c.list);
router.get('/categories', c.categories);
router.get('/trending', c.trending);
router.post('/', auth(), requireFields(['name', 'category']), c.create);
router.post('/mine', auth(), requireFields(['skill_id', 'type']), c.addUserSkill);
router.delete('/mine/:skillId', auth(), c.removeUserSkill);

module.exports = router;
