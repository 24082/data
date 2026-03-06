const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();
const { authorize } = require('../../middleware/protect');
const {
  createPrice,
  getAllPrices,
  getPriceById,
  getPricesByBusiness,
  updatePrice,
  deletePrice,
} = require("../../controller/pos/priceManagement.controller");



// Routes

router.get("/", passport.authenticate('pos-jwt', { session: false }), authorize(1,2), getAllPrices);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getPriceById);
router.get("/byBusiness",passport.authenticate('pos-jwt', { session: false }), getPricesByBusiness);
router.post("/", passport.authenticate('pos-jwt', { session: false }), createPrice);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), updatePrice);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deletePrice);
module.exports = router;
