const { Op } = require("sequelize");
const Discounts = require("../../models").Discounts; // Sequelize model
const Product = require("../../models").Product;
const User = require("../../models").users;

// ➕ Create Discount
exports.createDiscount = async (req, res) => {
  try {
    const {
      name,
      type,
      value,
      maxDiscountAmount,
      minimumQuantity,
      isAllProducts,
      isActive,
      applicableProducts,
    } = req.body;

    if (!name || !type || !value) {
      return res.status(400).json({
        success: false,
        message: "Required fields: name, type, value",
      });
    }

    // Check if discount name exists
    const existing = await Discounts.findOne({ where: { name, isDeleted: false } });
    if (existing) {
      return res.status(400).json({ success: false, message: "Discount name already exists" });
    }

    if (!["FIXED", "PERCENTAGE"].includes(type)) {
      return res.status(400).json({ success: false, message: "Invalid discount type" });
    }

    if (type === "PERCENTAGE" && value > 100) {
      return res.status(400).json({ success: false, message: "Percentage cannot exceed 100%" });
    }

    const discount = await Discounts.create({
      name,
      discountType: type,
      value,
      maxDiscountAmount,
      minimumQuantity: minimumQuantity || 1,
      applicableProducts: isAllProducts ? [] : applicableProducts || [],
      isAllProducts: isAllProducts || false,
      isActive: isActive !== undefined ? isActive : true,
      createdBy: req.user?.id,
      updatedAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Discount created successfully",
      data: discount,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ✏️ Update Discount
exports.updateDiscount = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      type,
      value,
      maxDiscountAmount,
      minimumQuantity,
      isAllProducts,
      isActive,
      applicableProducts,
    } = req.body;

    const discount = await Discounts.findByPk(id);
    if (!discount || discount.isDeleted) {
      return res.status(404).json({ success: false, message: "Discount not found" });
    }

    // Check duplicate name
    if (name && name !== discount.name) {
      const existing = await Discounts.findOne({
        where: { name, id: { [Op.ne]: id }, isDeleted: false },
      });
      if (existing) {
        return res.status(400).json({ success: false, message: "Discount name already exists" });
      }
    }

    // Validation
    if (type && !["FIXED", "PERCENTAGE"].includes(type)) {
      return res.status(400).json({ success: false, message: "Invalid discount type" });
    }
    if (type === "PERCENTAGE" && value > 100) {
      return res.status(400).json({ success: false, message: "Percentage cannot exceed 100%" });
    }
    if (value !== undefined && value <= 0) {
      return res.status(400).json({ success: false, message: "Discount must be > 0" });
    }

    const updatedData = {
      name: name ?? discount.name,
      discountType: type ?? discount.discountType,
      value: value ?? discount.value,
      maxDiscountAmount: maxDiscountAmount ?? discount.maxDiscountAmount,
      minimumQuantity: minimumQuantity ?? discount.minimumQuantity,
      isAllProducts: isAllProducts ?? discount.isAllProducts,
      applicableProducts: isAllProducts
        ? []
        : applicableProducts ?? discount.applicableProducts,
      isActive: isActive ?? discount.isActive,
      updatedAt: new Date(),
    };

    await Discounts.update(updatedData, { where: { id }, returning: true });
    const updatedDiscount = await Discounts.findByPk(id);

    return res.status(200).json({
      success: true,
      message: "Discount updated successfully",
      data: updatedDiscount,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 📜 Get All Discounts
exports.getDiscounts = async (req, res) => {
  try {
    const { page = 1, limit = 10, isActive, type, search } = req.query;

    const whereClause = { isDeleted: false };
    if (isActive !== undefined) whereClause.isActive = isActive === "true";
    if (type) whereClause.discountType = type;
    if (search) whereClause.name = { [Op.iLike]: `%${search}%` };

    const { count, rows } = await Discounts.findAndCountAll({
      where: whereClause,
      include: [
        { model: Product, as: "applicableProducts", attributes: ["name", "basePrice"] },
        { model: User, as: "creator", attributes: ["name", "email"] },
      ],
      order: [["createdAt", "DESC"]],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });

    return res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(count / limit),
        total: count,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 🔍 Get Discount by ID
exports.getDiscountById = async (req, res) => {
  try {
    const { id } = req.params;
    const discount = await Discounts.findByPk(id, {
      include: [
        { model: Product, as: "applicableProducts", attributes: ["name", "basePrice"] },
        { model: User, as: "creator", attributes: ["name", "email"] },
      ],
    });

    if (!discount || discount.isDeleted) {
      return res.status(404).json({ success: false, message: "Discount not found" });
    }

    return res.status(200).json({ success: true, data: discount });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 🗑️ Delete Discount
exports.deleteDiscount = async (req, res) => {
  try {
    const { id } = req.params;

    const discount = await Discounts.findByPk(id);
    if (!discount || discount.isDeleted) {
      return res.status(404).json({ success: false, message: "Discount not found" });
    }

    await Discounts.update({ isDeleted: true }, { where: { id } });

    return res.status(200).json({ success: true, message: "Discount deleted successfully" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
