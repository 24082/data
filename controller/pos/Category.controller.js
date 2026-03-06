const { Op } = require("sequelize");
const SubscriptionManagement = require("../../models").SubscriptionManagement;
const Category = require("../../models").Category;
const Product = require("../../models").Product;
const Features = require("../../models").Features;
const Location = require("../../models").Location;
const User = require("../../models").users;
require("dotenv").config();

// 🟢 Create Category
exports.createCategory = async (req, res) => {
  try {
    const { name, isDefault, locationId } = req.body;
    const createdBy = req.user?.id || req.body.createdBy;
    const image = req.file?.path || null;

    if (!locationId)
      return res.status(400).json({ success: false, message: "locationId is required" });

    

    const existing = await Category.findOne({
      where: { name, locationId, isDeleted: false },
    });

    if (existing)
      return res.status(400).json({ success: false, message: "Category name already exists" });

    const category = await Category.create({
      name,
      isDefault,
      image,
      locationId,
      createdBy,
    });

    res.status(201).json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get All Categories
exports.getAllCategories = async (req, res) => {
  try {
    const filter = req.query.filter !== "false";
    const limit = parseInt(req.query.limit) || 10;
    const offset = parseInt(req.query.offset) || 0;
    const where = { isDeleted: false };

    if (req.query.search)
      where.name = { [Op.iLike]: `%${req.query.search}%` };
    if (req.query.locationId)
      where.locationId = req.query.locationId;
    if (req.query.isDefault === "true")
      where.isDefault = true;
    else if (req.query.isDefault === "false")
      where.isDefault = false;

    const totalCount = await Category.count({ where });

    const queryOptions = {
      where,
      include: [
        { model: Location, as: "location", attributes: ["id", "name"]},
        { model: User, as: "creator", attributes: ["id", "name"] },
        { model: Product, as: "products", attributes: ["id", "name"] },
      ],
      order: [["sortOrder", "ASC"]],
    };

    if (filter) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    const categories = await Category.findAll(queryOptions);

    const formatted = await Promise.all(
      categories.map(async (cat) => {
        const productCount = await Product.count({
          where: { categoryId: cat.id, isDeleted: false },
        });

        return {
          id: cat.id,
          name: cat.name,
          isDefault: cat.isDefault,
          image: cat.image,
          locationId: cat.location ? { id: cat.location.id, name: cat.location.name } : null,
          createdBy: cat.creator ? cat.creator.name : null,
          createdAt: cat.createdAt,
          updatedAt: cat.updatedAt,
          statusText: cat.isDefault ? "Available" : "Unavailable",
          productCount,
        };
      })
    );

    res.status(200).json({ success: true, data: formatted, totalCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Category by ID
exports.getCategoryById = async (req, res) => {
  try {
    const category = await Category.findOne({
      where: { id: req.params.id, isDeleted: false },
      include: [
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: User, as: "creator", attributes: ["id", "name"] },
      ],
    });

    if (!category)
      return res.status(404).json({ success: false, message: "Category not found" });

    res.status(200).json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Update Category
exports.updateCategory = async (req, res) => {
  try {
    const { name, locationId, isDefault } = req.body;
    const image = req.file?.path;

    if (!locationId)
      return res.status(400).json({ success: false, message: "locationId is required" });

    const category = await Category.findByPk(req.params.id);
    if (!category)
      return res.status(404).json({ success: false, message: "Category not found" });

    const existing = await Category.findOne({
      where: {
        name,
        locationId,
        id: { [Op.ne]: req.params.id },
        isDeleted: false,
      },
    });
    if (existing)
      return res.status(400).json({ success: false, message: "Category name already exists" });

    await category.update({
      name,
      locationId,
      isDefault,
      image: image || category.image,
      updatedAt: new Date(),
    });

    res.status(200).json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Delete Category (Soft Delete)
exports.deleteCategory = async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category)
      return res.status(404).json({ success: false, message: "Category not found" });

    const products = await Product.findAll({
      where: { categoryId: category.id, isDeleted: false },
    });

    if (products.length > 0)
      return res.status(400).json({
        success: false,
        message: "Cannot delete category — it has linked products",
      });

    await category.update({ isDeleted: true });

    res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Update Sort Order
exports.updateSortOrder = async (req, res) => {
  try {
    const { sortOrder } = req.body;

    if (!sortOrder || !Array.isArray(sortOrder)) {
      return res.status(400).json({
        success: false,
        message: "sortOrder must be an array of objects with id and sortOrder",
      });
    }

    await Promise.all(
      sortOrder.map((item) =>
        Category.update(
          { sortOrder: item.sortOrder },
          { where: { id: item.id, isDeleted: false } }
        )
      )
    );

    res.status(200).json({
      success: true,
      message: "Category sort order updated successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
