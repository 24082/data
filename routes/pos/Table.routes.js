const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();
const {
    createTable,
    getAllTable,
    getAllTablename,
    getTableById,
    updateTable,
    deleteTable,
    getAllCounterTablename
} = require("../../controller/pos/Table.controller");


router.get("/", passport.authenticate('pos-jwt', { session: false }), getAllTable);
router.get("/counter/name", passport.authenticate('pos-jwt', { session: false }), getAllCounterTablename);
router.get("/name", passport.authenticate('pos-jwt', { session: false }), getAllTablename);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getTableById);
router.post("/", passport.authenticate('pos-jwt', { session: false }), createTable);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), updateTable);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteTable);

module.exports = router;
