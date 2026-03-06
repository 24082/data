const { SupplierPayment, Supplier, Stock, Location, Users } = require("../../models");
const { Op } = require("sequelize");

// 🟢 Create Supplier Payment
exports.createSupplierPayment = async (req, res) => {
  try {
    const { supplierId, stockId, date, paymentAmount, paymentMethod, locationId } = req.body;
    const createdBy = req.user?.id;

    if (!supplierId || !stockId || !date || !paymentAmount || !paymentMethod || !locationId) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    const payment = await SupplierPayment.create({
      supplierId,
      stockId,
      date,
      paymentAmount,
      paymentMethod,
      locationId,
      createdBy,
    });

    res.status(201).json({ success: true, data: payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get All Supplier Payments
exports.getAllSupplierPayments = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const offset = parseInt(req.query.offset) || 0;

    const where = { isDeleted: false };

    if (req.query.supplierId) where.supplierId = req.query.supplierId;
    if (req.query.locationId) where.locationId = req.query.locationId;

    const totalCount = await SupplierPayment.count({ where });

    const payments = await SupplierPayment.findAll({
      where,
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        { model: Supplier, as: "supplier", attributes: ["id", "name"] },
        { model: Stock, as: "stock", attributes: ["id", "finalAmount"] },
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
      ],
    });

    res.status(200).json({ success: true, data: payments, totalCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Supplier Payment by ID
exports.getSupplierPaymentById = async (req, res) => {
  try {
    const payment = await SupplierPayment.findOne({
      where: { id: req.params.id, isDeleted: false },
      include: [
        { model: Supplier, as: "supplier", attributes: ["id", "name"] },
        { model: Stock, as: "stock", attributes: ["id", "finalAmount"] },
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
      ],
    });

    if (!payment)
      return res.status(404).json({ success: false, message: "Supplier payment not found" });

    res.status(200).json({ success: true, data: payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Stocks by Supplier (with payment summary)
exports.getStocksBySupplierWithProducts = async (req, res) => {
  try {
    const { supplierId } = req.query;
    if (!supplierId)
      return res.status(400).json({ success: false, message: "Supplier ID is required" });

    const stocks = await Stock.findAll({
      where: { supplierId, isDeleted: false },
      include: [{ model: Supplier, as: "supplier", attributes: ["id", "name", "companyName"] }],
    });

    if (!stocks || stocks.length === 0)
      return res.status(404).json({ success: false, message: "No stocks found for this supplier" });

    const results = [];

    for (const stock of stocks) {
      const payments = await SupplierPayment.findAll({
        where: { stockId: stock.id, isDeleted: false },
      });

      const totalPaymentAmount = payments.reduce((sum, p) => sum + (p.paymentAmount || 0), 0);
      results.push({
        ...stock.toJSON(),
        totalPaymentAmount,
        balanceAmount: (stock.finalAmount || 0) - totalPaymentAmount,
      });
    }

    res.status(200).json({ success: true, data: results });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Payment Summary for a Stock
exports.getStockPayment = async (req, res) => {
  try {
    const { stockId } = req.query;
    if (!stockId)
      return res.status(400).json({ success: false, message: "stockId is required" });

    const stock = await Stock.findByPk(stockId);
    if (!stock)
      return res.status(404).json({ success: false, message: "Stock not found" });

    const payments = await SupplierPayment.findAll({
      where: { stockId },
      attributes: ["date", "paymentMethod", "paymentAmount"],
      order: [["date", "DESC"]],
    });

    const totalPaid = payments.reduce((sum, p) => sum + (p.paymentAmount || 0), 0);
    const finalAmount = stock.finalAmount || 0;
    const balanceAmount = finalAmount - totalPaid;

    res.status(200).json({
      success: true,
      stockId,
      finalAmount,
      payments,
      totalPaid,
      balanceAmount,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Update Supplier Payment
exports.updateSupplierPayment = async (req, res) => {
  try {
    const { supplierId, stockId, date, paymentAmount, paymentMethod, locationId } = req.body;

    const payment = await SupplierPayment.findByPk(req.params.id);
    if (!payment)
      return res.status(404).json({ success: false, message: "Supplier payment not found" });

    await payment.update({
      supplierId,
      stockId,
      date,
      paymentAmount,
      paymentMethod,
      locationId,
      updatedAt: new Date(),
    });

    res.status(200).json({ success: true, data: payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Delete Supplier Payment (Soft Delete)
exports.deleteSupplierPayment = async (req, res) => {
  try {
    const payment = await SupplierPayment.findByPk(req.params.id);
    if (!payment)
      return res.status(404).json({ success: false, message: "Supplier payment not found" });

    await payment.update({ isDeleted: true });

    res.status(200).json({ success: true, message: "Supplier payment deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
