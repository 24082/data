const { Addon, Product, Category, Location, Users, Order } = require("../../models");
const { Op } = require("sequelize");

// 🟢 Create Addon
exports.createAddon = async (req, res) => {
  try {
    const { name, maxQuantity, price, isDefault, isFree, categoryId, productIds, locationId } = req.body;
    const createdBy = req.user?.id;

    if (!name) return res.status(400).json({ success: false, message: "Name is required" });
    if (!locationId) return res.status(400).json({ success: false, message: "locationId is required" });
    if (!price && !isFree)
      return res.status(400).json({ success: false, message: "Price is required" });
    if (!productIds || productIds.length === 0)
      return res.status(400).json({ success: false, message: "Products are required" });

    const existing = await Addon.findOne({
      where: { name, locationId, isDeleted: false },
    });
    if (existing)
      return res.status(400).json({ success: false, message: "Addon name already exists" });

    const addon = await Addon.create({
      name,
      maxQuantity,
      price,
      isDefault,
      isFree,
      categoryId,
      locationId,
      createdBy,
    });

    if (productIds && productIds.length > 0) {
      await addon.setProducts(productIds);
    }

    const fullAddon = await Addon.findByPk(addon.id, {
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
        { model: Product, as: "products", attributes: ["id", "name"] },
      ],
    });

    res.status(201).json({ success: true, data: fullAddon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get All Addons
exports.getAllAddons = async (req, res) => {
  try {
    const filter = req.query.filter !== "false";
    const limit = parseInt(req.query.limit) || 10;
    const offset = parseInt(req.query.offset) || 0;

    const where = { isDeleted: false };
    if (req.query.search)
      where.name = { [Op.iLike]: `%${req.query.search}%` };
    if (req.query.locationId)
      where.locationId = req.query.locationId;
    if (req.query.isDefault)
      where.isDefault = req.query.isDefault === "true";
    if (req.query.isFree)
      where.isFree = req.query.isFree === "true";
    if (req.query.categoryId)
      where.categoryId = req.query.categoryId;

    const totalCount = await Addon.count({ where });

    const queryOptions = {
      where,
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
        { model: Product, as: "products", attributes: ["id", "name"] },
      ],
      order: [["createdAt", "DESC"]],
    };

    if (filter) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    const addons = await Addon.findAll(queryOptions);

    const formatted = addons.map((a) => ({
      id: a.id,
      name: a.name,
      maxQuantity: a.maxQuantity,
      price: a.price,
      isDefault: a.isDefault,
      isFree: a.isFree,
      category: a.category ? { id: a.category.id, name: a.category.name } : null,
      location: a.location ? { id: a.location.id, name: a.location.name } : null,
      createdBy: a.creator ? a.creator.name : null,
      products: a.products || [],
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
      statusText: a.isDefault ? "Available" : "Unavailable",
      typeText: a.isFree ? "Free" : "Paid",
    }));

    res.status(200).json({ success: true, data: formatted, total: totalCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Addon by ID
exports.getAddonById = async (req, res) => {
  try {
    const addon = await Addon.findOne({
      where: { id: req.params.id, isDeleted: false },
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
        { model: Product, as: "products", attributes: ["id", "name"] },
      ],
    });

    if (!addon)
      return res.status(404).json({ success: false, message: "Addon not found" });

    res.status(200).json({ success: true, data: addon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Update Addon
exports.updateAddon = async (req, res) => {
  try {
    const { name, maxQuantity, price, isDefault, isFree, categoryId, productIds, locationId } =
      req.body;

    if (!name) return res.status(400).json({ success: false, message: "Name is required" });
    if (!locationId) return res.status(400).json({ success: false, message: "locationId is required" });
    if (!price && !isFree)
      return res.status(400).json({ success: false, message: "Price is required" });

    const addon = await Addon.findByPk(req.params.id);
    if (!addon)
      return res.status(404).json({ success: false, message: "Addon not found" });

    const existing = await Addon.findOne({
      where: {
        name,
        locationId,
        id: { [Op.ne]: req.params.id },
        isDeleted: false,
      },
    });
    if (existing)
      return res.status(400).json({ success: false, message: "Addon name already exists" });

    await addon.update({
      name,
      maxQuantity,
      price,
      isDefault,
      isFree,
      categoryId,
      locationId,
      updatedAt: new Date(),
    });

    if (productIds && Array.isArray(productIds)) {
      await addon.setProducts(productIds);
    }

    res.status(200).json({ success: true, data: addon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Delete Addon (Soft Delete)
exports.deleteAddon = async (req, res) => {
  try {
    const addon = await Addon.findByPk(req.params.id);
    if (!addon)
      return res.status(404).json({ success: false, message: "Addon not found" });

    const order = await Order.findOne({
      where: { isDeleted: false },
      include: [{ model: Product, as: "products", through: { where: { addonId: addon.id } } }],
    });

    if (order)
      return res.status(400).json({
        success: false,
        message: "Cannot delete addon — it's already used in an order.",
      });

    await addon.update({ isDeleted: true });
    res.status(200).json({ success: true, message: "Addon deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
