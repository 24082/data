const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {
    generateOrder,
    getOrderById,
    getAllOrders,
    salesReport,
    salesReportwithOrdertype,
    deleteOrder,
    getAllCounterOrders,
    getLastOrder,
    changeOrderNumber
} = require("../../controller/pos/Order.controller");

const { calculateBill, createOrder, updateOrder, printOrderReport, printSalesReport, calculateBillCounter } = require('../../controller/pos/billing.controller');

router.get("/sales-report", passport.authenticate('pos-jwt', { session: false }), salesReport);
router.get("/sales-reportwithordertype", passport.authenticate('pos-jwt', { session: false }), salesReportwithOrdertype);
router.get("/print-report", passport.authenticate('pos-jwt', { session: false }), printOrderReport);
router.get("/print-sales-report", passport.authenticate('pos-jwt', { session: false }), printSalesReport);
router.get("/getlastorder", passport.authenticate('pos-jwt', { session: false }), getLastOrder);
router.post("/", passport.authenticate('pos-jwt', { session: false }), generateOrder);
router.get("/", passport.authenticate('pos-jwt', { session: false }), getAllOrders);
router.get("/counter", passport.authenticate('pos-jwt', { session: false }), getAllCounterOrders);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getOrderById);
router.post("/billing/calculate", passport.authenticate('pos-jwt', { session: false }), calculateBill);
router.post("/counter/calculate", passport.authenticate('pos-jwt', { session: false }), calculateBillCounter);
router.post("/order", passport.authenticate('pos-jwt', { session: false }), createOrder);
router.post("/changeordnum", passport.authenticate('pos-jwt', { session: false }), changeOrderNumber);
router.put("/order/:id", passport.authenticate('pos-jwt', { session: false }), updateOrder);
router.delete("/order/:id", passport.authenticate('pos-jwt', { session: false }), deleteOrder);


module.exports = router;
