const Company = require("../../models").Company;
const SubscriptionManagement = require("../../models").SubscriptionManagement;
const BusinessType=  require("../../models").businessType;
const Features = require("../../models").Features;
const User = require("../../models").users;
require('dotenv').config();
const { Op } = require('sequelize');
const Sequelize = require('sequelize');
const bcrypt = require('bcryptjs');



// Create a new company 
const createCompany = async (req, res) => {
  let t;
  try {
    t = await Company.sequelize.transaction()
    const { name, address, city, state, zipCode, country, contactNumber, email, gstNumber, currencySymbol, password, isActive,businesstype,plantype,featureId,expirydate } = req.body;
    //image
    const image = req.files?.image?.[0] ? req.files.image[0].path : null;
    const existingCompany = await User.findOne({
      where: {
        [Op.or]: [
          { name: { [Op.iLike]: name } },
          { email: { [Op.iLike]: email } }
        ],
        isDeleted: false
      },
      transaction: t
    });
    if (existingCompany) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Company name or email already exists.' });
    }
    const company = await Company.create({ name, address, city, state, zipCode, country, contactNumber, email, gstNumber, currencySymbol, isActive, image, user_id: req.user.id,businesstype,plantype,featureId,expirydate }, { transaction: t });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email,password: hashedPassword, role_id: 2,phone: contactNumber, company_id: company.id }, { transaction: t });
    await t.commit();
    return res.status(201).json({ 
      success: true,
      message: 'Company and SuperAdmin created successfully',
      company,
      user
    });
  } catch (err) {
    if (t) await t.rollback();
    return res.status(500).json({ success: false, message: err.message });
  }
};


// 🟢 Get all companies (with plan name + ID and feature names)
const getAllCompanies = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;
    const whereClause = { isDeleted: false };

    if (req.query.isActive) whereClause.active = req.query.isActive;

    if (req.query.search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${req.query.search}%` } },
        { email: { [Op.iLike]: `%${req.query.search}%` } },
        { city: { [Op.iLike]: `%${req.query.search}%` } },
      ];
    }

    const queryOptions = {
      where: whereClause,
      order: [["id", "DESC"]],
      include: [
        {
          model: SubscriptionManagement,
          as: "subscription", // ✅ matches your model association
          attributes: ["id", "plan"], // include plan name and ID
        },
        {
          model: BusinessType,
          as:"type",
          attributes:["id","name"]
        }
      ],
    };

    if (limit !== null && offset !== null) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    // Fetch all companies + their subscription (plan)
    const companies = await Company.findAll(queryOptions);

    // Fetch all features once to map names later
    const allFeatures = await Features.findAll({
      attributes: ["id", "name"],
      where: { isDeleted: false },
    });

    // Build a lookup map { id: name }
    const featureMap = {};
    allFeatures.forEach((f) => (featureMap[f.id] = f.name));

    // Format the output data
    const formattedCompanies = companies.map((c) => {
      const company = c.toJSON();

      // keep the numeric ID of plantype
      const planId = company.plantype;
      const planName = company.subscription ? company.subscription.plan : null;

      const featureIds = company.featureId || [];
      const featureNames = featureIds.map((fid) => featureMap[fid]).filter(Boolean);

      return {
        ...company,
        plantype: planId, 
        planName, 
        features: featureNames, 
      };
    });

    return res.status(200).json({
      success: true,
      message: "Companies fetched successfully",
      data: formattedCompanies,
      totalCount: formattedCompanies.length,
    });
  } catch (err) {
    console.error("❌ Error fetching companies:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};






// Get company by ID
const getCompanyById = async (req, res) => {
  try {
    const company = await Company.findByPk(req.params.id);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found.' });
    }
    return res.status(200).json({success: true,company, message: 'Company fetched successfully' });
  } catch (err) {
    return res.status(500).json({success: false, message: err.message });
  }
};

const updateCompany = async (req, res) => {
  let t;
  try {
    t = await Company.sequelize.transaction();

    const { name, address, city, state, zipCode, country, contactNumber, email, gstNumber, currencySymbol, password, isActive,businesstype,plantype,featureId,expirydate } = req.body;

    const company = await Company.findByPk(req.params.id, { transaction: t });
    if (!company) {
      await t.rollback();
      return res.status(404).json({success: false, message: 'Company not found.' });
    }
    const image = req.file ? req.file.path : company.image;
    req.body.image = image;

    const existingCompany = await Company.findOne({
      where: { 
        name: { [Op.iLike]: name }, 
        email: { [Op.iLike]: email },
        id: { [Op.ne]: req.params.id },
        isDeleted: false
      },
      transaction: t
    });
    if (existingCompany) {
      await t.rollback();
      return res.status(400).json({success: false, message: 'Company name or email already exists.' });
    }

    const updatedCompany = await company.update(
      { name, address, city, state, zipCode, country, contactNumber, email, gstNumber, currencySymbol, image, isActive,businesstype,plantype,featureId,expirydate },
      { transaction: t }
    );

    const user = await User.findOne({
      where: { company_id: company.id, role_id: 2, isDeleted: false },
      transaction: t
    });

    if (user) {
      const updatedUserData = {
        name,
        email,
        phone: contactNumber,
      };
      if (password) {
        updatedUserData.password = await bcrypt.hash(password, 10);
      }
      if (typeof isActive !== 'undefined') {
        updatedUserData.active = isActive;
      }

      await user.update(updatedUserData, { transaction: t });
    }

    await t.commit();

    return res.status(200).json({
      success: true,
      message: 'Company and associated user updated successfully',
      company: updatedCompany,
      user: user || null
    });

  } catch (err) {
    if (t) await t.rollback();
    return res.status(500).json({success: false, message: err.message });
  }
};


const deleteCompany = async (req, res) => {
  try {
    const company = await Company.findByPk(req.params.id);
    if (!company) {
      return res.status(404).json({success: false, message: 'Company not found.' });
    }
    await company.update({ isDeleted: true });
    return res.status(200).json({success: true, message: 'Company deleted successfully.' });
  } catch (err) {
    return res.status(500).json({success: false, message: err.message });
  }
};

module.exports = {
  createCompany,
  getAllCompanies,
  getCompanyById,
  updateCompany,
  deleteCompany
};