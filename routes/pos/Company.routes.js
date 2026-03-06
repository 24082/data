const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {
 createCompany,
  getAllCompanies,
  getCompanyById,
  updateCompany,
  deleteCompany
} = require("../../controller/pos/Company.controller");
const { uploadCompanyImage } = require("../../config/multer");


// Routes

router.get("/",passport.authenticate('pos-jwt', { session: false }), getAllCompanies);
router.get("/:id", passport.authenticate('pos-jwt', { session: false }), getCompanyById);
router.post("/", passport.authenticate('pos-jwt', { session: false }), uploadCompanyImage.fields([{ name: 'image', maxCount: 1 }]), createCompany);
router.put("/:id", passport.authenticate('pos-jwt', { session: false }), uploadCompanyImage.fields([{ name: 'image', maxCount: 1 }]), updateCompany);
router.delete("/:id", passport.authenticate('pos-jwt', { session: false }), deleteCompany);
module.exports = router;
