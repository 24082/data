const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {getDashboard} = require('../../controller/pos/settings/Dashboard.controller');
router.get("/",passport.authenticate('pos-jwt', { session: false }), getDashboard);
module.exports =  router ;
