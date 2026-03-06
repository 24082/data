const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();
const {
  createAddon,
  getAllAddons,
  getAddonById,
  updateAddon,
  deleteAddon,
} = require("../../controller/pos/Addons.controller");

router.post("/", passport.authenticate('pos-jwt', { session: false }),createAddon);
router.get("/",passport.authenticate('pos-jwt', { session: false }), getAllAddons);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getAddonById);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), updateAddon);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteAddon);

module.exports = router;
