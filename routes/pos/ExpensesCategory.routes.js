const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {
    createExpensesCategory,
    getExpensesCategories,
    getExpensesCategoryById,
    updateExpensesCategory,
    deleteExpensesCategory,
} = require("../../controller/pos/ExpensesCategory.controller");

router.post("/", passport.authenticate('pos-jwt', { session: false }), createExpensesCategory);
router.get("/", passport.authenticate('pos-jwt', { session: false }), getExpensesCategories);
router.get("/:id",passport.authenticate('pos-jwt', { session: false }), getExpensesCategoryById);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), updateExpensesCategory);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteExpensesCategory);

module.exports = router;
