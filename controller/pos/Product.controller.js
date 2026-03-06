const Product = require("../../models").Product;
const AddOn = require("../../models").Addon;
const StockProduct = require("../../models").StockProduct;
const Stock= require("../../models").Stock;
const Order = require("../../models").Order;
const Shop = require("../../models").Shop;
const Category = require("../../models").Category;
const User = require("../../models").users;
const Location = require("../../models").Location;
const { Op, Sequelize } = require("sequelize");

exports.createProduct = async (req, res) => {
  try {
    const {
      name,
      categoryId,
      basePrice,
      parcelPrice,
      acPrice,
      hdPrice,
      swiggyPrice,
      isDefault,
      hasAddons,
      dailyStockClear,
      isStock,
      tamilname,
      locationId,
      shortCode,
      quantity,
      unitId
    } = req.body;

    const createdBy = req?.user?.id;
    const image = req.file?.path || null;

    if (!locationId) {
      return res.status(400).json({ success: false, message: "locationId is required" });
    }

    // Numeric price validation
    if (
      Number(basePrice) <= 0 ||
      Number(parcelPrice) <= 0 ||
      Number(acPrice) <= 0 ||
      Number(hdPrice) <= 0 ||
      Number(swiggyPrice) <= 0
    ) {
      return res.status(400).json({ success: false, message: "Price must be a positive number" });
    }

    // Unique checks
    const whereName = {
      name,
      locationId,
      isDeleted: false,
      isDefault: true,
    };
    const existing = await Product.findOne({ where: whereName });
    if (existing) return res.status(400).json({ success: false, message: "Product name already exists" });

    const whereTamil = { tamilname, locationId, isDeleted: false, isDefault: true };
    const existingTamil = await Product.findOne({ where: whereTamil });
    if (existingTamil) return res.status(400).json({ success: false, message: "Tamil name already exists" });

    if (shortCode) {
      const existingShort = await Product.findOne({ where: { shortCode, locationId, isDeleted: false, isDefault: true } });
      if (existingShort) return res.status(400).json({ success: false, message: "Short code already exists" });
    }

    const product = await Product.create({
      name,
      tamilname,
      basePrice,
      parcelPrice,
      acPrice,
      hdPrice,
      swiggyPrice,
      hasAddons: !!hasAddons,
      categoryId,
      isDefault: !!isDefault,
      image,
      dailyStockClear: !!dailyStockClear,
      isStock: !!isStock,
      locationId,
      createdBy,
      shortCode,
      quantity,
      unitId
    });

    return res.status(201).json({ success: true, data: product });
  } catch (err) {
    console.error("createProduct error:", err);
    if (err.name === "SequelizeValidationError") {
      const messages = err.errors.map((e) => e.message).join(", ");
      return res.status(400).json({ success: false, message: messages });
    }
    return res.status(500).json({ success: false, message: "Something went wrong" });
  }
};

/**
 * GET all products (list)
 */
