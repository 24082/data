const { Op, fn, col, literal, Sequelize } = require('sequelize');
const StockTransaction = require('../../../models').StockTransaction;
const StockTransactionItem = require('../../../models').StockTransactionItem;
const Supplier = require('../../../models').Supplier;
const StockOutCategory = require('../../../models').StockOutCategory;
const Users = require('../../../models').Users;
const RawProduct = require('../../../models').RawProduct;


function validateUUID(id, fieldName) {
  if (!id) return null;
  const uuidRegex = /^[0-9a-fA-F-]{36}$/;
  if (!uuidRegex.test(id)) throw new Error(`Invalid ${fieldName}: ${id}`);
  return id;
}

function validateDate(dateStr, fieldName, asEndOfDay = false) {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) {
    throw new Error(`Invalid ${fieldName}: ${dateStr}`);
  }
  if (asEndOfDay) date.setHours(23, 59, 59, 999);
  else date.setHours(0, 0, 0, 0);
  return date;
}

async function getStockHistory(req, res) {
  try {
    const limit = Math.min(Number(req.query.limit || 100), 1000);
    const skip = Number(req.query.skip || 0);

    if (isNaN(limit) || limit < 1) {
      return res.status(400).json({
        error: 'Invalid limit parameter',
        message: 'Limit must be a positive number'
      });
    }

    if (isNaN(skip) || skip < 0) {
      return res.status(400).json({
        error: 'Invalid skip parameter',
        message: 'Skip must be a non-negative number'
      });
    }

    let supplierId = null;
    let productId = null;
    let fromDate = null;
    let toDate = null;

    try {
      supplierId = validateUUID(req.query.supplierId, 'supplierId');
      productId = validateUUID(req.query.productId, 'productId');
      fromDate = validateDate(req.query.from, 'from date');
      toDate = validateDate(req.query.to, 'to date', true);
    } catch (validationError) {
      return res.status(400).json({
        error: 'Validation error',
        message: validationError.message
      });
    }

    if (fromDate && toDate && fromDate > toDate) {
      return res.status(400).json({
        error: 'Invalid date range',
        message: 'From date must be before or equal to To date'
      });
    }

    const isVegetable =
      typeof req?.query?.isVegetable !== 'undefined'
        ? req.query.isVegetable === 'true'
        : false;

    const where = {};
    const whereTx = { type: 'IN', returnOf: { [Op.is]: null } };

    if (supplierId) whereTx.supplierId = supplierId;
    if (fromDate) whereTx.createdAt = { [Op.gte]: fromDate };
    if (toDate) {
      whereTx.createdAt = { ...(whereTx.createdAt || {}), [Op.lte]: toDate };
    }
    if (productId) where.productId = productId;

    const include = [
      {
        model: StockTransaction,
        as: 'StockTransaction',
        where: whereTx,
        required: true,
        include: [
          {
            model: Supplier,
            as: 'Supplier',
            attributes: ['id', 'name', 'contactNumber']
          }
        ]
      },
      {
        model: RawProduct,
        as: 'RawProduct',
        attributes: ['id', 'name', 'unitCode', 'unitPrice', 'isVegetable'],
        where: typeof isVegetable === 'boolean' ? { isVegetable } : undefined
      }
    ];

    // Grouping logic
    const group = ['RawProduct.id', 'StockTransaction.Supplier.id'];
    const attributes = [
      [fn('SUM', col('StockTransactionItems.qty')), 'totalQty'],
      [fn('SUM', col('StockTransactionItems.lineGrandTotal')), 'totalAmount'],
      [fn('COUNT', fn('DISTINCT', col('StockTransaction.id'))), 'purchaseTxnCount'],
      [
        literal(
          'CASE WHEN SUM("StockTransactionItems"."qty") = 0 THEN 0 ELSE SUM("StockTransactionItems"."lineGrandTotal") / SUM("StockTransactionItems"."qty") END'
        ),
        'avgPrice'
      ]
    ];

    const data = await StockTransactionItem.findAll({
      where,
      include,
      attributes,
      group,
      limit,
      offset: skip,
      order: [[{ model: RawProduct, as: 'RawProduct' }, 'name', 'ASC']],
      subQuery: false
    });

    // Count query
    const countResult = await StockTransactionItem.findAll({
      where,
      include,
      attributes: [[fn('COUNT', literal('DISTINCT "RawProduct"."id"')), 'total']]
    });

    const total =
      countResult.length > 0 ? Number(countResult[0].dataValues.total) : 0;

    return res.json({
      success: true,
      data,
      pagination: {
        limit,
        skip,
        total,
        hasMore: skip + data.length < total
      }
    });
  } catch (err) {
    console.error('Stock history error:', err);

    const errorResponse = {
      success: false,
      error: 'Internal server error'
    };

    if (process.env.NODE_ENV === 'development') {
      errorResponse.details = err.message;
      errorResponse.stack = err.stack;
    }

    return res.status(500).json(errorResponse);
  }
}

module.exports = { getStockHistory };
