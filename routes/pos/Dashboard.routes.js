const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {getDashboard} = require('../../controller/pos/settings/Dashboard.controller');
const {dashboard} = require('../../controller/pos/Dashboard.controller');
router.get("/",passport.authenticate('jwt', { session: false }), getDashboard);
router.get("/getAllDashboard", passport.authenticate('jwt', { session: false }), dashboard);
module.exports =  router ;
