const { Op, Sequelize } = require("sequelize");
const RawProduct = require("../../../models").RawProduct;
const User = require("../../../models").users;


const handleError = (res, err, status = 500) => {
  console.error(err);
  return res.status(status).json({ ok: false, error: err.message || String(err) });
};

function sameDayRange(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const start = new Date(d);
  const end = new Date(d);
  end.setHours(23, 59, 59, 999);
  return [start, end];
}

// ----------------------------------
// CREATE RAW PRODUCT
// ----------------------------------
exports.createRawProduct = async (req, res) => {
  const transaction = await RawProduct.sequelize.transaction();
  try {
    const { name, unitCode, isActive, qty, unitPrice, date, isVegetable } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ ok: false, error: "Product name is required" });
    }

    const numericQty = qty ? Number(qty) : 0;
    if (Number.isNaN(numericQty) || numericQty < 0) {
      return res.status(400).json({ ok: false, error: "Invalid qty" });
    }

    const numericUnitPrice = unitPrice ? Number(unitPrice) : 0;
    if (Number.isNaN(numericUnitPrice) || numericUnitPrice < 0) {
      return res.status(400).json({ ok: false, error: "Invalid unitPrice" });
    }

    const prod = await RawProduct.create(
      {
        name: name.trim(),
        unitCode,
        isActive: typeof isActive === "boolean" ? isActive : true,
        qty: numericQty,
        isVegetable,
        lastUpdatedBy: req?.user?.id,
        createdAt: date ? new Date(date) : new Date(),
        updatedAt: new Date(),
        isDeleted: false,
      },
      { transaction }
    );

    const [dayStart, dayEnd] = sameDayRange(date || new Date());

    const existing = await OpeningStock.findOne({
      where: {
        productId: prod.id,
        createdAt: { [Op.between]: [dayStart, dayEnd] },
        isDeleted: false,
      },
      transaction,
    });

    let openingStock;
    if (existing) {
      openingStock = await existing.update(
        {
          qty: numericQty,
          unitPrice: numericUnitPrice,
          unitCode: unitCode ?? existing.unitCode,
          updatedBy: req?.user?.id,
          updatedAt: new Date(),
        },
        { transaction }
      );
    } else {
      openingStock = await OpeningStock.create(
        {
          productId: prod.id,
          qty: numericQty,
          unitCode,
          unitPrice: numericUnitPrice,
          createdBy: req?.user?.id,
          isVegetable,
          createdAt: date ? new Date(date) : new Date(),
          updatedAt: new Date(),
          isDeleted: false,
        },
        { transaction }
      );
    }

    await transaction.commit();

    return res.status(201).json({
      ok: true,
      data: { product: prod, openingStock },
    });
  } catch (err) {
    await transaction.rollback();
    return handleError(res, err);
  }
};

// ----------------------------------
// LIST RAW PRODUCTS
// ----------------------------------
exports.listRawProducts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || "1", 10));
    const limit = Math.min(1000, Math.max(1, parseInt(req.query.limit || "25", 10)));
    const offset = (page - 1) * limit;

    const q = (req.query.q || "").trim();
    const isActive =
      typeof req.query.isActive !== "undefined"
        ? req.query.isActive === "true"
        : undefined;

    const filter = { isDeleted: false };
    if (q) {
      filter[Op.or] = [
        { name: { [Op.iLike]: `%${q}%` } },
        { sku: { [Op.iLike]: `%${q}%` } },
      ];
    }

    if (req.query.isVegetable !== undefined) {
      filter.isVegetable = req.query.isVegetable === "true";
    }

    if (req.query.isOutofStock === "true") {
      filter.qty = 0;
    }

    if (typeof isActive !== "undefined") {
      filter.isActive = isActive;
    }

    const sortParam = req.query.sort || "name:asc";
    const [sortField, sortDir] = sortParam.split(":");
    const order = [[sortField || "name", sortDir === "desc" ? "DESC" : "ASC"]];

    const { count: total, rows: items } = await RawProduct.findAndCountAll({
      where: filter,
      include: [{ model: User, as: "lastUpdatedByUser", attributes: ["id", "name"] }],
      order,
      offset,
      limit,
    });

    return res.json({
      ok: true,
      data: items,
      meta: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return handleError(res, err);
  }
};

