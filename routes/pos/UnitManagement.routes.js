const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();
const UnitManagementController = require('../../controller/pos/UnitManagement.controller');

router.post("/", passport.authenticate("pos-jwt", { session: false }), UnitManagementController.createUnitManagement);
router.get("/", passport.authenticate("pos-jwt", { session: false }), UnitManagementController.getAllUnitManagement);
router.put("/:id", passport.authenticate("pos-jwt", { session: false }), UnitManagementController.updateUnitManagement);
router.delete("/:id", passport.authenticate("pos-jwt", { session: false }), UnitManagementController.deleteUnitManagement);

module.exports = router;
