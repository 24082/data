const Company = require('../../../models').Company;
const SubscriptionManagement = require('../../../models').SubscriptionManagement;
require('dotenv').config();
const Sequelize = require('sequelize');
const { Op } = Sequelize;

const getDashboard = async (req, res) => {
  try {
    // 🟢 Total tenants (companies)
    const totalTenants = await Company.count({ where: { isDeleted: false } });

    // 🟢 Active tenants
    const activeTenants = await Company.count({
      where: { isDeleted: false, isActive: true },
    });

    // 🟢 Expired tenants
    const today = new Date();
    const expiredTenants = await Company.count({
      where: { isDeleted: false, expirydate: { [Op.lt]: today } },
    });

    // 🟢 Revenue Overview
    const totalRevenueResult = await SubscriptionManagement.findAll({
      attributes: [
        [Sequelize.fn('SUM', Sequelize.col('price')), 'totalRevenue'],
      ],
      where: { isDeleted: false },
      raw: true,
    });
    const totalRevenue = parseFloat(totalRevenueResult?.[0]?.totalRevenue || 0);

    // 🟢 Business type statistics
    const businessTypeStats = await Company.findAll({
      attributes: [
        'businesstype',
        [Sequelize.fn('COUNT', Sequelize.col('businesstype')), 'count'],
      ],
      where: { isDeleted: false },
      group: ['businesstype'],
      raw: true,
    });

    // 🟢 Plan Distribution (alias corrected)
    const planStats = await Company.findAll({
      attributes: [
        [Sequelize.col('subscription.plan'), 'planName'], // ✅ match alias
        [Sequelize.fn('COUNT', Sequelize.col('Company.id')), 'tenantCount'],
        [
          Sequelize.fn(
            'SUM',
            Sequelize.cast(Sequelize.col('subscription.price'), 'FLOAT')
          ),
          'totalRevenue',
        ],
      ],
      include: [
        {
          model: SubscriptionManagement,
          as: 'subscription', // ✅ must match model alias
          attributes: [],
        },
      ],
      where: { isDeleted: false },
      group: ['subscription.plan'],
      raw: true,
    });

    return res.status(200).json({
      success: true,
      data: {
        platformOverview: {
          totalTenants,
          activeTenants,
          expiredTenants,
          totalRevenue,
        },
        tenantStatistics: businessTypeStats,
        revenueOverview: planStats,
        activeVsExpired: {
          active: activeTenants,
          expired: expiredTenants,
        },
      },
    });
  } catch (error) {
    console.error('❌ Error fetching dashboard:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error fetching dashboard data',
    });
  }
};

module.exports = { getDashboard };
