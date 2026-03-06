const { Op, fn, col, literal, Sequelize } = require("sequelize");
const Shop = require("../models/Shop");
const Order = require("../models/Order");
const Product = require("../models/Product");
const AddOn = require("../models/Addon");
const Category = require("../models/Category");
const User = require("../models/User");
const Location = require("../models/Location");
const Dailyclosing = require("../models/Dailyclosing");
const Payment = require("../models/Payment");
const SupplierPayment = require("../models/SupplierPayment");
const Expenses = require("../models/Expenses");

// ---------------------- DASHBOARD ----------------------
exports.dashboard = async (req, res) => {
  try {
    const { locationId, date } = req.query;
    const today = date ? new Date(date) : new Date();

    const todayStart = new Date(today);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);

    const startOfYear = new Date(today.getFullYear(), 0, 1);
    const endOfYear = new Date(today.getFullYear(), 11, 31);
    endOfYear.setHours(23, 59, 59, 999);

    const locationFilter = locationId ? { locationId } : {};

    // Helper function to get total amount & total orders
    const getStats = async (filter = {}) => {
      const result = await Order.findOne({
        where: { ...filter, ...locationFilter, isDeleted: false },
        attributes: [
          [fn("COUNT", col("id")), "totalOrders"],
          [fn("SUM", col("total")), "totalAmount"]
        ],
        raw: true,
      });

      return {
        totalOrders: parseInt(result.totalOrders) || 0,
        totalAmount: parseFloat(result.totalAmount) || 0,
      };
    };

    // Monthly product sales
    const getMonthlyProductSales = async () => {
      const result = await Order.findAll({
        where: {
          createdAt: { [Op.between]: [startOfYear, endOfYear] },
          ...locationFilter,
          isDeleted: false
        },
        include: [{ model: Product, as: "items", attributes: ["id", "name"] }],
        attributes: [
          [fn("EXTRACT", literal("MONTH FROM \"createdAt\"")), "month"],
          [fn("SUM", col("items.quantity")), "totalQuantity"]
        ],
        group: [literal("month")],
        order: [[literal("month"), "ASC"]],
        raw: true,
      });

      return result;
    };

    // Category-wise sales
    const getCategoryWiseSales = async () => {
      const result = await Order.findAll({
        where: {
          createdAt: { [Op.between]: [monthStart, monthEnd] },
          ...locationFilter,
          isDeleted: false
        },
        include: [
          {
            model: Product,
            as: "items",
            include: [
              { model: Category, as: "category", attributes: ["id", "name"] }
            ],
            attributes: ["id", "name", "price", "quantity"]
          }
        ],
        attributes: [],
        raw: false,
      });

      const map = {};
      result.forEach(order => {
        order.items.forEach(item => {
          const catName = item.category?.name || "Uncategorized";
          if (!map[catName]) map[catName] = { totalAmount: 0, totalQuantity: 0 };
          map[catName].totalQuantity += item.quantity;
          map[catName].totalAmount += item.quantity * item.price;
        });
      });

      return Object.entries(map)
        .map(([categoryName, data]) => ({ categoryName, ...data }))
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .slice(0, 5);
    };

    // Recent orders
    const getRecentOrders = async () => {
      const orders = await Order.findAll({
        where: { ...locationFilter, isDeleted: false },
        limit: 5,
        order: [["createdAt", "DESC"]],
        include: [
          { model: User, as: "customer", attributes: ["name", "email", "phone"] }
        ],
        attributes: ["id", "orderNumber", "total", "status", "createdAt"],
        raw: false
      });
      return orders;
    };

    const [
      totalOrders,
      totalProducts,
      totalAddons,
      totalCategories,
      overall,
      currentMonth,
      todayStats,
      monthlyProductSales,
      categoryWiseSales,
      recentOrders
    ] = await Promise.all([
      Order.count({ where: { ...locationFilter, isDeleted: false } }),
      Product.count({ where: { ...locationFilter, isDeleted: false } }),
      AddOn.count({ where: { ...locationFilter, isDeleted: false } }),
      Category.count({ where: { ...locationFilter, isDeleted: false } }),
      getStats(),
      getStats({ createdAt: { [Op.between]: [monthStart, monthEnd] } }),
      getStats({ createdAt: { [Op.between]: [todayStart, todayEnd] } }),
      getMonthlyProductSales(),
      getCategoryWiseSales(),
      getRecentOrders()
    ]);

    const prevMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const prevMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
    prevMonthEnd.setHours(23, 59, 59, 999);

    const previousMonth = await getStats({ createdAt: { [Op.between]: [prevMonthStart, prevMonthEnd] } });

    const monthlyGrowthRate = previousMonth.totalAmount === 0
      ? (currentMonth.totalAmount > 0 ? 100 : 0)
      : ((currentMonth.totalAmount - previousMonth.totalAmount) / previousMonth.totalAmount) * 100;

    res.status(200).json({
      success: true,
      data: {
        totalOrders,
        totalProducts,
        totalAddons,
        totalCategories,
        overall: { ...overall, averageOrderValue: overall.totalOrders > 0 ? overall.totalAmount / overall.totalOrders : 0 },
        currentMonth: { ...currentMonth, averageOrderValue: currentMonth.totalOrders > 0 ? currentMonth.totalAmount / currentMonth.totalOrders : 0, growthRate: monthlyGrowthRate },
        today: { ...todayStats, averageOrderValue: todayStats.totalOrders > 0 ? todayStats.totalAmount / todayStats.totalOrders : 0 },
        monthlyProductSales,
        categoryWiseSales,
        recentOrders
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: process.env.NODE_ENV === "development" ? error.message : "Internal server error" });
  }
};
