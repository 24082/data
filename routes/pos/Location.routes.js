const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {
  createLocation,
  getAllLocations,
  getLocationById,
  updateLocation,
  deleteLocation,
  updateSortOrder
} = require("../../controller/pos/Location.controller");



// Routes

router.get("/", passport.authenticate('jwt', { session: false }), getAllLocations);
router.get("/:id", passport.authenticate('jwt', { session: false }), getLocationById);
router.post("/", passport.authenticate('jwt', { session: false }), createLocation);
router.put("/:id", passport.authenticate('jwt', { session: false }), updateLocation);
router.delete("/:id", passport.authenticate('jwt', { session: false }), deleteLocation);
router.put('/sortOrder/:id',passport.authenticate('jwt', { session: false }), updateSortOrder);
module.exports = router;