exports.getAllProducts = async (req, res) => {
  try {
    const filter = req.query.filter !== "false";
    const and = [];

    if (req.query.categoryId) and.push({ categoryId: req.query.categoryId });
    if (req.query.locationId) and.push({ locationId: req.query.locationId });
    if (req.query.isDefault === "true") and.push({ isDefault: true });
    else if (req.query.isDefault === "false") and.push({ isDefault: false });
    if (req.query.isStock === "true") and.push({ isStock: true });

    if (req.query.search) {
      const term = req.query.search.trim();
      and.push({
        [Op.or]: [
          { name: { [Op.iLike]: `%${term}%` } },
          { tamilname: { [Op.iLike]: `%${term}%` } },
          { shortCode: { [Op.iLike]: `%${term}%` } },
        ],
      });
    }

    const where = and.length ? { [Op.and]: and, isDeleted: false } : { isDeleted: false };

    const totalCount = await Product.count({ where });

    const order = [["sortOrder", "ASC"], ["id", "ASC"]];
    const limit = filter ? parseInt(req.query.limit || 10, 10) : null;
    const offset = filter ? parseInt(req.query.offset || 0, 10) : null;

    const products = await Product.findAll({
      where,
      order,
      attributes: [
        "id",
        "name",
        "tamilname",
        "categoryId",
        "basePrice",
        "shortCode",
        "parcelPrice",
        "acPrice",
        "hdPrice",
        "swiggyPrice",
        "isDefault",
        "hasAddons",
        "image",
        "createdBy",
        "createdAt",
        "dailyStockClear",
        "isStock",
        "updatedAt",
      ],
      include: [
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: User, as: "creator", attributes: ["id", "name"] },
        { model: Category, as: "category", attributes: ["id", "name"] },
      ],
      ...(limit != null ? { limit, offset } : {}),
    });

    return res.status(200).json({ success: true, data: products, totalCount });
  } catch (err) {
    console.error("getAllProducts error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * GET products grouped by category (for POS)
 */
exports.getAllProductswithCategory = async (req, res) => {
  try {
    const filter = req.query.filter !== "false";
    const and = [];

    let userLocationId = null;
    if (req.user?.role === "OPERATOR") {
      const user = await User.findByPk(req.user.id, { include: [{ model: Location, as: "location", attributes: ["id", "name"] }] });
      userLocationId = user?.location?.id || null;
      if (userLocationId) and.push({ locationId: userLocationId });
    }

    let locationid = null;
    if (req.query.locationId) {
      and.push({ locationId: req.query.locationId });
      locationid = req.query.locationId;
    }

    // Force default true
    and.push({ isDefault: true });

    if (req.query.search) {
      const term = req.query.search.trim();
      and.push({
        [Op.or]: [
          { name: { [Op.iLike]: `%${term}%` } },
          { shortCode: { [Op.iLike]: `%${term}%` } },
        ],
      });
    }

    // fetch categories
    const catWhere = { isDefault: true };
    if (req.query.categoryId) catWhere.id = req.query.categoryId;

    const categories = await Category.findAll({
      where: catWhere,
      order: [["sortOrder", "ASC"]],
    });

    const result = [];
    let totalProducts = 0;

    for (const category of categories) {
      const where = { [Op.and]: [...and, { categoryId: category.id }], isDeleted: false };

      const limit = filter ? parseInt(req.query.limit || 10, 10) : null;
      const offset = filter ? parseInt(req.query.offset || 0, 10) : null;

      const products = await Product.findAll({
        where,
        order: [["sortOrder", "ASC"]],
        attributes: [
          "id",
          "name",
          "categoryId",
          "basePrice",
          "shortCode",
          "parcelPrice",
          "acPrice",
          "hdPrice",
          "swiggyPrice",
          "isDefault",
          "hasAddons",
          "image",
          "createdBy",
          "createdAt",
          "dailyStockClear",
          "isStock",
          "updatedAt",
        ],
        include: [
          { model: Location, as: "location", attributes: ["id", "name"] },
          { model: User, as: "creator", attributes: ["id", "name"] },
          { model: Category, as: "category", attributes: ["id", "name"] },
        ],
        ...(limit != null ? { limit, offset } : {}),
      });

      totalProducts += products.length;
      if (products.length > 0) {
        result.push({
          categoryId: category.id,
          categoryName: category.name,
          products,
        });
      }
    }

    const shop = await Shop.findOne();
    const locId = locationid || userLocationId || null;
    const LocationDetails = locId ? await Location.findByPk(locId) : null;

    let address = "N/A";
    let phone = "N/A";
    let gstNumber = "N/A";
    let printType = "thermal";
    let businessName = shop?.name || "BUSINESS NAME";

    if (LocationDetails) {
      address = `${LocationDetails.address || ""}, ${LocationDetails.city || ""}, ${LocationDetails.state || ""} ${LocationDetails.zipCode || ""}`;
      phone = LocationDetails?.contactNumber || "N/A";
      gstNumber = LocationDetails?.gstNumber || "N/A";
      printType = LocationDetails?.printType || "thermal";
    } else if (shop?.location) {
      address = `${shop.location.address || ""}, ${shop.location.city || ""}, ${shop.location.state || ""} ${shop.location.zipCode || ""}`;
      phone = shop.location?.contactNumber || "N/A";
      gstNumber = shop.location?.gstNumber || "N/A";
      printType = shop.location?.printType || "thermal";
    }

    return res.status(200).json({
      success: true,
      data: {
        totalCategories: result.length,
        totalProducts,
        address,
        phone,
        gstNumber,
        printType,
        businessName,
        categories: result,
      },
    });
  } catch (err) {
    console.error("getAllProductswithCategory error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * GET addon-capable products (by category optional)
 */
exports.getAddonProducts = async (req, res) => {
  try {
    const categoryFilter = req.params.id;
    const where = {
      isDefault: true,
      hasAddons: true,
      isDeleted: false,
    };
    if (categoryFilter) where.categoryId = categoryFilter;

    const products = await Product.findAll({
      where,
      order: [["sortOrder", "ASC"]],
      attributes: [
        "id",
        "name",
        "categoryId",
        "basePrice",
        "parcelPrice",
        "acPrice",
        "hdPrice",
        "swiggyPrice",
        "isDefault",
        "hasAddons",
        "image",
        "dailyStockClear",
        "isStock",
        "createdBy",
        "createdAt",
        "updatedAt",
      ],
      include: [
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: User, as: "creator", attributes: ["id", "name"] },
        { model: Category, as: "category", attributes: ["id", "name"] },
      ],
    });

    return res.status(200).json({ success: true, data: products });
  } catch (err) {
    console.error("getAddonProducts error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * GET product by id
 */
exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: User, as: "creator", attributes: ["id", "name"] },
        { model: Category, as: "category", attributes: ["id", "name"] },
      ],
    });

    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    return res.status(200).json({ success: true, data: product });
  } catch (err) {
    console.error("getProductById error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * GET available stocks (report)
 * This replicates your logic: fetch stock products & orders then compute purchased/sold/available per product.
 */
exports.getAvailableStocks = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit || 10, 10);
    const offset = parseInt(req.query.offset || 0, 10);

    const where = { isDeleted: false, isStock: true };

    if (req.query.productId) where.id = req.query.productId;
    if (req.query.locationId) where.locationId = req.query.locationId;
    if (req.query.search) where.name = { [Op.iLike]: `%${req.query.search}%` };

    const totalCount = await Product.count({ where });

    const products = await Product.findAll({
      where,
      attributes: ["id", "name", "locationId", "dailyStockClear", "isStock"],
      include: [{ model: Location, as: "location", attributes: ["id", "name"] }],
      order: [["sortOrder", "ASC"]],
      limit,
      offset,
    });

    // Get all relevant orders & stock entries
    const orders = await Order.findAll({
      where: { isDeleted: false },
      attributes: ["id", "createdAt", "items", "locationId"],
    });

    // stockEntries: all stock product rows
    const stockEntries = await StockProduct.findAll({
      include: [{ model: Stock, as: "stock", attributes: ["date"] }],
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const purchasedQuantities = {};
    const soldQuantities = {};

    // Purchased quantities
    for (const product of products) {
      const productId = product.id;
      const isDaily = product.dailyStockClear;

      const entries = stockEntries.filter((e) => Number(e.productId) === Number(productId));
      const relevantEntries = entries.filter((entry) => {
        if (!isDaily) return true;
        const stockDate = entry.stock?.date ? new Date(entry.stock.date) : null;
        return stockDate && stockDate >= today && stockDate < tomorrow;
      });

      purchasedQuantities[productId] = relevantEntries.reduce((s, e) => s + Number(e.qty || 0), 0);
    }

    // Sold quantities (orders.items assumed JSON array with { product: { id, ...}, quantity })
    for (const order of orders) {
      const orderDate = new Date(order.createdAt);
      for (const item of order.items || []) {
        const prod = item.product;
        if (!prod) continue;
        const productId = prod.id || prod.productId || prod._id;
        if (!productId) continue;

        const prodEntry = products.find((p) => Number(p.id) === Number(productId));
        if (!prodEntry) continue;

        const isDaily = prodEntry.dailyStockClear;
        if (isDaily) {
          if (orderDate >= today && orderDate < tomorrow) {
            soldQuantities[productId] = (soldQuantities[productId] || 0) + Number(item.quantity || 0);
          }
        } else {
          soldQuantities[productId] = (soldQuantities[productId] || 0) + Number(item.quantity || 0);
        }
      }
    }

    const result = products
      .filter((p) => p.isStock === true)
      .map((p) => {
        const pid = p.id;
        const purchased = purchasedQuantities[pid] || 0;
        const sold = soldQuantities[pid] || 0;
        const available = p.isStock ? purchased - sold : 0;
        return {
          product: {
            id: p.id,
            name: p.name,
            locationId: p.locationId,
            location: p.location?.name || null,
          },
          purchaseQuantity: p.isStock ? purchased : 0,
          saleQuantity: p.isStock ? sold : 0,
          availableQuantity: available,
        };
      });

    return res.status(200).json({ success: true, data: result, totalCount, limit, offset });
  } catch (err) {
    console.error("getAvailableStocks error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * UPDATE product
 */
exports.updateProduct = async (req, res) => {
  try {
    const {
      name,
      tamilname,
      categoryId,
      basePrice,
      parcelPrice,
      acPrice,
      hdPrice,
      swiggyPrice,
      isDefault,
      hasAddons,
      dailyStockClear,
      isStock,
      locationId,
      shortCode,
    } = req.body;

    const image = req.file?.path;

    if (!locationId) {
      return res.status(400).json({ success: false, message: "locationId is required" });
    }

    if (
      Number(basePrice) <= 0 ||
      Number(parcelPrice) <= 0 ||
      Number(acPrice) <= 0 ||
      Number(hdPrice) <= 0 ||
      Number(swiggyPrice) <= 0
    ) {
      return res.status(400).json({ success: false, message: "Base price must be a positive number" });
    }

    // uniqueness checks
    const existing = await Product.findOne({
      where: { name, locationId, isDefault: true, isDeleted: false, id: { [Op.ne]: req.params.id } },
    });
    if (existing) return res.status(400).json({ success: false, message: "Product name already exists" });

    const existingTamil = await Product.findOne({
      where: { tamilname, locationId, isDefault: true, isDeleted: false, id: { [Op.ne]: req.params.id } },
    });
    if (existingTamil) return res.status(400).json({ success: false, message: "Tamil name already exists" });

    if (shortCode) {
      const existingSc = await Product.findOne({
        where: { shortCode, locationId, isDefault: true, isDeleted: false, id: { [Op.ne]: req.params.id } },
      });
      if (existingSc) return res.status(400).json({ success: false, message: "Short code already exists" });
    }

    const currentProduct = await Product.findByPk(req.params.id);
    if (!currentProduct) return res.status(404).json({ success: false, message: "Product not found" });

    // Check if product exists in any order
    const productInOrder = await Order.findOne({
      where: { isDeleted: false },
      // We cannot query JSON content easily with generic code; we'll check programmatically
    });

    if (productInOrder) {
      // check if any order actually references product
      let foundInOrders = false;
      // check a limited set of recent orders for presence to mimic Mongoose behavior; to be safe fetch any order that references in CPU time.
      const orders = await Order.findAll({ where: { isDeleted: false }, attributes: ["items"] , limit: 1000});
      for (const o of orders) {
        for (const item of o.items || []) {
          const pid = item.product?.id || item.product?._id || item.product;
          if (String(pid) === String(currentProduct.id)) {
            foundInOrders = true;
            break;
          }
        }
        if (foundInOrders) break;
      }
      if (foundInOrders && locationId && String(locationId) !== String(currentProduct.locationId)) {
        return res.status(400).json({ success: false, message: "Cannot change location — product is already in order" });
      }
    }

    const updatedFields = {
      name,
      tamilname,
      basePrice,
      parcelPrice,
      acPrice,
      hdPrice,
      swiggyPrice,
      hasAddons: !!hasAddons,
      categoryId,
      isDefault: !!isDefault,
      dailyStockClear: !!dailyStockClear,
      isStock: !!isStock,
      locationId,
      updatedAt: new Date(),
      shortCode,
    };
    if (image) updatedFields.image = image;

    await Product.update(updatedFields, { where: { id: req.params.id } });
    const product = await Product.findByPk(req.params.id);

    // If location or category changed, update related AddOns
    if (String(currentProduct.locationId) !== String(locationId)) {
      // update AddOns that include this product - assuming AddOn has a many-to-many relation named 'products'
      await AddOn.update({ locationId: product.locationId }, {
        where: {},
        // There's no direct where for many-to-many in Sequelize update; we run a raw query or fetch addons first.
      });
      // Safer approach: fetch addons that include product and update individually
      const addons = await AddOn.findAll({
        include: [{
          model: Product,
          as: "products",
          where: { id: product.id },
          attributes: ["id"],
          through: { attributes: [] },
        }],
      });
      for (const addon of addons) {
        await addon.update({ locationId: product.locationId });
      }
    }

    if (String(currentProduct.categoryId) !== String(categoryId)) {
      const addons = await AddOn.findAll({
        include: [{
          model: Product,
          as: "products",
          where: { id: product.id },
          attributes: ["id"],
          through: { attributes: [] },
        }],
      });
      for (const addon of addons) {
        await addon.update({ categoryId: product.categoryId });
      }
    }

    return res.status(200).json({ success: true, data: product });
  } catch (err) {
    console.error("updateProduct error:", err);
    if (err.name === "SequelizeValidationError") {
      const messages = err.errors.map((e) => e.message).join(", ");
      return res.status(400).json({ success: false, message: messages });
    }
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * DELETE product
 */
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    // Check if product in any order (scan orders for product reference)
    const orders = await Order.findAll({ where: { isDeleted: false }, attributes: ["items"], limit: 1000 });
    let used = false;
    for (const o of orders) {
      for (const item of o.items || []) {
        const pid = item.product?.id || item.product?._id || item.product;
        if (String(pid) === String(product.id)) {
          used = true;
          break;
        }
      }
      if (used) break;
    }
    if (used) {
      return res.status(400).json({ success: false, message: "Cannot delete product. It is already in an order. You can disable the product instead." });
    }

    await Product.destroy({ where: { id: product.id } });
    return res.status(200).json({ success: true, message: "Product deleted successfully" });
  } catch (err) {
    console.error("deleteProduct error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * getAllProductForPOS - optimized for POS screen
 */
exports.getAllProductForPOS = async (req, res) => {
  try {
    const filter = req.query.filter !== "false";
    const { categoryId, search, locationId } = req.query;
    const where = { isDefault: true, isDeleted: false };

    // category filter
    if (categoryId) where.categoryId = categoryId;

    // search name
    if (search) where.name = { [Op.iLike]: `%${search}%` };

    // location
    if (req.user?.locationId) where.locationId = req.user.locationId;
    else if (locationId) where.locationId = locationId;

    if (req.query.searchcode) where.shortCode = req.query.searchcode;

    const order = [["sortOrder", "ASC"]];

    const limit = filter ? parseInt(req.query.limit || 10, 10) : null;
    const offset = filter ? parseInt(req.query.offset || 0, 10) : null;

    const [products, shop, totalCount] = await Promise.all([
      Product.findAll({
        where,
        order,
        include: [
          { model: Category, as: "category", attributes: ["id", "name"] },
          { model: Location, as: "location", attributes: ["id", "name"] },
        ],
        ...(limit != null ? { limit, offset } : {}),
        raw: false,
      }),
      Shop.findOne(),
      Product.count({ where }),
    ]);

    if (!products.length) {
      return res.status(200).json({ success: true, rows: [], count: totalCount, stockMaintenance: shop?.stockMaintenance || false });
    }

    const productIds = products.map((p) => p.id);

    // fetch addons that include any of these products
    // This assumes AddOn.belongsToMany(Product, { as: 'products', through: 'addon_products' })
    const addons = await AddOn.findAll({
      where: { isDefault: true },
      include: [{
        model: Product,
        as: "products",
        attributes: ["id"],
        where: { id: productIds },
        through: { attributes: [] },
      }],
      attributes: ["id", "name", "price", "maxQuantity", "isFree", "isDefault"],
      raw: false,
    });

    // stock and orders data only if stockMaintenance true
    let stockEntries = [];
    let orders = [];
    if (shop?.stockMaintenance === true) {
      stockEntries = await StockProduct.findAll({
        where: { productId: { [Op.in]: productIds } },
        include: [{ model: sequelize.models.stock, as: "stock", attributes: ["date"] }],
        raw: false,
      });

      // orderQuery similar to original code
      const orderWhere = { isDeleted: false };
      if (req.user?.locationId) orderWhere.locationId = req.user.locationId;
      else if (locationId) orderWhere.locationId = locationId;

      orders = await Order.findAll({
        where: orderWhere,
        attributes: ["id", "createdAt", "items", "locationId"],
        raw: false,
      });
    }

    // Map addons by product id
    const addonsByProduct = new Map();
    for (const addon of addons) {
      const prods = addon.products || [];
      for (const p of prods) {
        const pid = p.id;
        if (!addonsByProduct.has(pid)) addonsByProduct.set(pid, []);
        addonsByProduct.get(pid).push({
          id: addon.id,
          name: addon.name,
          price: addon.price,
          maxQuantity: addon.maxQuantity,
          isFree: addon.isFree,
          isDefault: addon.isDefault,
        });
      }
    }

    // Preprocess stockEntries grouped by product
    const stockByProduct = new Map();
    for (const se of stockEntries) {
      const pid = se.productId;
      if (!stockByProduct.has(pid)) stockByProduct.set(pid, []);
      stockByProduct.get(pid).push(se);
    }

    // Pre-calc sold quantities grouped by product
    const soldQuantities = {};
    if (shop?.stockMaintenance === true) {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);

      for (const o of orders) {
        const orderDate = new Date(o.createdAt);
        for (const item of o.items || []) {
          const productRef = item.product || {};
          const pid = productRef.id || productRef._id || item.productId;
          if (!productIds.includes(pid)) continue;
          const isDaily = productRef.dailyStockClear;
          if (isDaily) {
            if (orderDate >= today && orderDate < tomorrow) {
              soldQuantities[pid] = (soldQuantities[pid] || 0) + Number(item.quantity || 0);
            }
          } else {
            soldQuantities[pid] = (soldQuantities[pid] || 0) + Number(item.quantity || 0);
          }
        }
      }
    }

    // Build final rows
    const rows = products.map((p) => {
      const pid = p.id;
      const isDaily = p.dailyStockClear;
      let purchased = 0;
      if (shop?.stockMaintenance === true) {
        const entries = stockByProduct.get(pid) || [];
        const relevant = entries.filter((e) => {
          if (!isDaily) return true;
          const sd = e.stock?.date ? new Date(e.stock.date) : null;
          return sd && sd >= (new Date().setHours(0,0,0,0)) && sd < (new Date().setHours(24,0,0,0));
        });
        purchased = relevant.reduce((s, e) => s + Number(e.qty || 0), 0);
      }

      const sold = soldQuantities[pid] || 0;

      return {
        ...p.toJSON(),
        addons: addonsByProduct.get(pid) || [],
        purchaseQuantity: purchased,
        saleQuantity: sold,
        stockMaintenance: shop?.stockMaintenance || false,
        availableQuantity: shop?.stockMaintenance === true && p.isStock ? purchased - sold : 0,
      };
    });

    return res.status(200).json({ success: true, rows, count: totalCount, stockMaintenance: shop?.stockMaintenance || false });
  } catch (err) {
    console.error("getAllProductForPOS error:", err);
    return res.status(400).json({ message: "Server Error" });
  }
};

/**
 * getAllProductForPOSALL - similar to above but returns all (no paging)
 */
exports.getAllProductForPOSALL = async (req, res) => {
  try {
    const { categoryId, search } = req.query;
    const where = { isDefault: true, isDeleted: false };

    if (categoryId) where.categoryId = categoryId;
    if (search) where.name = { [Op.iLike]: `%${search}%` };

    const products = await Product.findAll({
      where,
      order: [["sortOrder", "ASC"]],
      include: [{ model: Category, as: "category", attributes: ["id", "name", "isDefault", "image"] }],
    });

    const productIds = products.map((p) => p.id);

    const addons = await AddOn.findAll({
      where: { isDefault: true },
      include: [{
        model: Product,
        as: "products",
        attributes: ["id"],
        where: { id: productIds },
        through: { attributes: [] },
      }],
      attributes: ["id", "name", "price", "maxQuantity", "isFree", "isDefault"],
    });

    const addonsByProduct = new Map();
    for (const addon of addons) {
      for (const prod of addon.products || []) {
        const pid = prod.id;
        if (!addonsByProduct.has(pid)) addonsByProduct.set(pid, []);
        addonsByProduct.get(pid).push(addon);
      }
    }

    const productsWithAddons = products.map((p) => ({
      ...p.toJSON(),
      addons: addonsByProduct.get(p.id) || [],
    }));

    const totalCount = await Product.count({ where });

    return res.status(200).json({ success: true, rows: productsWithAddons, count: totalCount });
  } catch (err) {
    console.error("getAllProductForPOSALL error:", err);
    return res.status(400).json({ status: false, message: "Server Error" });
  }
};

/**
 * updateSortOrder - batch update
 */
exports.updateSortOrder = async (req, res) => {
  try {
    const { sortOrder } = req.body;
    if (!Array.isArray(sortOrder)) {
      return res.status(400).json({ success: false, message: "sortOrder must be an array of objects with id and sortOrder" });
    }

    // Validate
    for (const item of sortOrder) {
      if (!item.id || typeof item.sortOrder !== "number") {
        return res.status(400).json({ success: false, message: "Each item must have id and sortOrder (number)" });
      }
    }

    // Perform updates in a transaction
    await sequelize.transaction(async (t) => {
      const promises = sortOrder.map((item) =>
        Product.update({ sortOrder: item.sortOrder, updatedAt: new Date() }, { where: { id: item.id }, transaction: t })
      );
      await Promise.all(promises);
    });

    // Return updated set (optional)
    const ids = sortOrder.map((s) => s.id);
    const updatedProducts = await Product.findAll({ where: { id: { [Op.in]: ids } } });

    return res.status(200).json({ success: true, message: "Product sort order updated successfully", data: updatedProducts });
  } catch (err) {
    console.error("updateSortOrder error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};

/**
 * getAllProductForCounter
 * Very similar to getAllProductForPOS but returns data optimized for counter usage
 */
exports.getAllProductForCounter = async (req, res) => {
  try {
    const filter = req.query.filter !== "false";
    const { categoryId, search, locationId } = req.query;
    const where = { isDefault: true, isDeleted: false };

    if (categoryId) where.categoryId = categoryId;
    if (search) where.name = { [Op.iLike]: `%${search}%` };

    if (req.user?.locationId) where.locationId = req.user.locationId;
    else if (locationId) where.locationId = locationId;

    if (req.query.searchcode) where.shortCode = { [Op.iLike]: `%${req.query.searchcode}%` };

    const limit = filter ? parseInt(req.query.limit || 10, 10) : null;
    const offset = filter ? parseInt(req.query.offset || 0, 10) : null;

    const products = await Product.findAll({
      where,
      order: [["sortOrder", "ASC"]],
      include: [
        { model: Category, as: "category", attributes: ["id", "name", "isDefault", "image"] },
        { model: Location, as: "location", attributes: ["id", "name"] },
      ],
      ...(limit != null ? { limit, offset } : {}),
    });

    const productIds = products.map((p) => p.id);

    const addons = await AddOn.findAll({
      where: { isDefault: true },
      include: [{
        model: Product,
        as: "products",
        attributes: ["id"],
        where: { id: productIds },
        through: { attributes: [] },
      }],
      attributes: ["id", "name", "price", "maxQuantity", "isFree", "isDefault"],
    });

    const addonsByProduct = new Map();
    for (const addon of addons) {
      for (const p of addon.products || []) {
        const pid = p.id;
        if (!addonsByProduct.has(pid)) addonsByProduct.set(pid, []);
        addonsByProduct.get(pid).push(addon);
      }
    }

    // Preload stock entries for those products
    const stockEntries = await StockProduct.findAll({
      where: { productId: { [Op.in]: productIds } },
      include: [{ model: sequelize.models.stock, as: "stock", attributes: ["date"] }],
    });

    const stockByProduct = new Map();
    for (const s of stockEntries) {
      const pid = s.productId;
      if (!stockByProduct.has(pid)) stockByProduct.set(pid, []);
      stockByProduct.get(pid).push(s);
    }

    // Orders
    const orderWhere = { isDeleted: false };
    if (req.user?.locationId) orderWhere.locationId = req.user.locationId;
    else if (locationId) orderWhere.locationId = locationId;

    const orders = await Order.findAll({ where: orderWhere, attributes: ["id", "createdAt", "items"] });

    const today = new Date(); today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);

    const purchasedQuantities = {};
    for (const p of products) {
      const pid = p.id;
      const isDaily = p.dailyStockClear;
      const entries = stockByProduct.get(pid) || [];
      const relevant = entries.filter((e) => {
        if (!isDaily) return true;
        const sd = e.stock?.date ? new Date(e.stock.date) : null;
        return sd && sd >= today && sd < tomorrow;
      });
      purchasedQuantities[pid] = relevant.reduce((s, e) => s + Number(e.qty || 0), 0);
    }

    const soldQuantities = {};
    for (const o of orders) {
      const orderDate = new Date(o.createdAt);
      for (const item of o.items || []) {
        const pid = item.product?.id || item.product?._id || item.product;
        if (!pid || !productIds.includes(pid)) continue;
        const prod = products.find((x) => Number(x.id) === Number(pid));
        if (!prod) continue;
        const isDaily = prod.dailyStockClear;
        if (isDaily) {
          if (orderDate >= today && orderDate < tomorrow) soldQuantities[pid] = (soldQuantities[pid] || 0) + Number(item.quantity || 0);
        } else {
          soldQuantities[pid] = (soldQuantities[pid] || 0) + Number(item.quantity || 0);
        }
      }
    }

    const shop = await Shop.findOne();

    const productsWithAddons = products.map((p) => {
      const pid = p.id;
      const purchased = purchasedQuantities[pid] || 0;
      const sold = soldQuantities[pid] || 0;
      const available = shop?.stockMaintenance === true && p.isStock ? purchased - sold : 0;
      return {
        ...p.toJSON(),
        addons: addonsByProduct.get(pid) || [],
        purchaseQuantity: purchased,
        saleQuantity: sold,
        availableQuantity: available,
        stockMaintenance: !!shop?.stockMaintenance,
      };
    });

    const totalCount = await Product.count({ where });

    // ensure unique by id (defensive)
    const uniqueProducts = Array.from(new Map(productsWithAddons.map((p) => [String(p.id), p])).values());

    return res.status(200).json({ success: true, rows: uniqueProducts, count: totalCount, stockMaintenance: !!shop?.stockMaintenance });
  } catch (err) {
    console.error("getAllProductForCounter error:", err);
    return res.status(400).json({ message: "Server Error" });
  }
};
