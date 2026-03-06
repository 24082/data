const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {
    createExpense,
    getExpenses,
    getExpenseById,
    updateExpense,
    deleteExpense,
} = require("../../controller/pos/Expenses.controller");

router.post("/", passport.authenticate('pos-jwt', { session: false }), createExpense);
router.get("/", passport.authenticate('pos-jwt', { session: false }), getExpenses);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }),getExpenseById);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), updateExpense);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteExpense);

module.exports = router;
