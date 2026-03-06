const PaymentmodeSettings = require('../../../models').paymentmodesettings;
require('dotenv').config();
const { Op } = require('sequelize');


const getAll = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;
    const { default: isDefaultQuery , search} = req.query;
    
    const whereClause = { isDeleted: false };
    if(req.user.role_id !== 1) whereClause.company_id = req.user.company_id 
    if (isDefaultQuery === 'true') {
      whereClause.isDefault = true;
    }else if (isDefaultQuery === 'false') {
      whereClause.isDefault = false;
    };
   
    if(search){
      whereClause[Op.or]=[
        {paymentMethod:{[Op.iLike]:`%${search}%`}}
      ]
    }

    const queryOptions = { where: whereClause,
      order: [
        ['createdAt', 'DESC'],
        ['id', 'ASC']
      ], };
    if (limit !== null && offset !== null) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    };
      const settings = await PaymentmodeSettings.findAndCountAll(queryOptions);
    return res.status(200).json({ data: settings.rows, totalCount: settings.count });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};


const getById = async (req, res) => {
  try {
    const setting = await PaymentmodeSettings.findOne({ where: { id: req.params.id, isDeleted: false } });
    if (!setting) return res.status(404).json({ message: 'Not found' });
    return res.status(200).json(setting);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

const getAllPayment = async (req, res) => {
  try {
    const whereClause = { isDeleted: false };
    if(req.user.role_id !== 1) whereClause.company_id = req.user.company_id 
    const settings = await PaymentmodeSettings.findAll({ order: [
        ['createdAt', 'ASC'],
        ['id', 'ASC']
      ], });
    return res.status(200).json(settings);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};


const create = async (req, res) => {
  try {
    const { paymentMethod,  isDefault } = req.body;
    if (!paymentMethod || paymentMethod.trim() === '') {
      return res.status(400).json({ message: 'Payment Method is required and cannot be empty.' });
    }

    const Existingname = await PaymentmodeSettings.findOne({ where: {paymentMethod: { [Op.iLike]:paymentMethod },company_id: req.user.company_id, isDeleted: false } });
    if (Existingname) {
      return res.status(400).json({ message: 'Payment Mode name already exists.' });
    }
    const newSetting = await PaymentmodeSettings.create({ paymentMethod, isDefault, user_id: req.user.id, company_id: req.user.company_id });
    return res.status(201).json(newSetting);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};


const update = async (req, res) => {
  try {
    const setting = await PaymentmodeSettings.findByPk(req.params.id);
    if (!setting || setting.isDeleted) return res.status(404).json({ message: 'Not found' });

    const { paymentMethod, isDefault } = req.body;
    if (!paymentMethod || paymentMethod.trim() === '') {
      return res.status(400).json({ message: 'Payment Method is required and cannot be empty.' });
    }   
    const Existingname = await PaymentmodeSettings.findOne({ where: { paymentMethod: { [Op.iLike]:paymentMethod },company_id: req.user.company_id, isDeleted: false, id: { [require('sequelize').Op.ne]: req.params.id }  } });
    if (Existingname) {
      return res.status(400).json({ message: 'Payment Mode name already exists.' });
    }
    await setting.update({ paymentMethod, isDefault, modifiedAt: new Date() });
    return res.status(200).json(setting);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};


const deleteById = async (req, res) => {
  try {
    const setting = await PaymentmodeSettings.findByPk(req.params.id);
    if (!setting || setting.isDeleted) return res.status(404).json({ message: 'Not found' });

    await setting.update({ isDeleted: true, modifiedAt: new Date() });
    return res.status(200).json({ message: 'Deleted successfully' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

const getpaymentmode = async (req, res) => {
  try {
    const { module } = req.query; // e.g., ?module=archanai

    const whereClause = {
      isDeleted: false,
      isDefault: true
    };

    if (module) {
      whereClause.modules = {
        [Op.contains]: [module]  
      };
    }
    

    const settings = await PaymentmodeSettings.findAll({ where: whereClause , order: [
        ['createdAt', 'ASC'],
        ['id', 'DESC']
    ]});
    return res.status(200).json(settings);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  deleteById,
  getpaymentmode,
  getAllPayment
};
