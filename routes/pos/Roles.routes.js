const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {
    createRole,
    getAllRoles,
    getRoleById,
    updateRole,
    deleteRole
} = require("../../controller/pos/Roles.controller");



// Routes

router.get("/", passport.authenticate('pos-jwt', { session: false }), getAllRoles);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getRoleById);
router.post("/", passport.authenticate('pos-jwt', { session: false }), createRole);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), updateRole);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteRole);
module.exports = router;
