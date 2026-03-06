const router = require('express').Router({mergeParams: true});

router.use('/auth', require('../../controller/pos/auth/auth.controller').router);
router.use('/seeder', require('../../seeder').router);

module.exports = {router};