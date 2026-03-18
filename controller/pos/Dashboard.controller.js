const { Op, fn, col, literal, Sequelize } = require("sequelize");
const Shop = require("../../models").Shop;
const Order = require("../../models").Order;
const Product = require("../../models").Product;
const AddOn = require("../../models").Addon;
const Category = require("../../models").Category;
const User = require("../../models").users;
const Location = require("../../models").Location;
const Dailyclosing = require("../../models").Dailyclosing;
const Payment = require("../../models").Payment;
const SupplierPayment = require("../../models").SupplierPayment;
const Expenses = require("../../models").Expenses;

// ---------------------- DASHBOARD ----------------------


// ---------------------- DASHBOARD ----------------------
exports.dashboard = async (req, res) => {
  try {
    const { locationId, date } = req.query;
    const today = date ? new Date(date) : new Date();

    // 📅 Date ranges
    const todayStart = new Date(today.setHours(0, 0, 0, 0));
    const todayEnd = new Date(today.setHours(23, 59, 59, 999));

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);

    const startOfYear = new Date(today.getFullYear(), 0, 1);
    const endOfYear = new Date(today.getFullYear(), 11, 31);
    endOfYear.setHours(23, 59, 59, 999);

    const locationFilter = locationId ? { locationId } : {};

    // ------------------ BASIC STATS ------------------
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

    // ------------------ MONTHLY PRODUCT SALES (JSON) ------------------
    const getMonthlyProductSales = async () => {
      const orders = await Order.findAll({
        where: {
          createdAt: { [Op.between]: [startOfYear, endOfYear] },
          ...locationFilter,
          isDeleted: false,
        },
        attributes: ["items", "createdAt"],
        raw: true,
      });

      const monthlyMap = {};

      orders.forEach(order => {
        const month = new Date(order.createdAt).getMonth() + 1;

        if (!monthlyMap[month]) {
          monthlyMap[month] = 0;
        }

        order.items.forEach(item => {
          monthlyMap[month] += Number(item.quantity || 0);
        });
      });

      return Object.keys(monthlyMap).map(month => ({
        month: Number(month),
        totalQuantity: monthlyMap[month]
      }));
    };

    // ------------------ CATEGORY WISE SALES (JSON) ------------------
    const getCategoryWiseSales = async () => {
      const orders = await Order.findAll({
        where: {
          createdAt: { [Op.between]: [monthStart, monthEnd] },
          ...locationFilter,
          isDeleted: false,
        },
        attributes: ["items"],
        raw: true,
      });

      const map = {};

      orders.forEach(order => {
        order.items.forEach(item => {
          const category = item.categoryName || "Uncategorized";

          if (!map[category]) {
            map[category] = { totalQuantity: 0, totalAmount: 0 };
          }

          map[category].totalQuantity += Number(item.quantity || 0);
          map[category].totalAmount +=
            Number(item.quantity || 0) * Number(item.price || 0);
        });
      });

      return Object.entries(map)
        .map(([categoryName, data]) => ({
          categoryName,
          ...data,
        }))
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .slice(0, 5);
    };

    // ------------------ RECENT ORDERS ------------------
    const getRecentOrders = async () => {
      return await Order.findAll({
        where: { ...locationFilter, isDeleted: false },
        limit: 5,
        order: [["createdAt", "DESC"]],
        include: [
          {
            model: User,
            as: "operatorUser",
            attributes: ["id", "name"],
          },
        ],
        attributes: ["id", "orderNumber", "total", "orderStatus", "createdAt"],
      });
    };

    // ------------------ PARALLEL EXECUTION ------------------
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

    // ------------------ GROWTH RATE ------------------
    const prevMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const prevMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
    prevMonthEnd.setHours(23, 59, 59, 999);

    const previousMonth = await getStats({
      createdAt: { [Op.between]: [prevMonthStart, prevMonthEnd] },
    });

    const monthlyGrowthRate =
      previousMonth.totalAmount === 0
        ? currentMonth.totalAmount > 0
          ? 100
          : 0
        : Number(
            (
              ((currentMonth.totalAmount - previousMonth.totalAmount) /
                previousMonth.totalAmount) *
              100
            ).toFixed(2)
          );

    // ------------------ HELPER ------------------
    const addAOV = (stats) => ({
      ...stats,
      averageOrderValue:
        stats.totalOrders > 0
          ? stats.totalAmount / stats.totalOrders
          : 0,
    });

    // ------------------ RESPONSE ------------------
    res.status(200).json({
      success: true,
      data: {
        totalOrders,
        totalProducts,
        totalAddons,
        totalCategories,
        overall: addAOV(overall),
        currentMonth: {
          ...addAOV(currentMonth),
          growthRate: monthlyGrowthRate,
        },
        today: addAOV(todayStats),
        monthlyProductSales,
        categoryWiseSales,
        recentOrders,
      },
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : "Internal server error",
    });
  }
};

