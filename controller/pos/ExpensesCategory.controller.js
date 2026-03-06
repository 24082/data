const { Op } = require("sequelize");
const ExpensesCategory = require("../../models").ExpensesCategory;
const Location = require("../../models").Location;
const User = require("../../models").users;

// ➕ Create Category
exports.createExpensesCategory = async (req, res) => {
  try {
    const { name, description, locationId, isDefault } = req.body;
    const createdBy = req.user?.id;

    if (!name || !locationId) {
      return res
        .status(400)
        .json({ success: false, message: "Required fields: name, locationId" });
    }

    const existing = await ExpensesCategory.findOne({
      where: { name, locationId },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Category with this name already exists in this location",
      });
    }

    const category = await ExpensesCategory.create({
      name,
      description,
      locationId,
      createdBy,
      isDefault: isDefault ?? true,
    });

    return res.status(201).json({ success: true, data: category });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 📜 Get All Categories
exports.getExpensesCategories = async (req, res) => {
  try {
    const filter = req.query.filter !== "false";
    const whereCondition = {};

    if (req.query.locationId) {
      whereCondition.locationId = req.query.locationId;
    }

    if (req.query.search) {
      whereCondition.name = { [Op.iLike]: `%${req.query.search.trim()}%` };
    }

    if (req.query.isDefault === "true") {
      whereCondition.isDefault = true;
    } else if (req.query.isDefault === "false") {
      whereCondition.isDefault = false;
    }

    const totalCount = await ExpensesCategory.count({ where: whereCondition });

    const queryOptions = {
      where: whereCondition,
      order: [["createdAt", "DESC"]],
      include: [{ model: Location, as: "location", attributes: ["name"] }],
    };

    if (filter) {
      const limit = parseInt(req.query.limit) || 10;
      const offset = parseInt(req.query.offset) || 0;
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    const expensesCategories = await ExpensesCategory.findAll(queryOptions);

    return res.status(200).json({
      success: true,
      data: expensesCategories,
      totalCount,
    });
  } catch (error) {
    return res.status(400).json({ success: false, error: error.message });
  }
};

// 🔍 Get Category by ID
exports.getExpensesCategoryById = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await ExpensesCategory.findByPk(id, {
      include: [
        { model: Location, as: "location", attributes: ["name"] },
        { model: User, as: "creator", attributes: ["name"] },
      ],
    });

    if (!category) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    }

    res.status(200).json({ success: true, data: category });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ✏️ Update Category
exports.updateExpensesCategory = async (req, res) => {
  try {
    const { name, description, isDefault, locationId } = req.body;

    if (!locationId) {
      return res
        .status(400)
        .json({ success: false, message: "locationId is required" });
    }

    const existing = await ExpensesCategory.findOne({
      where: {
        name,
        locationId,
        id: { [Op.ne]: req.params.id },
      },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "ExpensesCategory name already exists",
      });
    }

    const updatedData = {
      name,
      description,
      isDefault,
      locationId,
      updatedAt: new Date(),
    };

    const [updatedCount, updatedRows] = await ExpensesCategory.update(
      updatedData,
      { where: { id: req.params.id }, returning: true }
    );

    if (updatedCount === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    }

    return res
      .status(200)
      .json({ success: true, data: updatedRows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// 🗑️ Delete Category
exports.deleteExpensesCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await ExpensesCategory.destroy({ where: { id } });

    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
