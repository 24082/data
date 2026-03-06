const db = require('../../models');
const User = require('../../models').users;         
const RollMaster = require('../../models').Roles;
require('dotenv').config();
const router = require('express').Router({ mergeParams: true });
const fs = require('fs');
const path = require('path');
const passport = require('passport');
const sequelize = require('../../models').sequelize;
const { Op } = require('sequelize');
const bcrypt = require('bcryptjs');


const create = async (req, res) => {
  try {
    const { name, password, phone, email, role_id, description, active } = req.body;

    if (!email || email.trim() === '') {
      return res.status(400).json({ message: 'Email is required.' });
    }
    if(!password) {
      return res.status(400).json({ message: 'Password is required.' });
    }
    if (!role_id) {
      return res.status(400).json({ message: 'Role ID is required.' });
    }

    const existing = await User.findOne({ where: { email, isDeleted: false, company_id: req.user.company_id } });
    if (existing) {
      return res.status(400).json({ message: 'Email already exists.' });
    }
    const hashpassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({  name, phone, email, role_id, description, active, password: hashpassword,company_id: req.user.company_id, user_id: req.user.id });
    return res.status(201).json(newUser);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error creating user' });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const { limit = 10, offset = 0, search } = req.query;

    const where = { isDeleted: false,company_id: req.user.company_id };

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
        { phone: { [Op.iLike]: `%${search}%` } },
      ];
    }


    const { count, rows } = await User.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['id', 'DESC']],
    });

    return res.status(200).json({
      success: true,
      data: rows,
      totalCount: count,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error fetching users' });
  }
};

const getUserById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user || user.isDeleted) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.status(200).json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error fetching user' });
  }
};



const updateUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user || user.isDeleted) {
      return res.status(404).json({ message: 'User not found' });
    }

    const updateData = { ...req.body };
    const existing = await User.findOne({ where: { email: updateData.email, isDeleted: false, company_id: req.user.company_id } });
    if (existing && existing.id !== user.id) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    }

    await user.update(updateData);

    return res.status(200).json({ message: 'User updated successfully', user });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error updating user' });
  }
};

const deleteUser = async (req, res) => {    
  try {
    const user = await User.findByPk(req.params.id);
    if (!user || user.isDeleted || user.role_id === 1) {
      return res.status(404).json({ message: 'User not found' });
    }
    await user.update({ isDeleted: true });
    return res.status(200).json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error deleting user' });
  }
}
module.exports = {
  create,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser
};