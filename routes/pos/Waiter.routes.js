const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {
    createWaiter,
    getAllWaiter,
    getWaiterById,
    updateWaiter,
    deleteWaiter,
    getAllCounterWaitername
} = require("../../controller/pos/Waiter.controller");


router.get("/", passport.authenticate('pos-jwt', { session: false }), getAllWaiter);
router.get("/counter/name", passport.authenticate('pos-jwt', { session: false }), getAllCounterWaitername);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getWaiterById);
router.post("/", passport.authenticate('pos-jwt', { session: false }), createWaiter);
router.put("/:id",passport.authenticate('pos-jwt', { session: false }), updateWaiter);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteWaiter);

module.exports = router;
