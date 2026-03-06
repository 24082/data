const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {
    createDiscount,
    getDiscounts,
    updateDiscount,
    deleteDiscount,
} = require('../../controller/pos/Discounts.controller');

router.post('', passport.authenticate('pos-jwt', { session: false }), createDiscount);
router.get('', passport.authenticate('pos-jwt', { session: false }),getDiscounts);
router.put('/:id', passport.authenticate('pos-jwt', { session: false }), updateDiscount);
router.delete('/:id', passport.authenticate('pos-jwt', { session: false }),deleteDiscount);

module.exports = { router };