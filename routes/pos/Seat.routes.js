const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();
const {
    createSeat,
    getAllSeats,
    getSeatById,
    updateSeat,
    deleteSeat,
    getSeatsByTableId
} = require("../../controller/pos/SeatMaster.controller");


router.get("/", passport.authenticate('pos-jwt', { session: false }), getAllSeats);
router.get("/counter/name", passport.authenticate('pos-jwt', { session: false }), getSeatsByTableId);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getSeatById);
router.post("/", passport.authenticate('pos-jwt', { session: false }), createSeat);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), updateSeat);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteSeat);

module.exports = router;
