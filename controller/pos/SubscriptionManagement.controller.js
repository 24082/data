const Subscription = require('../../models').SubscriptionManagement;
const Features = require('../../models').Features;
require('dotenv').config();
const { Op } = require('sequelize');

// Create a new subscription
const createSubscription = async (req, res) => {
  try {
    const { plan, price, duration, featureId } = req.body;

    const existingSubscription = await Subscription.findOne({
      where: {
        plan: { [Op.iLike]: plan },
        duration,
        company_id: req.user.company_id,
        isDeleted: false,
      },
    });

    if (existingSubscription) {
      return res.status(400).json({success: false, message: 'Subscription plan already exists for this duration.' });
    }

    const subscription = await Subscription.create({
      plan,
      price,
      duration,
      featureId,
      user_id: req.user.id,
      company_id: req.user.company_id,
    });

    return res.status(201).json({success: true, subscription, message: 'Subscription created successfully' });
  } catch (err) {
    return res.status(500).json({success: false, message: err.message });
  }
};


const getAllSubscriptions = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const whereClause = { isDeleted: false };

    // Restrict by company for non-admin users
    if (req.user.role_id !== 1) {
      whereClause.company_id = req.user.company_id;
    }

    // Search filter
    if (req.query.search) {
      whereClause[Op.or] = [
        { plan: { [Op.iLike]: `%${req.query.search}%` } },
        { duration: { [Op.iLike]: `%${req.query.search}%` } },
      ];
    }

    const queryOptions = {
      where: whereClause,
      order: [['id', 'DESC']],
    };

    if (limit !== null && offset !== null) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    // Fetch subscriptions
    const subscriptions = await Subscription.findAll(queryOptions);

    // Fetch all features once (for mapping)
    const allFeatures = await Features.findAll({
      attributes: ['id', 'name'],
      where: { isDeleted: false },
    });

    // Build a map of { featureId: featureName }
    const featureMap = {};
    allFeatures.forEach((f) => (featureMap[f.id] = f.name));

    // Attach feature names to each subscription
    const formattedSubscriptions = subscriptions.map((sub) => {
      const s = sub.toJSON();
      const featureIds = s.featureId || [];
      const featureNames = featureIds.map((fid) => featureMap[fid]).filter(Boolean);
      return { ...s, features: featureNames };
    });

    return res.status(200).json({
      success: true,
      message: 'Subscriptions fetched successfully',
      data: formattedSubscriptions,
      totalCount: formattedSubscriptions.length,
    });
  } catch (err) {
    console.error('❌ Error fetching subscriptions:', err);
    return res.status(500).json({success: false, message: err.message });
  }
};



// Get subscription by ID
const getSubscriptionById = async (req, res) => {
  try {
    const subscription = await Subscription.findByPk(req.params.id);

    if (!subscription || subscription.isDeleted) {
      return res.status(404).json({success: false, message: 'Subscription not found' });
    }

    return res.status(200).json({success: true, subscription, message: 'Subscription fetched successfully' });
  } catch (err) {
    return res.status(500).json({success: false, message: err.message });
  }
};

// Update subscription
const updateSubscription = async (req, res) => {
  try {
    const { plan, price, duration, featureId } = req.body;
    const subscription = await Subscription.findByPk(req.params.id);

    if (!subscription || subscription.isDeleted) {
      return res.status(404).json({success: false, message: 'Subscription not found' });
    }

    const existingSubscription = await Subscription.findOne({
      where: {
        plan: { [Op.iLike]: plan },
        duration,
        id: { [Op.ne]: req.params.id },
        company_id: req.user.company_id,
        isDeleted: false,
      },
    });

    if (existingSubscription) {
      return res.status(400).json({success: false, message: 'Subscription plan already exists for this duration.' });
    }

    await subscription.update({ plan, price, duration, featureId });
    return res.status(200).json({success: true, subscription, message: 'Subscription updated successfully' });
  } catch (err) {
    return res.status(500).json({success: false, message: err.message });
  }
};

// Soft delete subscription
const deleteSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findByPk(req.params.id);

    if (!subscription || subscription.isDeleted) {
      return res.status(404).json({success: false, message: 'Subscription not found' });
    }

    await subscription.update({ isDeleted: true });
    return res.status(200).json({success: true, message: 'Subscription deleted successfully' });
  } catch (err) {
    return res.status(500).json({success: false, message: err.message });
  }
};

module.exports = {
  createSubscription,
  getAllSubscriptions,
  getSubscriptionById,
  updateSubscription,
  deleteSubscription,
};
