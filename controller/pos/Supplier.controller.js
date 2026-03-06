const { Supplier, Location, Users, Stock } = require("../../models");
const { Op } = require("sequelize");

// 🟢 Create Supplier
exports.createSupplier = async (req, res) => {
  try {
    const { name, companyName, address, contactNumber, email, gstNumber, isDefault, locationId } = req.body;
    const createdBy = req.user?.id;

    if (!locationId)
      return res.status(400).json({ success: false, message: "locationId is required" });

    const existing = await Supplier.findOne({
      where: { name, locationId, isDeleted: false },
    });
    if (existing)
      return res.status(400).json({ success: false, message: "Supplier name already exists" });

    const supplier = await Supplier.create({
      name,
      companyName,
      address,
      contactNumber,
      email,
      gstNumber,
      isDefault,
      locationId,
      createdBy,
    });

    res.status(201).json({ success: true, data: supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get All Suppliers
exports.getAllSupplier = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const offset = parseInt(req.query.offset) || 0;
    const applyPagination = req.query.filter !== "false";

    const where = { isDeleted: false };

    if (req.query.locationId) where.locationId = req.query.locationId;
    if (req.query.search)
      where.name = { [Op.iLike]: `%${req.query.search}%` };
    if (req.query.isDefault)
      where.isDefault = req.query.isDefault === "true";

    const totalCount = await Supplier.count({ where });

    const queryOptions = {
      where,
      include: [{ model: Location, as: "location", attributes: ["id", "name"] }],
      order: [["createdAt", "DESC"]],
    };

    if (applyPagination) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    const suppliers = await Supplier.findAll(queryOptions);

    res.status(200).json({ success: true, data: suppliers, totalCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Supplier by ID
exports.getSupplierById = async (req, res) => {
  try {
    const supplier = await Supplier.findOne({
      where: { id: req.params.id, isDeleted: false },
      include: [
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
      ],
    });

    if (!supplier)
      return res.status(404).json({ success: false, message: "Supplier not found" });

    res.status(200).json({ success: true, data: supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Update Supplier
exports.updateSupplier = async (req, res) => {
  try {
    const { name, companyName, address, contactNumber, email, gstNumber, isDefault, locationId } = req.body;

    if (!locationId)
      return res.status(400).json({ success: false, message: "locationId is required" });

    const supplier = await Supplier.findByPk(req.params.id);
    if (!supplier)
      return res.status(404).json({ success: false, message: "Supplier not found" });

    const existing = await Supplier.findOne({
      where: {
        name,
        locationId,
        id: { [Op.ne]: req.params.id },
        isDeleted: false,
      },
    });
    if (existing)
      return res.status(400).json({ success: false, message: "Supplier name already exists" });

    // Prevent location change if stock exists
    if (supplier.locationId !== locationId) {
      const stockExists = await Stock.findOne({ where: { supplierId: supplier.id, isDeleted: false } });
      if (stockExists)
        return res.status(400).json({
          success: false,
          message: "Cannot change supplier location — stock entries exist for this supplier",
        });
    }

    await supplier.update({
      name,
      companyName,
      address,
      contactNumber,
      email,
      gstNumber,
      isDefault,
      locationId,
      updatedAt: new Date(),
    });

    res.status(200).json({ success: true, data: supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Delete Supplier (Soft Delete)
exports.deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByPk(req.params.id);
    if (!supplier)
      return res.status(404).json({ success: false, message: "Supplier not found" });

    await supplier.update({ isDeleted: true });

    res.status(200).json({ success: true, message: "Supplier deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
