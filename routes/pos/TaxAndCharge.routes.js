const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const TaxAndChargeController = require('../../controller/pos/TaxAndCharge.controller');

router.post('', passport.authenticate('pos-jwt', { session: false }), TaxAndChargeController.createTaxAndCharge);
router.get('', passport.authenticate('pos-jwt', { session: false }), TaxAndChargeController.getTaxAndCharge);
router.put('/:id', passport.authenticate('pos-jwt', { session: false }), TaxAndChargeController.updateTaxAndCharge);
router.get('/:id', passport.authenticate('pos-jwt', { session: false }), TaxAndChargeController.getOneTaxAndCharge);
router.delete('/:id', passport.authenticate('pos-jwt', { session: false }), TaxAndChargeController.deleteTaxAndCharge);

module.exports = router;
