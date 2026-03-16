const router = require('express').Router({ mergeParams: true });
const passport = require('passport');
require('dotenv').config();

const {
  create,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser
} = require("../../controller/pos/userManagement.controller");



// Routes

router.get("/",passport.authenticate('jwt', { session: false }), getAllUsers);

router.get("/:id", passport.authenticate('jwt', { session: false }), getUserById);
router.post("/", passport.authenticate('jwt', { session: false }), create);
router.put("/:id", passport.authenticate('jwt', { session: false }), updateUser);
router.delete("/:id", passport.authenticate('jwt', { session: false }), deleteUser);
module.exports = router;
