const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();
const paymentmodeSettingsController = require('../../controller/pos/settings/paymentmode.controller');

router.get('/bookingtype/', passport.authenticate('pos-jwt', { session: false }), paymentmodeSettingsController.getpaymentmode);
router.get('/', passport.authenticate('pos-jwt', { session: false }), paymentmodeSettingsController.getAll);
router.get('/getAllpaymentMode', passport.authenticate('pos-jwt', { session: false }), paymentmodeSettingsController.getAllPayment);
router.get('/:id', passport.authenticate('pos-jwt', { session: false }), paymentmodeSettingsController.getById);
router.post('/', passport.authenticate('pos-jwt', { session: false }), paymentmodeSettingsController.create);
router.put('/:id', passport.authenticate('pos-jwt', { session: false }), paymentmodeSettingsController.update);
router.delete('/:id', passport.authenticate('pos-jwt', { session: false }), paymentmodeSettingsController.deleteById);
module.exports = { router };