const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const { updateShop, getShop } = require("../../controller/pos/Shop.controller");
const { uploadShopImage } = require("../../config/multer");

router.put('/update', passport.authenticate('pos-jwt', { session: false }),
  uploadShopImage.fields([
    { name: 'image', maxCount: 1 },
    { name: 'logo', maxCount: 1 }]),updateShop);

router.get("/", passport.authenticate('pos-jwt', { session: false }),  getShop);

module.exports = router;