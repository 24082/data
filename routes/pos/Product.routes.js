const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    getAllProductForPOS,
    getAllProductForPOSALL,
    getAddonProducts,
    getAvailableStocks,
    getAllProductswithCategory,
    updateSortOrder,
    getAllProductForCounter
} = require("../../controller/pos/Product.controller");

const { uploadProductImage } = require("../../config/multer");

router.post("/", passport.authenticate('pos-jwt', { session: false }), uploadProductImage.single("image"), createProduct);
router.get("/", passport.authenticate('pos-jwt', { session: false }), getAllProducts);
router.get("/availablestocks", passport.authenticate('pos-jwt', { session: false }), getAvailableStocks);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getProductById);
router.put("/sort-order", passport.authenticate('pos-jwt', { session: false }), updateSortOrder);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), uploadProductImage.single("image"), updateProduct);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteProduct);
router.get("/counter/products", passport.authenticate('pos-jwt', { session: false }), getAllProductForCounter);
router.get("/pos/category-products", passport.authenticate('pos-jwt', { session: false }), getAllProductForPOS);
router.get("/pos/category-products-all", passport.authenticate('pos-jwt', { session: false }), getAllProductForPOSALL);
router.get("/hasaddons/:id",passport.authenticate('pos-jwt', { session: false }), getAddonProducts);
router.get("/pos/category-products-with-category", passport.authenticate('pos-jwt', { session: false }), getAllProductswithCategory);

module.exports = router;
