const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();
const { createStockIn, listStockTransactions, createStockOut, updateStockTransaction, getStockTransaction, printStockTransaction } = require('../../../controller/pos/inventory/StockTransaction.controller');
const { createStockOutCategory, updateStockOutCategory, listStockOutCategory, deleteStockOutCategory } = require('../../../controller/pos/inventory/StockOutCategory.controller');

router.get('/', passport.authenticate('pos-jwt', { session: false }), listStockTransactions);
router.get('/print-transaction/:id', passport.authenticate('pos-jwt', { session: false }), printStockTransaction);
router.get('/stock-out-category', passport.authenticate('pos-jwt', { session: false }), listStockOutCategory);
router.post('/in', passport.authenticate('pos-jwt', { session: false }),createStockIn);
router.post('/out', passport.authenticate('pos-jwt', { session: false }), createStockOut);
router.put('/:id', passport.authenticate('pos-jwt', { session: false }), updateStockTransaction);
router.get('/:id', passport.authenticate('pos-jwt', { session: false }), getStockTransaction);
router.post('/stock-out-category', passport.authenticate('pos-jwt', { session: false }), createStockOutCategory);
router.put('/stock-out-category/:id', passport.authenticate('pos-jwt', { session: false }), updateStockOutCategory);
router.delete('/stock-out-category/:id', passport.authenticate('pos-jwt', { session: false }), deleteStockOutCategory);

module.exports = { router };
