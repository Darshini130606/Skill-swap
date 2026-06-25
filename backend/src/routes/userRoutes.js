const router = require('express').Router();
const c = require('../controllers/userController');
const { auth, permit } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/me', auth(), c.me);
router.put('/me', auth(), upload.fields([{ name: 'profile_photo', maxCount: 1 }, { name: 'certificate', maxCount: 8 }]), c.updateProfile);
router.get('/', auth(), permit('admin'), c.list);
router.patch('/:id/approve', auth(), permit('admin'), c.approve);

module.exports = router;