// ----------------------------------
// GET RAW PRODUCT BY ID
// ----------------------------------
exports.getRawProduct = async (req, res) => {
  try {
    const id = req.params.id;

    const includeDeleted = req.query.includeDeleted === "true";
    const where = { id };
    if (!includeDeleted) where.isDeleted = false;

    const prod = await RawProduct.findOne({ where });
    if (!prod) return res.status(404).json({ ok: false, error: "Product not found" });

    return res.json({ ok: true, data: prod });
  } catch (err) {
    return handleError(res, err);
  }
};

// ----------------------------------
// UPDATE RAW PRODUCT
// ----------------------------------
exports.updateRawProduct = async (req, res) => {
  const transaction = await RawProduct.sequelize.transaction();
  try {
    const id = req.params.id;
    const { name, unitCode, isActive, qty, unitPrice, date } = req.body;

    const product = await RawProduct.findByPk(id, { transaction });
    if (!product) {
      await transaction.rollback();
      return res.status(404).json({ ok: false, error: "Product not found" });
    }

    const updates = {};
    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ ok: false, error: "Name cannot be empty" });
      updates.name = name.trim();
    }
    if (unitCode !== undefined) updates.unitCode = unitCode.trim();
    if (isActive !== undefined) updates.isActive = Boolean(isActive);
    if (qty !== undefined) {
      const n = Number(qty);
      if (Number.isNaN(n) || n < 0) return res.status(400).json({ ok: false, error: "Invalid qty" });
      updates.qty = n;
    }
    if (unitPrice !== undefined) {
      const p = Number(unitPrice);
      if (Number.isNaN(p) || p < 0) return res.status(400).json({ ok: false, error: "Invalid unitPrice" });
      updates.unitPrice = p;
    }

    updates.lastUpdatedBy = req?.user?.id;
    updates.updatedAt = new Date();

    const updatedProduct = await product.update(updates, { transaction });

    const [dayStart, dayEnd] = sameDayRange(date || new Date());
    let openingStock = await OpeningStock.findOne({
      where: {
        productId: id,
        createdAt: { [Op.between]: [dayStart, dayEnd] },
        isDeleted: false,
      },
      transaction,
    });

    if (openingStock) {
      openingStock = await openingStock.update(
        {
          qty: updates.qty ?? openingStock.qty,
          unitCode: updates.unitCode ?? openingStock.unitCode,
          unitPrice: updates.unitPrice ?? openingStock.unitPrice,
          updatedBy: req?.user?.id,
          updatedAt: new Date(),
        },
        { transaction }
      );
    } else {
      openingStock = await OpeningStock.create(
        {
          productId: id,
          qty: updates.qty ?? product.qty ?? 0,
          unitCode: updates.unitCode ?? product.unitCode,
          unitPrice: updates.unitPrice ?? 0,
          createdBy: req?.user?.id,
          createdAt: date ? new Date(date) : new Date(),
          updatedAt: new Date(),
          isDeleted: false,
        },
        { transaction }
      );
    }

    await transaction.commit();
    return res.json({
      ok: true,
      data: { product: updatedProduct, openingStock },
    });
  } catch (err) {
    await transaction.rollback();
    return handleError(res, err);
  }
};

// ----------------------------------
// DELETE RAW PRODUCT (soft delete)
// ----------------------------------
exports.deleteRawProduct = async (req, res) => {
  try {
    const id = req.params.id;
    const prod = await RawProduct.findByPk(id);
    if (!prod) return res.status(404).json({ ok: false, error: "Product not found" });

    await prod.update({ isDeleted: true });

    return res.json({ ok: true, data: prod });
  } catch (err) {
    return handleError(res, err);
  }
};
