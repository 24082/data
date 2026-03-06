const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();
const {
    createSupplierPayment,
    getAllSupplierPayments,
    getStocksBySupplierWithProducts,
    getStockPayment,
    getSupplierPaymentById,
    updateSupplierPayment,
    deleteSupplierPayment,
} = require("../../controller/pos/SupplierPayment.controller");

router.post("/", passport.authenticate('pos-jwt', { session: false }), createSupplierPayment);
router.get("/", passport.authenticate('pos-jwt', { session: false }), getAllSupplierPayments);
router.get("/getstockpayment", passport.authenticate('pos-jwt', { session: false }),getStockPayment);
router.get("/getstockin", passport.authenticate('pos-jwt', { session: false }), getStocksBySupplierWithProducts);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getSupplierPaymentById);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), updateSupplierPayment);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteSupplierPayment);

module.exports = router;
