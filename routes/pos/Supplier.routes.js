const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();
const {
    createSupplier,
    getAllSupplier,
    getSupplierById,
    updateSupplier,
    deleteSupplier,
} = require("../../controller/pos/Supplier.controller");

router.post("/", passport.authenticate('pos-jwt', { session: false }), createSupplier);
router.get("/", passport.authenticate('pos-jwt', { session: false }), getAllSupplier);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getSupplierById);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), updateSupplier);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteSupplier);

module.exports = router;
