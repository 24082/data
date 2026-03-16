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

router.get("/", passport.authenticate('jwt', { session: false }), getAllRoles);
router.get("/:id", passport.authenticate('jwt', { session: false }), getRoleById);
router.post("/", passport.authenticate('jwt', { session: false }), createRole);
router.put("/:id", passport.authenticate('jwt', { session: false }), updateRole);
router.delete("/:id", passport.authenticate('jwt', { session: false }), deleteRole);
module.exports = router;
