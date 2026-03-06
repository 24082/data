const { Op } = require("sequelize");
const Expenses = require("../../models").Expenses;
const ExpensesCategory = require("../../models").ExpensesCategory;
const Location = require("../../models").Location;
const User = require("../../models").users;

// ➕ Create Expense
exports.createExpense = async (req, res) => {
  try {
    const { date, CategoryId, name, amount, paymentMethod, locationId } = req.body;
    const createdBy = req.user?.id;

    if (!CategoryId || !name || !amount || !paymentMethod || !locationId) {
      return res
        .status(400)
        .json({ success: false, message: "Missing required fields" });
    }

    const expense = await Expenses.create({
      date,
      CategoryId,
      name,
      amount,
      paymentMethod,
      locationId,
      createdBy,
      updatedAt: new Date(),
    });

    return res.status(201).json({ success: true, data: expense });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 📜 Get Expenses with filters and pagination
exports.getExpenses = async (req, res) => {
  try {
    const filter = req.query.filter !== "false";
    const whereCondition = { isDeleted: false };

    // User-level filtering
    if (req.user.role !== "ADMIN") {
      whereCondition.createdBy = req.user.id;
      whereCondition.locationId = req.user.locationId;

      const today = new Date();
      const start = new Date(today.setHours(0, 0, 0, 0));
      const end = new Date(today.setHours(23, 59, 59, 999));
      whereCondition.date = { [Op.between]: [start, end] };
    } else {
      if (req.query.locationId) whereCondition.locationId = req.query.locationId;
      if (req.query.operatorId) whereCondition.createdBy = req.query.operatorId;
    }

    if (req.query.paymentMethod) whereCondition.paymentMethod = req.query.paymentMethod;
    if (req.query.CategoryId) whereCondition.CategoryId = req.query.CategoryId;
    if (req.query.fromDate && req.query.toDate) {
      const from = new Date(req.query.fromDate);
      const to = new Date(req.query.toDate);
      from.setHours(0, 0, 0, 0);
      to.setHours(23, 59, 59, 999);
      whereCondition.date = { [Op.between]: [from, to] };
    }

    if (req.query.search) {
      whereCondition.name = { [Op.iLike]: `%${req.query.search.trim()}%` };
    }

    const totalCount = await Expenses.count({ where: whereCondition });

    const queryOptions = {
      where: whereCondition,
      order: [["createdAt", "DESC"]],
      include: [
        { model: Location, as: "location", attributes: ["name"] },
        { model: User, as: "creator", attributes: ["name"] },
        { model: ExpensesCategory, as: "category", attributes: ["name"] },
      ],
    };

    if (filter) {
      const limit = parseInt(req.query.limit) || 10;
      const offset = parseInt(req.query.offset) || 0;
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    const expenses = await Expenses.findAll(queryOptions);

    return res.status(200).json({
      success: true,
      data: expenses,
      totalCount,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 🔍 Get Expense by ID
exports.getExpenseById = async (req, res) => {
  try {
    const { id } = req.params;

    const expense = await Expenses.findByPk(id, {
      include: [
        { model: Location, as: "location", attributes: ["name"] },
        { model: User, as: "creator", attributes: ["name"] },
        { model: ExpensesCategory, as: "category", attributes: ["name"] },
      ],
    });

    if (!expense || expense.isDeleted) {
      return res.status(404).json({ success: false, message: "Expense not found" });
    }

    return res.status(200).json({ success: true, data: expense });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ✏️ Update Expense
exports.updateExpense = async (req, res) => {
  try {
    const { date, CategoryId, name, amount, paymentMethod, locationId } = req.body;

    if (!locationId) {
      return res.status(400).json({ success: false, message: "locationId is required" });
    }

    const updatedData = {
      date,
      CategoryId,
      name,
      amount,
      paymentMethod,
      locationId,
      updatedAt: new Date(),
    };

    const [updatedCount, updatedRows] = await Expenses.update(updatedData, {
      where: { id: req.params.id, isDeleted: false },
      returning: true,
    });

    if (updatedCount === 0) {
      return res.status(404).json({ success: false, message: "Expense not found" });
    }

    return res.status(200).json({ success: true, data: updatedRows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 🗑️ Delete Expense
exports.deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;

    const [deletedCount] = await Expenses.update(
      { isDeleted: true },
      { where: { id, isDeleted: false } }
    );

    if (deletedCount === 0) {
      return res.status(404).json({ success: false, message: "Expense not found" });
    }

    return res.status(200).json({ success: true, message: "Expense deleted successfully" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
