const Roles = require("../../models").Roles;
require('dotenv').config();
const { Op } = require('sequelize');

const createRole = async (req, res) => {
  try {
    const { name } = req.body;
    const existingRole = await Roles.findOne({ where: { name: { [Op.iLike]: name },company_id: req.user.company_id, isDeleted: false } });
    if (existingRole) {
      return res.status(400).json({ message: 'Role name already exists.' });
    }
    const role = await Roles.create({ name, user_id: req.user.id });
    return res.status(201).json(role);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};


const getAllRoles = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;
    const whereClause = { isDeleted: false };
    // if(req.user.role_id !== 1) whereClause.company_id = req.user.company_id;
    if (req.user.role_id !== 1) {
      whereClause.id = { [Op.ne]: 1 }; // exclude role id = 1
    }
    if (req.query.search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${req.query.search}%` } },
      ];
    }
    const queryOptions = { where: whereClause, order: [['id', 'DESC']] };
    if (limit !== null && offset !== null) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }
    const roles = await Roles.findAll(queryOptions);
    return res.status(200).json({ data: roles , totalCount: roles.length });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};


const getRoleById = async (req, res) => {
  try {
    const role = await Roles.findByPk(req.params.id);
    if (!role || role.isDeleted) {
      return res.status(404).json({ message: 'Role not found' });
    }
    return res.status(200).json(role);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

const updateRole = async (req, res) => {
  try {
    const role = await Roles.findByPk(req.params.id);
    if (!role || role.isDeleted) {
      return res.status(404).json({ message: 'Role not found' });
    }
    const { name } = req.body;
    const existingRole = await Roles.findOne({ where: { name: { [Op.iLike]: name }, id: { [Op.ne]: req.params.id },company_id: req.user.company_id, isDeleted: false } });
    if (existingRole) {
      return res.status(400).json({ message: 'Role name already exists.' });
    }
    await role.update({ name });
    return res.status(200).json(role);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};


const deleteRole = async (req, res) => {
  try {
    const role = await Roles.findByPk(req.params.id);
    if (!role || role.isDeleted) {
      return res.status(404).json({ message: 'Role not found' });
    }
    await role.update({ isDeleted: true });
    return res.status(200).json({ message: 'Role deleted successfully' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

module.exports = { createRole, getAllRoles, getRoleById, updateRole, deleteRole };