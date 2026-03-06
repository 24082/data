const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();
const { createRawProduct, updateRawProduct, deleteRawProduct, getRawProduct, listRawProducts } = require('../../../controller/pos/inventory/RawProduct.controller');

router.post("/", passport.authenticate('pos-jwt', { session: false }), createRawProduct);
router.get("/", passport.authenticate('pos-jwt', { session: false }), listRawProducts);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getRawProduct);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), updateRawProduct);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteRawProduct);

module.exports = { router };