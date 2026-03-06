const Table = require("../../models").Table;
const Location = require("../../models").Location;
const Users = require("../../models").users;
const Order = require("../../models").Order;
const { Op } = require("sequelize");

// 🟢 Create Table
exports.createTable = async (req, res) => {
  try {
    const { name, isDefault, locationId, TotalSeats,image} = req.body;
    const createdBy = req.user?.id;

    if (!locationId)
      return res.status(400).json({ success: false, message: "locationId is required" });

    const existing = await Table.findOne({
      where: { name, locationId, isDeleted: false },
    });

    if (existing)
      return res.status(400).json({ success: false, message: "Table name already exists" });

    const table = await Table.create({
      name,
      isDefault,
      locationId,
      TotalSeats,
      createdBy,
      image
    });

    res.status(201).json({ success: true, data: table });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get All Tables
exports.getAllTable = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;

    const where = { isDeleted: false };

    if (req.query.search)
      where.name = { [Op.iLike]: `%${req.query.search}%` };

    if (req.query.locationId)
      where.locationId = req.query.locationId;

    if (req.user.locationId)
      where.locationId = req.user.locationId;

    if (req.query.isDefault === "true")
      where.isDefault = true;
    else if (req.query.isDefault === "false")
      where.isDefault = false;

    const totalCount = await Table.count({ where });

    const tables = await Table.findAll({
      where,
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
      ],
    });

    const formatted = tables.map((tab) => ({
      id: tab.id,
      name: tab.name,
      isDefault: tab.isDefault,
      image: tab.image,
      TotalSeats: tab.TotalSeats,
      locationId: tab.location ? tab.location.id : null,
      locationName: tab.location ? tab.location.name : null,
      createdBy: tab.creator ? tab.creator.name : null,
      createdAt: tab.createdAt,
      updatedAt: tab.updatedAt,
      statusText: tab.isDefault ? "Available" : "Unavailable",
    }));

    res.status(200).json({
      success: true,
      data: formatted,
      totalCount,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get All Table Names (Dropdown)
exports.getAllTablename = async (req, res) => {
  try {
    const tables = await Table.findAll({
      where: { isDeleted: false },
      attributes: ["id", "name", "image"],
      include: [{ model: Location, as: "location", attributes: ["id", "name"] }],
    });

    res.status(200).json({ success: true, data: tables });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Table by ID
exports.getTableById = async (req, res) => {
  try {
    const table = await Table.findOne({
      where: { id: req.params.id, isDeleted: false },
      include: [
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
      ],
    });

    if (!table)
      return res.status(404).json({ success: false, message: "Table not found" });

    res.status(200).json({ success: true, data: table });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Update Table
exports.updateTable = async (req, res) => {
  try {
    const { name, locationId, isDefault, TotalSeats } = req.body;

    if (!locationId)
      return res.status(400).json({ success: false, message: "locationId is required" });

    const table = await Table.findByPk(req.params.id);
    if (!table)
      return res.status(404).json({ success: false, message: "Table not found" });

    const existing = await Table.findOne({
      where: {
        name,
        locationId,
        id: { [Op.ne]: req.params.id },
        isDeleted: false,
      },
    });

    if (existing)
      return res.status(400).json({ success: false, message: "Table name already exists" });

    await table.update({
      name,
      isDefault,
      locationId,
      TotalSeats,
      updatedAt: new Date(),
    });

    res.status(200).json({ success: true, data: table });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Delete Table (Soft Delete)
exports.deleteTable = async (req, res) => {
  try {
    const table = await Table.findByPk(req.params.id);
    if (!table)
      return res.status(404).json({ success: false, message: "Table not found" });

    const order = await Order.findOne({
      where: { tableNo: table.id, isDeleted: false },
    });

    if (order)
      return res.status(400).json({
        success: false,
        message:
          "Cannot delete table. It is already used in an order. You can disable the table instead.",
      });

    await table.update({ isDeleted: true });

    res.status(200).json({ success: true, message: "Table deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Tables for Counter
exports.getAllCounterTablename = async (req, res) => {
  try {
    const locationId = req.user?.locationId;
    const tables = await Table.findAll({
      where: { locationId, isDeleted: false },
      attributes: ["id", "name"],
    });

    res.status(200).json({ success: true, data: tables });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
