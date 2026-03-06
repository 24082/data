const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();
const {
  createStock,
  getAllStocks,
  getStockById,
  updateStock,
  deleteStock,
} = require("../../controller/pos/Stock.controller");

router.post("/", passport.authenticate('pos-jwt', { session: false }), createStock);
router.get("/", passport.authenticate('pos-jwt', { session: false }), getAllStocks);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getStockById);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), updateStock);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteStock);

module.exports = router;
