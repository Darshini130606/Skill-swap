const router = require('express').Router();

router.use('/auth', require('./authRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/skills', require('./skillRoutes'));
router.use('/matches', require('./matchRoutes'));
router.use('/exchanges', require('./exchangeRoutes'));
router.use('/sessions', require('./sessionRoutes'));
router.use('/chat', require('./chatRoutes'));
router.use('/reviews', require('./reviewRoutes'));
router.use('/certificates', require('./certificateRoutes'));
router.use('/dashboard', require('./dashboardRoutes'));
router.get('/health', (req, res) => res.json({ ok: true, service: 'SkillSwap API' }));

module.exports = router;
