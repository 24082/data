const Users = require('../../../models').users;
const router = require('express').Router({ mergeParams: true });
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const passport = require('passport');
require('dotenv').config();
const Company = require("../../../models").Company;

const login = async (req, res) => {
    try {
        const scretKey = process.env.JWT_SECRET || 'sentinix';
        const result = await Users.findOne({
            where: {
                email: req?.query?.email,
                isDeleted: false,
                active: true
            }
        });
        if(!result) {
            return res.status(404)?.json({ success: false, message: 'User not found...!' });
        }
        if(result.company_id && result.role_id === 2) {
            const company = await Company.findOne({
                where: {
                    id: result.company_id,
                    isDeleted: false,
                    isActive: true
                }
            });
            if(!company) {
                return res.status(404)?.json({ success: false, message: 'Company not found...!' });
            }
        }
        if (result?.password) {

            if (req?.query?.app === 'true' && result?.role_id !== 2) {
                return res.status(403)?.json({ success: false, message: 'Access denied: not an app user' });
            }

            const passwordMatch = await bcrypt.compare(req?.query?.password, result.password);
            if (passwordMatch) {
                let token = 'Bearer '
                token = token + jwt.sign(result?.dataValues, scretKey, { expiresIn: '12hr' });
                
                // let role_permissions = [];
                //     if (result?.role_id) {
                //     const role = await RollMaster.findOne({ where: { id: result.role_id, isDeleted: false } });
                //     if (role && role.modules?.length) {
                //         const permissions = await RollPermissions.findAll({
                //         where: { id: role.modules },
                //         attributes: ['id', 'name', 'description']
                //         });
                //         role_permissions = permissions.map(p => p.name);
                //     }
                //     }
                return res?.status(200)?.json({
                    id: result?.id,
                    name: result?.name,
                    email: result?.email,
                    role_id: result?.role_id,

                    token: token
                });
            }
            else {
                return res.status(401)?.json({ success: false, message: 'Password miss match...!' });
            }
        } else {
            return res.status(404)?.json({ success: false, message: 'User not found...!' });
        }
    } catch (err) {
        return res?.status(500)?.json({ success: false, message: err?.message });
    };
};

const getAllUsers = async (req, res) => {
    try {
        const users = await Users.findAll();
        return res.status(200).json({ success: true, users: users });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'interal server error' });
    };
};

const validateUser = async (req, res) => {
    try {
        const user = await Users.findOne({ where: { id: req?.user?.id } });
        if (user?.id) return res.status(200).json({ message: 'User validated',  user: user, authorized: true });
        else return res.status(401).json({ success: false, message: 'Unauthorized user' });
    } catch (err) {
        return res.status(500).json({success: false, message: 'internal server error' });
    }
};

const updateUser = async (req, res) => {
    try {
    const userId = req.params.id;
    const { firstName, lastName, email} = req.body;

    const user = await Users.findByPk(userId);
    if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
    }

    user.firstName = firstName ?? user.firstName;
    user.lastName = lastName ?? user.lastName;
    user.email = email ?? user.email;
    if (req.body.password) {
        const hashedPassword = await bcrypt.hash(req.body.password, 10);
        user.password = hashedPassword;
    }
    user.modifiedAt = new Date();

    await user.save();

    res.status(200).json({ success: true, message: "User updated successfully", user });
    } catch (error) {
    console.error("Error updating user:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
    }
};

const getMe = async (req, res) => {
    try {
    const { id } = req.query;
    const user = await Users.findByPk(id);

    if (!user) {
        return res.status(404).json({
        success: false,
        message: "User not found",
        });
    }

    res.status(200).json({
        success: true,
        data: user,
    });
    } catch (err) {
    res.status(500).json({
        success: false,
        error: err.message,
    });
    }
};


router.get('/login', login);
router.get('/users', passport.authenticate('pos-jwt', { session: false }), getAllUsers);
router.get('/validate-user', passport.authenticate('pos-jwt-jwt', { session: false }), validateUser);
router.put('/user/:id', passport.authenticate('pos-jwt', { session: false }), updateUser);
router.get('/me', passport.authenticate('pos-jwt', { session: false }), getMe);
module.exports = { router };