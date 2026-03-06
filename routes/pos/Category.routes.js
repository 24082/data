const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {
    createCategory,
    getAllCategories,
    getCategoryById,
    updateCategory,
    deleteCategory,
    updateSortOrder
} = require("../../controller/pos/Category.controller");

const { uploadCategoryImage } = require("../../config/multer");

// Routes

router.get("/", passport.authenticate('pos-jwt', { session: false }),getAllCategories);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getCategoryById);
router.post("/", passport.authenticate('pos-jwt', { session: false }), uploadCategoryImage.single("image"), createCategory);
router.put("/sort-order", passport.authenticate('pos-jwt', { session: false }), updateSortOrder);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), uploadCategoryImage.single("image"), updateCategory);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteCategory);

module.exports = router;
