const cron = require("node-cron");
const { Op, Sequelize } = require("sequelize");

const OpeningStock = require("../../../models").OpeningStock;
const RawProduct = require("../../../models").RawProduct;
const User = require("../../../models").users;
const Location = require("../../../models").Location;


// ---------- Utility: IST time range ----------
function sameDayRangeIST() {
  const now = new Date();
  const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const start = new Date(ist.getFullYear(), ist.getMonth(), ist.getDate(), 0, 0, 0, 0);
  const end = new Date(ist.getFullYear(), ist.getMonth(), ist.getDate(), 23, 59, 59, 999);
  return [start, end];
}

// ---------- Create Daily Opening Stock ----------
async function createDailyOpeningStock() {
  console.log("📌 Daily Opening Stock Cron Started (IST):", new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }));

  const transaction = await OpeningStock.sequelize.transaction();
  try {
    const products = await RawProduct.findAll({
      where: { isActive: true, isDeleted: false },
      raw: true
    });

    const [dayStart, dayEnd] = sameDayRangeIST();

    for (const prod of products) {
      const exists = await OpeningStock.findOne({
        where: {
          productId: prod.id,
          createdAt: { [Op.between]: [dayStart, dayEnd] },
          isDeleted: false
        },
        transaction
      });

      if (exists) continue;

      const unitPrice = prod.unitPrice ?? prod.lastUnitPrice ?? 0;
      const istNow = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));

      await OpeningStock.create(
        {
          productId: prod.id,
          qty: prod.qty ?? 0,
          unitCode: prod.unitCode,
          unitPrice,
          createdBy: null,
          isVegetable: prod?.isVegetable,
          createdAt: istNow,
          updatedAt: istNow,
          isDeleted: false
        },
        { transaction }
      );

      console.log(`→ OpeningStock created for ${prod.name}`);
    }

    await transaction.commit();
    console.log("🎉 Daily Opening Stock Cron Completed Successfully");
  } catch (err) {
    await transaction.rollback();
    console.error("❌ Cron Error:", err);
  }
}

// ---------- Schedule Cron Job (runs 12:05 AM IST) ----------
cron.schedule(
  "5 0 * * *",
  () => {
    createDailyOpeningStock().catch((err) => console.error("Cron job failed:", err));
  },
  { timezone: "Asia/Kolkata" }
);

// ---------- Helper: get IST range for a date ----------
function getIstDayRange(dateStr) {
  const date = dateStr ? new Date(dateStr) : new Date();
  const ist = new Date(date.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const start = new Date(ist.setHours(0, 0, 0, 0));
  const end = new Date(ist.setHours(23, 59, 59, 999));
  return [start, end];
}

// ---------- API: Get Opening Stock List ----------
const getOpeningStockList = async (req, res) => {
  try {
    const { fromDate, toDate, search, isVegetable } = req.query;
    if (!fromDate || !toDate) {
      return res.status(400).json({ ok: false, error: "From & To dates are required" });
    }

    const [start] = getIstDayRange(fromDate);
    const [, end] = getIstDayRange(toDate);

    if (start > end) {
      return res.status(400).json({ ok: false, error: "fromDate must be <= toDate" });
    }

    const rawLimit = Number(req.query.limit ?? req.query.pageSize ?? 20);
    const limit = Math.min(1000, Math.max(1, Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 20));
    let skip = 0;
    if (req.query.skip !== undefined) {
      skip = Math.max(0, Number(req.query.skip) || 0);
    } else if (req.query.page !== undefined) {
      const pageNum = Math.max(1, Number(req.query.page) || 1);
      skip = (pageNum - 1) * limit;
    }

    const where = {
      createdAt: { [Op.between]: [start, end] },
      isDeleted: false,
    };

    if (isVegetable !== undefined) where.isVegetable = isVegetable;

    // 🔍 Filter by product name if search provided
    let productIds = null;
    if (search?.trim()) {
      const products = await RawProduct.findAll({
        where: {
          name: { [Op.iLike]: `%${search.trim()}%` },
          isDeleted: false
        },
        attributes: ["id"],
        raw: true
      });

      productIds = products.map((p) => p.id);
      if (productIds.length === 0) {
        const page = Math.floor(skip / limit) + 1;
        return res.json({ ok: true, count: 0, total: 0, page, limit, data: [] });
      }
      where.productId = { [Op.in]: productIds };
    }

    const total = await OpeningStock.count({ where });
    const list = await OpeningStock.findAll({
      where,
      include: [{ model: RawProduct, as: "product", attributes: ["id", "name", "unitCode", "qty"] }],
      order: [["createdAt", "DESC"]],
      offset: skip,
      limit,
    });

    const data = [];

    for (const item of list) {
      const productId = item.productId;

      const row = {
        id: item.id,
        date: item.createdAt,
        qty: item.qty,
        unitCode: item.unitCode,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
        productId,
        productName: item.product?.name || "",
        currentStock: item.product?.qty ?? 0,
        purchaseQty: 0,
        outQty: 0,
        returnCount: 0,
        transactions: [],
      };

      if (productId) {
        const txItems = await StockTransactionItem.findAll({
          where: { productId },
          include: [
            {
              model: StockTransaction,
              as: "stockTransaction",
              where: { createdAt: { [Op.between]: [start, end] } },
              attributes: ["id", "type", "supplierId", "stockOutCategoryId", "billNumber", "createdAt", "updatedAt", "returnOf", "totalAmount", "totalTax", "grandTotal"],
              include: [
                { model: Supplier, as: "supplier", attributes: ["id", "name"] },
                { model: StockOutCategory, as: "stockOutCategory", attributes: ["id", "name"] },
              ],
            },
          ],
        });

        for (const ti of txItems) {
          const tx = ti.stockTransaction;
          row.transactions.push({
            transactionItemId: ti.id,
            type: tx.type,
            date: tx.createdAt,
            qty: ti.qty,
            unitCode: ti.unitCode,
            unitPrice: ti.unitPrice,
            lineTotal: ti.lineTotal,
            supplierName: tx.supplier?.name || null,
            categoryName: tx.stockOutCategory?.name || null,
            billNumber: tx.billNumber || null,
            isReturn: Boolean(tx.returnOf),
            createdAt: tx.createdAt,
            updatedAt: tx.updatedAt,
          });

          if (tx.type === "IN") row.purchaseQty += Number(ti.qty || 0);
          if (tx.type === "OUT") row.outQty += Number(ti.qty || 0);
          if (tx.returnOf) row.returnCount += 1;
        }
      }

      data.push(row);
    }

    const page = Math.floor(skip / limit) + 1;
    return res.json({ ok: true, count: data.length, total, page, limit, data });
  } catch (err) {
    console.error("Opening stock list error:", err);
    return res.status(500).json({ ok: false, error: err.message });
  }
};

module.exports = { createDailyOpeningStock, getOpeningStockList };
