const { Sequelize, Stock, StockProduct, Supplier, Location, Users, SupplierPayment, Order, Expenses } = require("../../models");
const { Op } = Sequelize;

// 🟢 Create Stock
exports.createStock = async (req, res) => {
  const transaction = await Stock.sequelize.transaction();
  try {
    const { date, supplierId, taxType, locationId, products } = req.body;
    const createdBy = req.user?.id;

    if (!locationId || !supplierId || !taxType || !date)
      return res.status(400).json({ success: false, message: "Missing required fields" });

    if (!Array.isArray(products) || products.length === 0)
      return res.status(400).json({ success: false, message: "Products array is required" });

    let subTotal = 0, taxTotal = 0, finalAmount = 0;
    products.forEach((p) => {
      const amount = Number(p.amount) || 0;
      const tax1Amt = Number(p.tax1Amt) || 0;
      const tax2Amt = Number(p.tax2Amt) || 0;
      const total = Number(p.total) || 0;
      subTotal += amount;
      taxTotal += tax1Amt + tax2Amt;
      finalAmount += total;
    });

    const stock = await Stock.create(
      {
        date,
        supplierId,
        taxType,
        locationId,
        createdBy,
        subTotal,
        taxTotal,
        finalAmount,
      },
      { transaction }
    );

    const stockProducts = products.map((item) => ({
      ...item,
      stockId: stock.id,
      locationId,
      createdBy,
    }));

    await StockProduct.bulkCreate(stockProducts, { transaction });

    await transaction.commit();
    res.status(201).json({ success: true, data: { stock, products: stockProducts } });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get All Stocks
exports.getAllStocks = async (req, res) => {
  try {
    const filter = req.query.filter !== "false";
    const where = { isDeleted: false };

    if (req.query.locationId) where.locationId = req.query.locationId;
    if (req.query.supplierId) where.supplierId = req.query.supplierId;

    const totalCount = await Stock.count({ where });

    const options = {
      where,
      include: [
        { model: Supplier, as: "supplier", attributes: ["id", "name"] },
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
      ],
      order: [["createdAt", "DESC"]],
    };

    if (filter) {
      const limit = parseInt(req.query.limit) || 10;
      const offset = parseInt(req.query.offset) || 0;
      options.limit = limit;
      options.offset = offset;
    }

    let stocks = await Stock.findAll(options);

    if (req.query.search) {
      const keyword = req.query.search.toLowerCase();
      stocks = stocks.filter((stock) =>
        stock.supplier?.name?.toLowerCase().includes(keyword)
      );
    }

    const stocksWithProducts = await Promise.all(
      stocks.map(async (stock) => {
        const products = await StockProduct.findAll({
          where: { stockId: stock.id, isDeleted: false },
          include: [{ model: Supplier, as: "product", attributes: ["id", "name"] }],
        });
        return { ...stock.toJSON(), products };
      })
    );

    res.status(200).json({ success: true, data: stocksWithProducts, totalCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Stock by ID
exports.getStockById = async (req, res) => {
  try {
    const stock = await Stock.findOne({
      where: { id: req.params.id, isDeleted: false },
      include: [
        { model: Supplier, as: "supplier", attributes: ["id", "name"] },
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
      ],
    });

    if (!stock)
      return res.status(404).json({ success: false, message: "Stock not found" });

    const products = await StockProduct.findAll({
      where: { stockId: stock.id, isDeleted: false },
      include: [{ model: Supplier, as: "product", attributes: ["id", "name"] }],
    });

    res.status(200).json({ success: true, data: { stock, products } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Update Stock
exports.updateStock = async (req, res) => {
  const transaction = await Stock.sequelize.transaction();
  try {
    const { date, supplierId, taxType, locationId, products } = req.body;
    const stockId = req.params.id;
    const createdBy = req.user?.id;

    if (!stockId || !locationId || !supplierId || !taxType || !date)
      return res.status(400).json({ success: false, message: "Missing required fields" });

    let subTotal = 0, taxTotal = 0, finalAmount = 0;
    products.forEach((p) => {
      subTotal += p.amount;
      taxTotal += (p.tax1Amt || 0) + (p.tax2Amt || 0);
      finalAmount += p.total;
    });

    const stock = await Stock.findByPk(stockId);
    if (!stock)
      return res.status(404).json({ success: false, message: "Stock not found" });

    await stock.update(
      { date, supplierId, taxType, locationId, subTotal, taxTotal, finalAmount, updatedAt: new Date() },
      { transaction }
    );

    await StockProduct.destroy({ where: { stockId }, transaction });

    const newProducts = products.map((item) => ({
      ...item,
      stockId,
      locationId,
      createdBy,
    }));

    await StockProduct.bulkCreate(newProducts, { transaction });

    await transaction.commit();

    res.status(200).json({
      success: true,
      message: "Stock updated successfully",
      data: { stock, products: newProducts },
    });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Delete Stock (Soft Delete)
exports.deleteStock = async (req, res) => {
  const transaction = await Stock.sequelize.transaction();
  try {
    const stock = await Stock.findByPk(req.params.id);
    if (!stock)
      return res.status(404).json({ success: false, message: "Stock not found" });

    await StockProduct.update({ isDeleted: true }, { where: { stockId: stock.id }, transaction });
    await stock.update({ isDeleted: true }, { transaction });

    await transaction.commit();
    res.status(200).json({ success: true, message: "Stock deleted successfully" });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ success: false, message: error.message });
  }
};
