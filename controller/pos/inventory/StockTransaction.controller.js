const StockTransaction = require('../../../models').StockTransaction;
const StockTransactionItem = require('../../../models').StockTransactionItem;
const Supplier = require('../../../models').Supplier;
const StockOutCategory = require('../../../models').StockOutCategory;
const Users = require('../../../models').Users;
const RawProduct = require('../../../models').RawProduct;
const Sequelize = require('sequelize');
// const { generateStockTransactionPDF } = require('../../services/pdfGenerate.service');
const { Op } = Sequelize;

/* ---------------------- Helpers ---------------------- */

function toNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function isValidUuid(id) {
  if (!id) return false;
  // simple UUID v4-ish check
  return /^[0-9a-fA-F-]{36}$/.test(id) || /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(id);
}

/* ---------------------- listStockTransactions ---------------------- */

exports.listStockTransactions = async (req, res) => {
  try {
    const {
      type,
      stockOutCategoryId,
      startDate,
      endDate,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      billNumber,
      supplierId,
      isVegetable,
      onlyReturns
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const rawLimit = Math.max(1, parseInt(limit, 10) || 25);
    const offset = (pageNum - 1) * rawLimit;

    const ALLOWED_SORT_FIELDS = new Set(['createdAt', 'updatedAt', 'billNumber', 'totalAmount', 'grandTotal']);
    const sortField = ALLOWED_SORT_FIELDS.has(sortBy) ? sortBy : 'createdAt';
    const order = [[sortField, sortOrder === 'asc' ? 'ASC' : 'DESC']];

    const where = {};

    if (billNumber) {
      const bn = Number(billNumber);
      if (!Number.isNaN(bn)) where.billNumber = bn;
    }
    if (supplierId && isValidUuid(supplierId)) where.supplierId = supplierId;
    if (stockOutCategoryId && isValidUuid(stockOutCategoryId)) where.stockOutCategoryId = stockOutCategoryId;

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        const sd = new Date(startDate);
        sd.setHours(0, 0, 0, 0);
        where.createdAt[Op.gte] = sd;
      }
      if (endDate) {
        const ed = new Date(endDate);
        ed.setHours(23, 59, 59, 999);
        where.createdAt[Op.lte] = ed;
      }
      if (Object.keys(where.createdAt).length === 0) delete where.createdAt;
    }

    const onlyR = (onlyReturns === 'true' || onlyReturns === '1' || onlyReturns === true);

    if (onlyR) {
      where.type = 'IN';
      where.returnOf = { [Op.ne]: null };
    } else if (type && ['IN', 'OUT'].includes(type)) {
      where.type = type;
      if (type === 'IN') {
        // In Sequelize, 'returnOf IS NULL'
        where.returnOf = { [Op.is]: null };
      }
    }

    if (typeof isVegetable !== 'undefined') {
      where.isVegetable = (String(isVegetable) === 'true');
    }

    // main query with count
    const { count: total, rows } = await StockTransaction.findAndCountAll({
      where,
      order,
      limit: rawLimit,
      offset,
      include: [
        { model: Supplier, as: 'supplier', attributes: ['id', 'name'] },
        { model: StockOutCategory, as: 'stockOutCategory', attributes: ['id', 'name'] },
        { model: Users, as: 'createdByUser', attributes: ['id', 'name', 'email'], required: false } // alias depends on your model; adjust if needed
      ],
      distinct: true // ensures count is correct when includes create joins
    });

    if (!rows || rows.length === 0) {
      return res.json({
        ok: true,
        meta: { total, page: pageNum, limit: rawLimit, totalPages: Math.ceil(total / rawLimit) || 0 },
        data: []
      });
    }

    // load items for all transactions
    const txIds = rows.map(r => r.id);
    const items = await StockTransactionItem.findAll({
      where: { stockTransactionId: { [Op.in]: txIds } },
      include: [{ model: RawProduct, as: 'product', attributes: ['id', 'name'] }]
    });

    const itemsByTx = items.reduce((acc, it) => {
      const id = it.stockTransactionId;
      if (!acc[id]) acc[id] = [];
      acc[id].push(it);
      return acc;
    }, {});

    // find return transactions for OUT transactions
    const outTxIds = rows.filter(r => r.type === 'OUT').map(r => r.id);
    let returnTxs = [];
    let returnItems = [];
    if (outTxIds.length > 0) {
      returnTxs = await StockTransaction.findAll({
        where: { returnOf: { [Op.in]: outTxIds } },
        order: [['createdAt', 'ASC']],
        include: [
          { model: Supplier, as: 'supplier', attributes: ['id', 'name'] },
          { model: StockOutCategory, as: 'stockOutCategory', attributes: ['id', 'name'] },
          { model: Users, as: 'createdByUser', attributes: ['id', 'name', 'email'], required: false }
        ]
      });

      const returnTxIds = returnTxs.map(rt => rt.id);
      if (returnTxIds.length > 0) {
        returnItems = await StockTransactionItem.findAll({
          where: { stockTransactionId: { [Op.in]: returnTxIds } },
          include: [{ model: RawProduct, as: 'product', attributes: ['id', 'name'] }]
        });
      }
    }

    const returnItemsByTx = (returnItems || []).reduce((acc, it) => {
      const id = it.stockTransactionId;
      if (!acc[id]) acc[id] = [];
      acc[id].push(it);
      return acc;
    }, {});

    const returnsByOriginal = (returnTxs || []).reduce((acc, rt) => {
      const origId = rt.returnOf;
      if (!acc[origId]) acc[origId] = [];
      const r = { ...rt.toJSON(), items: returnItemsByTx[rt.id] || [] };
      acc[origId].push(r);
      return acc;
    }, {});

    const data = rows.map(r => {
      const idStr = r.id;
      return {
        ...r.toJSON(),
        items: itemsByTx[idStr] || [],
        returns: r.type === 'OUT' ? (returnsByOriginal[idStr] || []) : []
      };
    });

    res.json({
      ok: true,
      meta: { total, page: pageNum, limit: rawLimit, totalPages: Math.ceil(total / rawLimit) },
      data
    });
  } catch (err) {
    console.error('listStockTransactions error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
};

/* ---------------------- createStockIn ---------------------- */

exports.createStockIn = async (req, res) => {
  const t = await StockTransaction.sequelize.transaction();
  try {
    const {
      billNumber = 0,
      supplierId = null,
      totalDeduction = 0,
      totalAdditionalCharge = 0,
      isVegetable,
      items = []
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      await t.rollback();
      return res.status(400).json({ ok: false, message: "items must be a non-empty array" });
    }

    const txDoc = await StockTransaction.create({
      billNumber: toNumber(billNumber),
      type: "IN",
      stockOutCategoryId: null,
      totalDeduction: toNumber(totalDeduction),
      totalAdditionalCharge: toNumber(totalAdditionalCharge),
      totalAmount: 0,
      totalTax: 0,
      grandTotal: 0,
      supplierId: supplierId || null,
      isVegetable,
      createdBy: req?.user?.id
    }, { transaction: t });

    let totalAmount = 0;
    let totalTax = 0;
    const itemDocs = [];

    for (const it of items) {
      const productId = it.productId;
      if (!productId) {
        await t.rollback();
        return res.status(400).json({ ok: false, message: "productId is required for each item" });
      }

      const qty = toNumber(it.qty);
      if (qty <= 0) {
        await t.rollback();
        return res.status(400).json({ ok: false, message: "qty must be > 0 for each item" });
      }

      const unitPrice = toNumber(it.unitPrice);
      const unitCode = it.unitCode || "";
      const cgstPercent = toNumber(it.cgstPercent);
      const sgstPercent = toNumber(it.sgstPercent);

      const product = await RawProduct.findByPk(productId, { transaction: t, lock: t.LOCK.UPDATE });
      if (!product) {
        await t.rollback();
        return res.status(404).json({ ok: false, message: `RawProduct ${productId} not found` });
      }

      const beforeQty = toNumber(product.qty);
      const afterQty = beforeQty + qty;

      const lineTotal = qty * unitPrice;
      const cgstAmount = (lineTotal * cgstPercent) / 100;
      const sgstAmount = (lineTotal * sgstPercent) / 100;
      const lineGrandTotal = lineTotal + cgstAmount + sgstAmount;

      totalAmount += lineTotal;
      totalTax += cgstAmount + sgstAmount;

      const item = await StockTransactionItem.create({
        productId,
        stockTransactionId: txDoc.id,
        qty,
        unitCode,
        unitPrice,
        beforeQty,
        afterQty,
        cgstPercent,
        sgstPercent,
        cgstAmount,
        sgstAmount,
        lineTotal,
        isVegetable,
        lineGrandTotal
      }, { transaction: t });

      itemDocs.push(item);

      await product.update({
        qty: afterQty,
        unitPrice,
        totalPrice: afterQty * unitPrice,
        updatedAt: new Date(),
        lastUpdatedBy: req?.user?.id
      }, { transaction: t });
    }

    await txDoc.update({
      totalAmount,
      totalTax,
      grandTotal: Math.max(0, totalAmount + totalTax + toNumber(totalAdditionalCharge) - toNumber(totalDeduction))
    }, { transaction: t });

    await t.commit();

    return res.status(201).json({
      ok: true,
      message: "Stock IN transaction created",
      transaction: txDoc,
      items: itemDocs,
    });
  } catch (err) {
    try { await t.rollback(); } catch (e) { /* ignore */ }
    console.error("createStockIn error:", err);
    return res.status(500).json({ ok: false, message: err.message || "Internal server error" });
  }
};

/* ---------------------- createStockOut ---------------------- */

exports.createStockOut = async (req, res) => {
  const t = await StockTransaction.sequelize.transaction();
  try {
    const {
      billNumber = 0,
      stockOutCategoryId = null,
      totalDeduction = 0,
      totalAdditionalCharge = 0,
      isVegetable,
      items = [],
      createdAt = null
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      await t.rollback();
      return res.status(400).json({ ok: false, message: "items must be a non-empty array" });
    }

    // compute day range
    const createdDate = createdAt ? new Date(createdAt) : new Date();
    createdDate.setHours(0, 0, 0, 0);
    const dayStart = new Date(createdDate);
    const dayEnd = new Date(createdDate);
    dayEnd.setHours(23, 59, 59, 999);

    // try find existing OUT tx for day + category + isVegetable
    const existingTx = await StockTransaction.findOne({
      where: {
        type: "OUT",
        isVegetable: isVegetable,
        stockOutCategoryId: stockOutCategoryId || null,
        createdAt: { [Op.gte]: dayStart, [Op.lte]: dayEnd }
      },
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    let txDoc = existingTx;
    if (!existingTx) {
      txDoc = await StockTransaction.create({
        billNumber: toNumber(billNumber),
        type: "OUT",
        stockOutCategoryId: stockOutCategoryId || null,
        totalDeduction: toNumber(totalDeduction),
        totalAdditionalCharge: toNumber(totalAdditionalCharge),
        totalAmount: 0,
        totalTax: 0,
        grandTotal: 0,
        supplierId: null,
        createdBy: req?.user?.id,
        isVegetable,
        createdAt: createdAt ? new Date(createdAt) : new Date(),
        updatedAt: new Date()
      }, { transaction: t });
    }

    let totalAmountForThisCall = 0;
    let totalTaxForThisCall = 0;
    const itemDocs = [];

    for (const it of items) {
      const productId = it.productId;
      if (!isValidUuid(productId)) {
        await t.rollback();
        return res.status(400).json({ ok: false, message: `Invalid productId: ${productId}` });
      }
      const qty = toNumber(it.qty);
      if (qty <= 0) {
        await t.rollback();
        return res.status(400).json({ ok: false, message: "qty must be > 0 for each item" });
      }

      const unitPrice = toNumber(it.unitPrice);
      const unitCode = (it.unitCode || "").toString();
      const cgstPercent = toNumber(it.cgstPercent);
      const sgstPercent = toNumber(it.sgstPercent);

      const product = await RawProduct.findByPk(productId, { transaction: t, lock: t.LOCK.UPDATE });
      if (!product) {
        await t.rollback();
        return res.status(404).json({ ok: false, message: `RawProduct ${productId} not found` });
      }

      const beforeQty = toNumber(product.qty);
      const afterQty = beforeQty - qty;
      if (afterQty < 0) {
        await t.rollback();
        return res.status(400).json({
          ok: false,
          message: `Insufficient stock for product ${product.id} (${product.name}). Available: ${beforeQty}, requested: ${qty}`
        });
      }

      const lineTotal = qty * unitPrice;
      const cgstAmount = (lineTotal * cgstPercent) / 100;
      const sgstAmount = (lineTotal * sgstPercent) / 100;
      const lineGrandTotal = lineTotal + cgstAmount + sgstAmount;

      totalAmountForThisCall += lineTotal;
      totalTaxForThisCall += (cgstAmount + sgstAmount);

      // try find existing item in txDoc for that product + isVegetable
      let itemDoc = await StockTransactionItem.findOne({
        where: { productId, stockTransactionId: txDoc.id, isVegetable },
        transaction: t,
        lock: t.LOCK.UPDATE
      });

      if (itemDoc) {
        // update existing
        await itemDoc.update({
          qty: toNumber(itemDoc.qty || 0) + qty,
          unitCode: unitCode || itemDoc.unitCode,
          unitPrice,
          afterQty,
          cgstPercent,
          sgstPercent,
          cgstAmount: toNumber(itemDoc.cgstAmount || 0) + cgstAmount,
          sgstAmount: toNumber(itemDoc.sgstAmount || 0) + sgstAmount,
          lineTotal: toNumber(itemDoc.lineTotal || 0) + lineTotal,
          lineGrandTotal: toNumber(itemDoc.lineGrandTotal || 0) + lineGrandTotal
        }, { transaction: t });
      } else {
        itemDoc = await StockTransactionItem.create({
          productId,
          stockTransactionId: txDoc.id,
          qty,
          unitCode,
          unitPrice,
          beforeQty,
          afterQty,
          cgstPercent,
          sgstPercent,
          cgstAmount,
          sgstAmount,
          isVegetable,
          lineTotal,
          lineGrandTotal
        }, { transaction: t });
      }

      await product.update({
        qty: afterQty,
        unitPrice,
        totalPrice: afterQty * unitPrice,
        updatedAt: new Date(),
        lastUpdatedBy: req?.user?.id
      }, { transaction: t });

      itemDocs.push(itemDoc);
    }

    // update transaction totals (additive if existing)
    await txDoc.update({
      totalAmount: toNumber(txDoc.totalAmount || 0) + totalAmountForThisCall,
      totalTax: toNumber(txDoc.totalTax || 0) + totalTaxForThisCall,
      totalAdditionalCharge: toNumber(txDoc.totalAdditionalCharge || 0) + toNumber(totalAdditionalCharge),
      totalDeduction: toNumber(txDoc.totalDeduction || 0) + toNumber(totalDeduction),
      grandTotal: Math.max(0,
        toNumber(txDoc.totalAmount || 0) + totalAmountForThisCall +
        toNumber(txDoc.totalTax || 0) + totalTaxForThisCall +
        toNumber(txDoc.totalAdditionalCharge || 0) + toNumber(totalAdditionalCharge) -
        (toNumber(txDoc.totalDeduction || 0) + toNumber(totalDeduction))
      )
    }, { transaction: t });

    await t.commit();

    const message = existingTx ? "Items added/updated to existing Stock OUT transaction" : "Stock OUT transaction created";
    const statusCode = existingTx ? 200 : 201;

    return res.status(statusCode).json({
      ok: true,
      message,
      transaction: txDoc,
      items: itemDocs,
    });
  } catch (err) {
    try { await t.rollback(); } catch (e) { /* ignore */ }
    console.error("createStockOut error:", err);
    return res.status(500).json({ ok: false, message: err.message || "Internal server error" });
  }
};

/* ---------------------- updateStockTransaction ---------------------- */

exports.updateStockTransaction = async (req, res) => {
  const t = await StockTransaction.sequelize.transaction();
  try {
    const txId = req.params.id;
    if (!isValidUuid(txId)) {
      await t.rollback();
      return res.status(400).json({ ok: false, message: "Invalid transaction id" });
    }

    const {
      billNumber = 0,
      supplierId = null,
      stockOutCategoryId = null,
      totalDeduction = 0,
      totalAdditionalCharge = 0,
      items = [],
      type = undefined,
      createdAt = null,
      isVegetable
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      await t.rollback();
      return res.status(400).json({ ok: false, message: "items must be a non-empty array" });
    }

    // fetch existing tx
    const txDoc = await StockTransaction.findByPk(txId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!txDoc) {
      await t.rollback();
      return res.status(404).json({ ok: false, message: "Transaction not found" });
    }

    // If original is OUT => create return IN tx (for returns)
    if (txDoc.type === "OUT") {
      let totalAmount = 0;
      let totalTax = 0;
      const newItemDocs = [];

      const returnTx = await StockTransaction.create({
        billNumber: toNumber(billNumber) > 0 ? toNumber(billNumber) : 0,
        type: "IN",
        supplierId: supplierId || null,
        stockOutCategoryId: stockOutCategoryId || null,
        totalDeduction: toNumber(totalDeduction),
        totalAdditionalCharge: toNumber(totalAdditionalCharge),
        totalAmount: 0,
        totalTax: 0,
        isVegetable,
        grandTotal: 0,
        createdBy: req?.user?.id,
        createdAt: createdAt ? new Date(createdAt) : new Date(),
        returnOf: txDoc.id,
      }, { transaction: t });

      for (const it of items) {
        const productId = it.productId;
        const qty = toNumber(it.qty);
        if (qty <= 0) {
          await t.rollback();
          return res.status(400).json({ ok: false, message: "qty must be > 0 for each item" });
        }

        const unitPrice = toNumber(it.unitPrice);
        const unitCode = it.unitCode || "";
        const cgstPercent = toNumber(it.cgstPercent);
        const sgstPercent = toNumber(it.sgstPercent);

        let product = null;
        let beforeQty = 0;
        let afterQty = 0;

        if (isValidUuid(productId)) {
          product = await RawProduct.findByPk(productId, { transaction: t, lock: t.LOCK.UPDATE });
          if (!product) {
            await t.rollback();
            return res.status(404).json({ ok: false, message: `RawProduct ${productId} not found` });
          }
          beforeQty = toNumber(product.qty);
          afterQty = beforeQty + qty;
        }

        const lineTotal = qty * unitPrice;
        const cgstAmount = (lineTotal * cgstPercent) / 100;
        const sgstAmount = (lineTotal * sgstPercent) / 100;
        const lineGrandTotal = lineTotal + cgstAmount + sgstAmount;

        totalAmount += lineTotal;
        totalTax += cgstAmount + sgstAmount;

        const itemDoc = await StockTransactionItem.create({
          productId: isValidUuid(productId) ? productId : null,
          productName: isValidUuid(productId) ? undefined : (it.productName || product?.name || ""),
          stockTransactionId: returnTx.id,
          qty,
          unitCode,
          unitPrice,
          beforeQty,
          afterQty,
          cgstPercent,
          sgstPercent,
          cgstAmount,
          sgstAmount,
          lineTotal,
          isVegetable,
          lineGrandTotal,
        }, { transaction: t });

        newItemDocs.push(itemDoc);

        if (product) {
          await product.update({
            qty: afterQty,
            unitPrice,
            totalPrice: afterQty * unitPrice,
            updatedAt: new Date(),
            lastUpdatedBy: req?.user?.id
          }, { transaction: t });
        }
      }

      // finalize return tx
      await returnTx.update({
        billNumber: toNumber(returnTx.billNumber) || 0,
        totalAmount,
        totalTax,
        totalDeduction: toNumber(totalDeduction),
        totalAdditionalCharge: toNumber(totalAdditionalCharge),
        grandTotal: Math.max(0, totalAmount + totalTax + toNumber(totalAdditionalCharge) - toNumber(totalDeduction))
      }, { transaction: t });

      await t.commit();

      const savedReturnTx = await StockTransaction.findByPk(returnTx.id);

      return res.json({
        ok: true,
        message: "Return transaction created (IN) for original OUT transaction.",
        originalTransactionId: txDoc.id,
        returnTransaction: savedReturnTx,
        items: newItemDocs,
      });
    }

    // For non-return flows: remove existing items and adjust stock
    const existingItems = await StockTransactionItem.findAll({ where: { stockTransactionId: txId }, transaction: t, lock: t.LOCK.UPDATE });
    for (const eit of existingItems) {
      if (!eit.productId) continue;
      const product = await RawProduct.findByPk(eit.productId, { transaction: t, lock: t.LOCK.UPDATE });
      if (!product) continue;
      if (txDoc.type === "IN") {
        product.qty = toNumber(product.qty) - toNumber(eit.qty);
      } else {
        product.qty = toNumber(product.qty) + toNumber(eit.qty);
      }
      await product.update({ qty: product.qty, updatedAt: new Date(), lastUpdatedBy: req?.user?.id }, { transaction: t });
    }

    // delete old items
    await StockTransactionItem.destroy({ where: { stockTransactionId: txId }, transaction: t });

    const effectiveType = (typeof type === "string" && ["IN", "OUT"].includes(type)) ? type : txDoc.type;

    let totalAmount = 0;
    let totalTax = 0;
    const newItemDocs = [];

    for (const it of items) {
      const productId = it.productId;
      const qty = toNumber(it.qty);
      if (qty <= 0) {
        await t.rollback();
        return res.status(400).json({ ok: false, message: "qty must be > 0 for each item" });
      }

      const unitPrice = toNumber(it.unitPrice);
      const unitCode = it.unitCode || "";
      const cgstPercent = toNumber(it.cgstPercent);
      const sgstPercent = toNumber(it.sgstPercent);

      let product = null;
      let beforeQty = 0;
      let afterQty = 0;

      if (isValidUuid(productId)) {
        product = await RawProduct.findByPk(productId, { transaction: t, lock: t.LOCK.UPDATE });
        if (!product) {
          await t.rollback();
          return res.status(404).json({ ok: false, message: `RawProduct ${productId} not found` });
        }
        beforeQty = toNumber(product.qty);
        afterQty = effectiveType === "IN" ? beforeQty + qty : beforeQty - qty;
        if (effectiveType === "OUT" && afterQty < 0) {
          await t.rollback();
          return res.status(400).json({ ok: false, message: `Insufficient stock for product ${product.id} (${product.name}). Available: ${beforeQty}, requested: ${qty}` });
        }
      }

      const lineTotal = qty * unitPrice;
      const cgstAmount = (lineTotal * cgstPercent) / 100;
      const sgstAmount = (lineTotal * sgstPercent) / 100;
      const lineGrandTotal = lineTotal + cgstAmount + sgstAmount;

      totalAmount += lineTotal;
      totalTax += cgstAmount + sgstAmount;

      const itemDoc = await StockTransactionItem.create({
        productId: isValidUuid(productId) ? productId : null,
        productName: isValidUuid(productId) ? undefined : (it.productName || product?.name || ""),
        stockTransactionId: txId,
        qty,
        unitCode,
        unitPrice,
        beforeQty,
        afterQty,
        cgstPercent,
        sgstPercent,
        cgstAmount,
        sgstAmount,
        lineTotal,
        isVegetable,
        lineGrandTotal,
      }, { transaction: t });

      newItemDocs.push(itemDoc);

      if (product) {
        await product.update({
          qty: afterQty,
          unitPrice,
          totalPrice: afterQty * unitPrice,
          updatedAt: new Date(),
          lastUpdatedBy: req?.user?.id
        }, { transaction: t });
      }
    }

    const update = {
      billNumber: toNumber(billNumber),
      supplierId: supplierId || txDoc.supplierId || null,
      stockOutCategoryId: stockOutCategoryId || txDoc.stockOutCategoryId || null,
      totalDeduction: toNumber(totalDeduction),
      totalAdditionalCharge: toNumber(totalAdditionalCharge),
      totalAmount,
      totalTax,
      grandTotal: Math.max(0, totalAmount + totalTax + toNumber(totalAdditionalCharge) - toNumber(totalDeduction)),
      type: effectiveType
    };
    if (createdAt) update.createdAt = new Date(createdAt);

    await txDoc.update(update, { transaction: t });

    await t.commit();

    const updatedTx = await StockTransaction.findByPk(txId);

    return res.json({
      ok: true,
      message: "Transaction updated",
      transaction: updatedTx,
      items: newItemDocs,
    });
  } catch (err) {
    try { await t.rollback(); } catch (e) { /* ignore */ }
    console.error("updateStockTransaction error:", err);
    return res.status(500).json({ ok: false, message: err.message || "Internal server error" });
  }
};

/* ---------------------- getStockTransaction ---------------------- */

exports.getStockTransaction = async (req, res) => {
  try {
    const id = req.params.id;
    if (!id || !isValidUuid(id)) {
      return res.status(400).json({ ok: false, message: "Invalid transaction id" });
    }

    const tx = await StockTransaction.findByPk(id, {
      include: [
        { model: Supplier, as: 'supplier', attributes: ['id', 'name', 'contact', 'phone'] },
        { model: StockOutCategory, as: 'stockOutCategory', attributes: ['id', 'name'] },
        { model: Users, as: 'createdByUser', attributes: ['id', 'name', 'email'], required: false }
      ]
    });

    if (!tx) return res.status(404).json({ ok: false, message: "Transaction not found" });

    const items = await StockTransactionItem.findAll({
      where: { stockTransactionId: id },
      include: [{ model: RawProduct, as: 'product', attributes: ['id', 'name', 'unitCode', 'qty', 'unitPrice'] }]
    });

    const returnTxs = await StockTransaction.findAll({
      where: { returnOf: id },
      include: [
        { model: Supplier, as: 'supplier', attributes: ['id', 'name', 'contact', 'phone'] },
        { model: StockOutCategory, as: 'stockOutCategory', attributes: ['id', 'name'] },
        { model: Users, as: 'createdByUser', attributes: ['id', 'name', 'email'], required: false }
      ],
      order: [['createdAt', 'ASC']]
    });

    let returns = [];
    if (returnTxs && returnTxs.length > 0) {
      const returnIds = returnTxs.map(r => r.id);
      const returnItems = await StockTransactionItem.findAll({
        where: { stockTransactionId: { [Op.in]: returnIds } },
        include: [{ model: RawProduct, as: 'product', attributes: ['id', 'name', 'unitCode', 'qty', 'unitPrice'] }]
      });

      const returnItemsByTx = returnItems.reduce((acc, it) => {
        const tid = it.stockTransactionId;
        if (!acc[tid]) acc[tid] = [];
        acc[tid].push(it);
        return acc;
      }, {});

      returns = returnTxs.map(r => ({ ...r.toJSON(), items: returnItemsByTx[r.id] || [] }));
    }

    const result = { ...tx.toJSON(), items, returns };

    return res.json({ ok: true, data: result });
  } catch (err) {
    console.error("getStockTransaction error:", err);
    return res.status(500).json({ ok: false, message: err.message || "Internal server error" });
  }
};

/* ---------------------- getOverviewStats ---------------------- */

function getIstRange(kind = "day") {
  const IST_OFFSET_MIN = 330;
  const now = new Date();
  const nowIstMs = now.getTime() + IST_OFFSET_MIN * 60000;
  const nowIst = new Date(nowIstMs);

  if (kind === "day") {
    const startIstMidnightUtcMs = Date.UTC(
      nowIst.getUTCFullYear(),
      nowIst.getUTCMonth(),
      nowIst.getUTCDate(),
      0, 0, 0
    ) - IST_OFFSET_MIN * 60000;
    const start = new Date(startIstMidnightUtcMs);
    const end = new Date(startIstMidnightUtcMs + 24 * 60 * 60000 - 1);
    return [start, end];
  } else if (kind === "month") {
    const year = nowIst.getUTCFullYear();
    const month = nowIst.getUTCMonth();
    const startIstMonthUtcMs = Date.UTC(year, month, 1, 0, 0, 0) - IST_OFFSET_MIN * 60000;
    const nextMonthStartIstUtcMs = Date.UTC(year, month + 1, 1, 0, 0, 0) - IST_OFFSET_MIN * 60000;
    const start = new Date(startIstMonthUtcMs);
    const end = new Date(nextMonthStartIstUtcMs - 1);
    return [start, end];
  }
  throw new Error("unknown range kind");
}

exports.getOverviewStats = async (req, res) => {
  try {
    const [dayStart, dayEnd] = getIstRange("day");
    const [monthStart, monthEnd] = getIstRange("month");

    // helper to sum grandTotal or totalAmount
    const amountExpr = Sequelize.literal('COALESCE("grandTotal", "totalAmount", 0)');

    // Purchases (IN and not returns)
    const purchasesDay = await StockTransaction.sum(Sequelize.literal('COALESCE("grandTotal", "totalAmount", 0)'), {
      where: { type: 'IN', returnOf: null, createdAt: { [Op.gte]: dayStart, [Op.lte]: dayEnd } }
    }) || 0;

    const purchasesMonth = await StockTransaction.sum(amountExpr, {
      where: { type: 'IN', returnOf: null, createdAt: { [Op.gte]: monthStart, [Op.lte]: monthEnd } }
    }) || 0;

    // OUT (original issues)
    const outToday = await StockTransaction.sum(amountExpr, {
      where: { type: 'OUT', returnOf: null, createdAt: { [Op.gte]: dayStart, [Op.lte]: dayEnd } }
    }) || 0;

    const outMonth = await StockTransaction.sum(amountExpr, {
      where: { type: 'OUT', returnOf: null, createdAt: { [Op.gte]: monthStart, [Op.lte]: monthEnd } }
    }) || 0;

    // Returns (IN with returnOf != null)
    const returnsToday = await StockTransaction.sum(amountExpr, {
      where: { type: 'IN', returnOf: { [Op.ne]: null }, createdAt: { [Op.gte]: dayStart, [Op.lte]: dayEnd } }
    }) || 0;

    const returnsMonth = await StockTransaction.sum(amountExpr, {
      where: { type: 'IN', returnOf: { [Op.ne]: null }, createdAt: { [Op.gte]: monthStart, [Op.lte]: monthEnd } }
    }) || 0;

    const netOutToday = Math.max(0, outToday - returnsToday);
    const netOutMonth = Math.max(0, outMonth - returnsMonth);

    // Out of stock counts & optional list
    const baseWhere = { qty: { [Op.lte]: 0 }, isDeleted: false };
    const rawOutWhere = {
      ...baseWhere,
      [Op.or]: [{ isVegetable: false }, { isVegetable: { [Op.is]: null } }]
    };
    const vegOutWhere = { ...baseWhere, isVegetable: true };

    const rawOutCount = await RawProduct.count({ where: rawOutWhere }) || 0;
    const vegOutCount = await RawProduct.count({ where: vegOutWhere }) || 0;

    const wantList = String(req.query.list) === "true" || String(req.query.list) === "1";
    const listLimit = Math.max(1, Math.min(1000, parseInt(req.query.limit, 10) || 100));

    const rawOutList = wantList ? await RawProduct.findAll({
      where: rawOutWhere,
      attributes: ['id', 'name', 'unitCode', 'qty', 'unitPrice'],
      order: [['name', 'ASC']],
      limit: listLimit
    }) : undefined;

    const vegOutList = wantList ? await RawProduct.findAll({
      where: vegOutWhere,
      attributes: ['id', 'name', 'unitCode', 'qty', 'unitPrice'],
      order: [['name', 'ASC']],
      limit: listLimit
    }) : undefined;

    return res.json({
      ok: true,
      data: {
        purchases: { today: Number(purchasesDay) || 0, month: Number(purchasesMonth) || 0 },
        kitchenIssues: { today: Number(netOutToday) || 0, month: Number(netOutMonth) || 0 },
        raw: {
          out: { today: Number(outToday) || 0, month: Number(outMonth) || 0 },
          returns: { today: Number(returnsToday) || 0, month: Number(returnsMonth) || 0 }
        },
        outOfStock: {
          raw: { count: Number(rawOutCount) || 0, products: rawOutList },
          vegetables: { count: Number(vegOutCount) || 0, products: vegOutList }
        }
      }
    });
  } catch (err) {
    console.error("getOverviewStats error:", err);
    return res.status(500).json({ ok: false, message: err.message || "Internal server error" });
  }
};

/* ---------------------- printStockTransaction ---------------------- */

exports.printStockTransaction = async (req, res) => {
  try {
    const id = req.params.id;
    // reuse controller getStockTransaction logic to get full tx
    // Call internal function to fetch raw object (not the express handler)
    const fetchTx = async (id) => {
      const tx = await StockTransaction.findByPk(id, {
        include: [
          { model: Supplier, as: 'supplier', attributes: ['id', 'name', 'contact', 'phone'] },
          { model: StockOutCategory, as: 'stockOutCategory', attributes: ['id', 'name'] },
          { model: Users, as: 'createdByUser', attributes: ['id', 'name', 'email'], required: false }
        ]
      });
      if (!tx) return null;
      const items = await StockTransactionItem.findAll({
        where: { stockTransactionId: id },
        include: [{ model: RawProduct, as: 'product', attributes: ['id', 'name', 'unitCode', 'qty', 'unitPrice'] }]
      });
      const returns = await StockTransaction.findAll({ where: { returnOf: id }, order: [['createdAt', 'ASC']] });
      return { ...tx.toJSON(), items, returns };
    };

    const tx = await fetchTx(id);
    if (!tx) return res.status(404).send('Transaction not found');

    const pdfBuffer = await generateStockTransactionPDF(tx, { currencySymbol: '₹' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=stock-transaction-${tx.billNumber || tx.id}.pdf`);
    res.send(pdfBuffer);
  } catch (err) {
    console.error(err);
    res.status(500).send('Failed to generate PDF');
  }
};
