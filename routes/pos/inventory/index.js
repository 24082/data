const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();
const { getOverviewStats } = require('../../../controller/pos/inventory/StockTransaction.controller');
const { getStockHistory } = require('../../../controller/pos/inventory/Report.controller');
const { getOpeningStockList } = require('../../../controller/pos/inventory/OpeningStockupdate');

router.use('/raw-products', require('./RawProduct.routes').router);
router.use('/stocks', require('./StockTransaction.routes').router);
router.get('/dashboard', passport.authenticate('pos-jwt', { session: false }), getOverviewStats);
router.get('/stock-history', passport.authenticate('pos-jwt', { session: false }), getStockHistory);
router.get('/opening-stocks', passport.authenticate('pos-jwt', { session: false }), getOpeningStockList)
module.exports = { router };