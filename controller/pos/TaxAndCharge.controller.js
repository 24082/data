const TaxAndCharge = require("../../models").TaxAndCharge;
const Users = require("../../models").users;
const { Op } = require("sequelize");

// 🟢 Create Tax and Charge
exports.createTaxAndCharge = async (req, res) => {
  try {
    const { name, percentage, isDefault, isInclusive } = req.body;
    const createdBy = req.user?.id;

    if (!name) return res.status(400).json({ success: false, message: "Name is required" });
    if (percentage === undefined)
      return res.status(400).json({ success: false, message: "Percentage is required" });

    const existing = await TaxAndCharge.findOne({
      where: { name, isDeleted: false },
    });
    if (existing)
      return res.status(400).json({
        success: false,
        message: "Tax and charge name already exists",
      });

    if (isDefault === true) {
      const count = await TaxAndCharge.count({ where: { isDefault: true, isDeleted: false } });
      if (count >= 2)
        return res.status(400).json({
          success: false,
          message: "Cannot have more than two default tax and charges.",
        });
    }

    const taxAndCharge = await TaxAndCharge.create({
      name,
      percentage,
      isDefault,
      isInclusive,
      createdBy,
    });

    res.status(201).json({ success: true, data: taxAndCharge });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get All Tax and Charges
exports.getTaxAndCharge = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const offset = parseInt(req.query.offset) || 0;

    const where = { isDeleted: false };

    if (req.query.isDefault === "true") where.isDefault = true;

    const totalCount = await TaxAndCharge.count({ where });

    const data = await TaxAndCharge.findAll({
      where,
      order: [["createdAt", "DESC"]],
      limit,
      offset,
      include: [{ model: Users, as: "creator", attributes: ["id", "name"] }],
    });

    res.status(200).json({
      success: true,
      count: data.length,
      totalCount,
      data,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get One Tax and Charge by ID
exports.getOneTaxAndCharge = async (req, res) => {
  try {
    const tax = await TaxAndCharge.findOne({
      where: { id: req.params.id, isDeleted: false },
      include: [{ model: Users, as: "creator", attributes: ["id", "name"] }],
    });

    if (!tax)
      return res.status(404).json({ success: false, message: "Tax and charge not found" });

    res.status(200).json({ success: true, data: tax });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Update Tax and Charge
exports.updateTaxAndCharge = async (req, res) => {
  try {
    const { name, percentage, isDefault, isInclusive } = req.body;

    const tax = await TaxAndCharge.findByPk(req.params.id);
    if (!tax)
      return res.status(404).json({ success: false, message: "Tax and charge not found" });

    if (name) {
      const existing = await TaxAndCharge.findOne({
        where: {
          name,
          id: { [Op.ne]: req.params.id },
          isDeleted: false,
        },
      });
      if (existing)
        return res.status(400).json({
          success: false,
          message: "Tax and charge name already exists",
        });
    }

    if (isDefault === true) {
      const count = await TaxAndCharge.count({
        where: {
          isDefault: true,
          id: { [Op.ne]: req.params.id },
          isDeleted: false,
        },
      });
      if (count >= 2)
        return res.status(400).json({
          success: false,
          message: "Cannot have more than two default tax and charges.",
        });
    }

    await tax.update({
      name,
      percentage,
      isDefault,
      isInclusive,
      updatedAt: new Date(),
    });

    res.status(200).json({ success: true, data: tax });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Delete Tax and Charge (Soft Delete)
exports.deleteTaxAndCharge = async (req, res) => {
  try {
    const tax = await TaxAndCharge.findByPk(req.params.id);
    if (!tax)
      return res.status(404).json({ success: false, message: "Tax and charge not found" });

    await tax.update({ isDeleted: true });

    res.status(200).json({ success: true, message: "Tax and charge deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
