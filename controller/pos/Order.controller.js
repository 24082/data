const Order = require("../../models").Order;
const Payment = require("../../models").Payment;
const Shop = require("../../models").Shop;
const Table = require("../../models").Table;
const User = require("../../models").users;
const Waiter = require("../../models").Waiter;
const Product = require("../../models").Product;
const Location = require("../../models").Location;
const TaxAndCharge = require("../../models").TaxAndCharge;


exports.generateOrder = async (req, res) => {
  try {
    const { items, subtotal, tax, total, operator, notes } = req.body;

    // You can generate a unique order number
    const orderNumber = `ORD-${Date.now()}`;

    // Create a new order record
    const newOrder = await Order.create({
      items,       // JSON or JSONB field in your Sequelize model
      subtotal,
      tax,
      total,
      operator,    // should match your model’s foreign key (e.g., operatorId)
      notes,
      orderNumber,
      createdAt: new Date(),
    });

    res.status(201).json({
      success: true,
      data: newOrder,
    });
  } catch (error) {
    console.error("generateOrder error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};


exports.getAllOrders = async (req, res) => {
  try {
    const limitParam = req.query.limit;
    const offsetParam = req.query.offset;
    const { from_date, to_date, search, operator, locationId, tableNo, waiter, paymentMethod } = req.query;

    const limit = limitParam !== undefined ? parseInt(limitParam) : null;
    const offset = offsetParam !== undefined ? parseInt(offsetParam) : null;

    const whereCondition = {};

    // Fetch shop details (assuming only one shop)
    const shop = await Shop.findOne();

    // Date filters
    if (from_date && to_date) {
      const from = new Date(from_date);
      from.setHours(0, 0, 0, 0);

      const to = new Date(to_date);
      to.setHours(23, 59, 59, 999);

      whereCondition.createdAt = { [Op.between]: [from, to] };
    } else if (from_date) {
      const from = new Date(from_date);
      from.setHours(0, 0, 0, 0);
      whereCondition.createdAt = { [Op.gte]: from };
    } else if (to_date) {
      const to = new Date(to_date);
      to.setHours(23, 59, 59, 999);
      whereCondition.createdAt = { [Op.lte]: to };
    }

    // Search filter
    if (search) {
      whereCondition.orderNumber = { [Op.iLike]: `%${search}%` };
    }

    // Operator filters
    if (req.user.role === "OPERATOR") {
      whereCondition.operatorId = req.user.id;
    }

    if (operator) {
      whereCondition.operatorId = operator;
    }

    // Location filter
    if (locationId != null) {
      whereCondition.locationId = locationId;
    }

    // Table filter
    if (tableNo) {
      whereCondition.tableNo = tableNo;
    }

    // Waiter filter
    if (waiter) {
      whereCondition.waiter = waiter;
    }

    whereCondition.isDeleted = false;

    // Payment method filter
    if (paymentMethod) {
      const payments = await Payment.findAll({
        where: { paymentMethod },
        attributes: ["orderId"],
      });
      const orderIds = payments.map((p) => p.orderId);
      whereCondition.id = { [Op.in]: orderIds };
    }

    // Build query
    const queryOptions = {
      where: whereCondition,
      order: [["createdAt", "DESC"]],
      include: [
        { model: User, as: "operatorUser", attributes: ["id", "name"] },
        { model: Table, as: "table", attributes: ["id", "name"] },
        { model: Waiter, as: "waiterUser", attributes: ["id", "name"] },
        { model: Payment, as: "payments" },
      ],
    };

    if (limit !== null && offset !== null) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    // Execute query
    const { rows: orders, count: totalCount } = await Order.findAndCountAll(queryOptions);

    // Prepare payments map
    const orderIds = orders.map((order) => order.id);
    const payments = await Payment.findAll({
      where: { orderId: { [Op.in]: orderIds } },
    });

    const paymentsMap = payments.reduce((acc, payment) => {
      const orderId = payment.orderId;
      if (!acc[orderId]) acc[orderId] = [];
      acc[orderId].push(payment);
      return acc;
    }, {});

    // Map invoices and extra info
    const ordersWithInvoices = await Promise.all(
      orders.map(async (order) => {
        try {
          const orderObj = order.toJSON();
          orderObj.payments = paymentsMap[order.id] || [];

          orderObj.tableName = orderObj.table?.name || "N/A";
          orderObj.waiterName = orderObj.waiter?.name || "N/A";

          const invoice = await createInvoice(shop, orderObj);

          let isEdit = false;
          if (req.user.role === "ADMIN") {
            isEdit = true;
          } else if (req.user.role === "OPERATOR" && order.operatorId === req.user.id) {
            isEdit = true;
          }

          orderObj.isEdit = isEdit;
          orderObj.invoice = invoice;

          return orderObj;
        } catch (innerErr) {
          console.error(`Failed to process order ${order.id}:`, innerErr.message);
          return {
            ...order.toJSON(),
            payments: paymentsMap[order.id] || [],
            tableName: "N/A",
            invoice: null,
            error: "Invoice generation failed",
          };
        }
      })
    );

    res.status(200).json({
      success: true,
      data: ordersWithInvoices,
      total: totalCount,
    });
  } catch (error) {
    console.error("Error in getAllOrders:", error.message);
    res.status(500).json({ success: false, error: "Server error while fetching orders" });
  }
};
exports.getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    // Fetch shop details (assuming only one shop)
    const shop = await Shop.findOne();

    // Fetch the order with necessary relations
    const order = await Order.findOne({
      where: { id, isDeleted: false },
      include: [
        { model: User, as: "operator", attributes: ["id", "name"] },
        { model: Table, as: "table", attributes: ["id", "name"] },
        { model: Waiter, as: "waiter", attributes: ["id", "name"] },
        { model: Payment, as: "payments" }
      ],
    });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    // Find payments for this order
    const payments = await Payment.findAll({
      where: { orderId: id },
    });

    let tableName = "N/A";
    if (order.table) {
      tableName = order.table.name || "N/A";
    }

    let waiterName = "N/A";
    if (order.waiter) {
      waiterName = order.waiter.name || "N/A";
    }

    let invoice = null;
    try {
      invoice = await createInvoice(shop, {
        ...order.toJSON(),
        payments,
        tableName,
        waiterName,
      });
    } catch (err) {
      console.error("Invoice generation failed:", err.message);
    }

    res.status(200).json({
      success: true,
      data: {
        ...order.toJSON(),
        payments,
        tableName,
        waiterName,
        invoice,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

const getSalesAmount = (type, item) => {
  let amount = 0;
  if (type === "LINE") {
    amount += item?.basePrice ?? 0;
  } else if (type === "AC") {
    amount += item?.acPrice ?? 0;
  } else if (type === "PARCEL") {
    amount += item?.parcelPrice ?? 0;
  } else if (type === "HD") {
    amount += item?.hdPrice ?? 0;
  } else if (type === "SWIGGY") {
    amount += item?.swiggyPrice ?? 0;
  }
  return amount;
};

exports.salesReport = async (req, res) => {
  try {
    const {
      from_date,
      to_date,
      offset = 0,
      limit = 10,
      search = "",
      operator,
      locationId,
      productId,
      tableNo,
      waiter,
      orderType,
    } = req.query;

    const whereCondition = {};

    // 🗓️ Date filters
    if (from_date && to_date) {
      const from = new Date(from_date);
      from.setHours(0, 0, 0, 0);
      const to = new Date(to_date);
      to.setHours(23, 59, 59, 999);
      whereCondition.createdAt = { [Op.between]: [from, to] };
    } else if (from_date) {
      const from = new Date(from_date);
      from.setHours(0, 0, 0, 0);
      whereCondition.createdAt = { [Op.gte]: from };
    } else if (to_date) {
      const to = new Date(to_date);
      to.setHours(23, 59, 59, 999);
      whereCondition.createdAt = { [Op.lte]: to };
    }

    let UserName = null;
    if (req.user.role === "OPERATOR") {
      whereCondition.operatorId = req.user.id;
      UserName = await User.findOne({
        where: { id: req.user.id },
        include: [{ model: Location, as: "location", attributes: ["id", "name"] }],
        attributes: ["id", "name", "locationId"],
      });
    }

    if (operator) {
      whereCondition.operatorId = operator;
      UserName = await User.findOne({
        where: { id: operator },
        include: [{ model: Location, as: "location", attributes: ["id", "name"] }],
        attributes: ["id", "name", "locationId"],
      });
    }

    let locationid = "";
    if (locationId != null) {
      whereCondition.locationId = locationId;
      locationid = locationId;
    }

    if (productId) {
      whereCondition.items = { [Op.contains]: [{ productId }] }; // if items stored as JSONB
    }

    if (orderType != null) {
      whereCondition.orderType = orderType;
    }

    if (tableNo) whereCondition.tableNo = tableNo;
    if (waiter) whereCondition.waiter= waiter;

    whereCondition.isDeleted = false;

    // 🔍 Query orders
    const orders = await Order.findAll({
      where: whereCondition,
      order: [["createdAt", "DESC"]],
      include: [
        { model: User, as: "operator", attributes: ["id", "name"] },
        { model: Location, as: "location", attributes: ["id", "name"] },
      ],
    });

    // 🧾 Build productReport
    const productReport = {};

    for (const order of orders) {
      const orderItems = order.items || []; // assuming items is JSON array
      for (const item of orderItems) {
        const prodId = item.product?.id || item.productId || item.id || null;
        if (!prodId) continue;

        if (!productReport[prodId]) {
          const name = item.product?.name || item.name || "N/A";
          productReport[prodId] = {
            productId: prodId,
            productName: name,
            unitPrice: getSalesAmount(order?.orderType, item?.product),
            totalQty: 0,
            totalTax: 0,
            totalAmount: 0,
          };
        }

        productReport[prodId].totalQty += item.quantity || 0;
        productReport[prodId].totalTax += item.tax || 0;
        productReport[prodId].totalAmount +=
          (item.quantity || 0) * getSalesAmount(order?.orderType, item?.product);
      }
    }

    // 📦 Convert to array
    let result = Object.values(productReport);

    if (search && search.toString().trim() !== "") {
      const s = search.toString().toLowerCase();
      result = result.filter((p) =>
        (p.productName || "").toLowerCase().includes(s)
      );
    }

    // 💰 Totals
    let finalAmount = 0;
    let finalQty = 0;
    for (const p of result) {
      finalAmount += Number(p.totalAmount || 0);
      finalQty += Number(p.totalQty || 0);
    }

    const totalRecords = result.length;
    const start = parseInt(offset) || 0;
    const lim = parseInt(limit) || 10;
    const paginatedResult = result.slice(start, start + lim);

    // 🏪 Shop and location info
    const shop = await Shop.findOne();
    const locId = locationid || UserName?.locationId || null;
    const LocationDetails = locId
      ? await Location.findOne({ where: { id: locId } })
      : null;

    let address = "N/A";
    let phone = "N/A";
    let gstNumber = "N/A";
    let printType = "thermal";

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

    // ✅ Response
    res.status(200).json({
      success: true,
      data: paginatedResult,
      totalRecords,
      offset: start,
      limit: lim,
      finalAmount,
      finalQty,
      UserName: UserName?.name || null,
      location: LocationDetails?.name || null,
      from_date: from_date || null,
      to_date: to_date || null,
      businessName: shop?.name || "BUSINESS NAME",
      address,
      phone,
      gstNumber,
      printType,
      currencySymbol: shop?.currencySymbol || "₹",
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};


exports.salesReportwithOrdertype = async (req, res) => {
    try {
        const { from_date, to_date, offset = 0, limit = 10000, search = '', operator, locationId, productId, tableNo, waiter, orderType, paymentMethod } = req.query;

        const whereCondition = {};

        if (from_date && to_date) {
            const from = new Date(from_date);
            from.setHours(0, 0, 0, 0);
            const to = new Date(to_date);
            to.setHours(23, 59, 59, 999);
            whereCondition.createdAt = { $gte: from, $lte: to };
        } else if (from_date) {
            const from = new Date(from_date);
            from.setHours(0, 0, 0, 0);
            whereCondition.createdAt = { $gte: from };
        } else if (to_date) {
            const to = new Date(to_date);
            to.setHours(23, 59, 59, 999);
            whereCondition.createdAt = { $lte: to };
        }

        let UserName = null;
        if (req.user.role === "OPERATOR") {
            // const admins = await User.find({ role: "ADMIN" }).select('_id name');
            // whereCondition.operator = { $nin: admins.map(a => a._id) };
            whereCondition.operator = req.user.id;
            UserName = await User.findById(req.user.id)
                .select('name locationId')
                .populate({ path: 'locationId', select: 'name' });
        }

        if (operator) {
            whereCondition.operator = operator;
            UserName = await User.findById(operator)
                .select('name locationId')
                .populate({ path: 'locationId', select: 'name' });
        }

        let locationid = "";
        if (locationId != null) {
            whereCondition.locationId = locationId;
            locationid = locationId;
        }

        if (productId) {
            whereCondition['items.product'] = productId;
        }

        if (orderType != null) {
            whereCondition.orderType = orderType;
        }
        let table_name = "";
        let waiter_name = "";
        if (typeof tableNo === "string") {
            const cleantableNo = tableNo.trim().replace(/^['"]|['"]$/g, "");
            if (cleantableNo !== "" && mongoose.isValidObjectId(cleantableNo)) {
                whereCondition.tableNo = cleantableNo;
                const table_names = await Table.findById(cleantableNo);
                table_name = table_names?.name;
            }
        }
        if (typeof waiter === "string") {
            const cleanwaiter = waiter.trim().replace(/^['"]|['"]$/g, "");
            if (cleanwaiter !== "" && mongoose.isValidObjectId(cleanwaiter)) {
                whereCondition.waiter = cleanwaiter;
                const waiter_names = await Waiter.findById(cleanwaiter);
                waiter_name = waiter_names?.name;
            }
        }

        whereCondition.isDeleted = false;

        if (paymentMethod) {
            const orderIds = await Payment.find({ paymentMethod })
                .distinct("order");

            if (orderIds.length === 0) {
                return res.status(200).json({
                    success: true,
                    orderTypes: {},
                    finalAmount: 0,
                    finalQty: 0
                });
            }

            whereCondition._id = { $in: orderIds };
        }


        const query = Order.find(whereCondition)
            .sort({ createdAt: -1 })
            .populate("items.product")
            .populate("items.addons.addon")
            .populate("operator");

        const orders = await query.exec();

        // Initialize order type groups
        const orderTypeGroups = {
            LINE: {},
            PARCEL: {},
            HD: {},
            AC: {},
            SWIGGY: {}
        };

        // Group products by order type
        for (const order of orders) {
            const currentOrderType = order.orderType;

            if (!orderTypeGroups[currentOrderType]) {
                orderTypeGroups[currentOrderType] = {};
            }

            for (const item of order.items) {
                const key = item.product?._id?.toString() || item.product;

                // Pick correct unitPrice from Product based on orderType
                let priceToUse = item.unitPrice; // fallback
                if (item.product) {
                    switch (currentOrderType) {
                        case "LINE":
                        case "DINE-IN":
                        case "TAKE-AWAY":
                            priceToUse = item.product.basePrice;
                            break;
                        case "AC":
                            priceToUse = item.product.acPrice;
                            break;
                        case "HD":
                            priceToUse = item.product.hdPrice;
                            break;
                        case "PARCEL":
                            priceToUse = item.product.parcelPrice;
                            break;
                        case "SWIGGY":
                            priceToUse = item.product.swiggyPrice;
                            break;
                    }
                }

                if (!orderTypeGroups[currentOrderType][key]) {
                    orderTypeGroups[currentOrderType][key] = {
                        productId: item.product,
                        productName: item.name,
                        unitPrice: priceToUse,
                        totalQty: 0,
                        totalAmount: 0,
                        orderType: currentOrderType
                    };
                }

                orderTypeGroups[currentOrderType][key].totalQty += item.quantity;
                const lineSubtotal = priceToUse * item.quantity;
                orderTypeGroups[currentOrderType][key].totalAmount += lineSubtotal;
            }
        }

        // Convert to arrays and apply search filter
        const result = {};
        let finalAmount = 0;
        let finalQty = 0;

        for (const orderType in orderTypeGroups) {
            let typeResults = Object.values(orderTypeGroups[orderType]);

            // Apply search filter if provided
            if (search) {
                typeResults = typeResults.filter(p =>
                    p.productName.toLowerCase().includes(search.toLowerCase())
                );
            }

            // Calculate totals for this order type
            let typeAmount = 0;
            let typeQty = 0;

            for (const item of typeResults) {
                typeAmount += item.totalAmount;
                typeQty += item.totalQty;
            }

            // Apply pagination
            const paginatedResult = typeResults.slice(parseInt(offset), parseInt(offset) + parseInt(limit));

            result[orderType] = {
                data: paginatedResult,
                totalRecords: typeResults.length,
                totalAmount: typeAmount,
                totalQty: typeQty
            };

            finalAmount += typeAmount;
            finalQty += typeQty;
        }

        const shop = await Shop.findOne();
        const locId = locationid || UserName?.locationId?._id || null;
        const LocationDetails = await Location.findOne({ _id: locId });

        let address = "N/A";
        let phone = "N/A";
        let gstNumber = "N/A";
        let printType = "thermal";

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

        res.status(200).json({
            success: true,
            orderTypes: result,
            offset: parseInt(offset),
            limit: parseInt(limit),
            finalAmount,
            finalQty,
            UserName: UserName?.name || null,
            location: LocationDetails?.name || null,
            from_date: from_date || null,
            to_date: to_date || null,
            businessName: shop?.name || "BUSINESS NAME",
            address,
            phone,
            gstNumber,
            printType,
            currencySymbol: shop?.currencySymbol || "₹",
            table_name: table_name || "N/A",
            waiter_name: waiter_name || "N/A"
        });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.deleteOrder = async (req, res) => {
  try {
    const orderId = req?.params?.id;

    const order = await Order.findOne({ where: { id: orderId } });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    // Soft delete
    order.isDeleted = true;
    await order.save();

    res.status(200).json({
      success: true,
      message: "Order and related payments deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};



const createInvoice = async (shop, order) => {
  try {
    const date_new = new Date(order.createdAt);
    const dateStr = `${date_new.getFullYear()}${(date_new.getMonth() + 1)
      .toString()
      .padStart(2, "0")}${date_new.getDate().toString().padStart(2, "0")}`;

    // Collect product names from order items
    const productNames = order.items.map((i) => i.name);
    const products = await Product.findAll({
      where: { name: { [Op.in]: productNames } },
      attributes: ["id", "name", "tamilname"],
    });

    const productMap = Object.fromEntries(products.map((p) => [p.name, p.tamilname]));

    const subtotal = order.subtotal || 0;
    const tax = order.tax || 0;
    const currencySymbol = shop?.currencySymbol || "₹";
    const taxRatio = subtotal !== 0 ? tax / subtotal : 0;

    // Build invoice items
    const invoiceItems = (order.items || []).flatMap((item) => {
      const tamilname = productMap[item.name] || "";
      const itemSubtotal = item.subtotal || 0;
      const itemTaxPrice = itemSubtotal * taxRatio;
      const itemTotalPrice = itemSubtotal + itemTaxPrice;

      const baseItem = {
        name: item.name || "Unnamed Item",
        tamilname: tamilname || "",
        basePrice: item.unitPrice || 0,
        qty: item.quantity || 0,
        taxPrice: parseFloat(itemTaxPrice.toFixed(2)),
        totalPrice: parseFloat(itemTotalPrice.toFixed(2)),
        isAddon: false,
      };

      const addonItems = (item.addons || []).map((addon) => {
        const addonBaseTotal = addon.isFree
          ? 0
          : (addon.price || 0) * (addon.quantity || 1);
        const addonTaxPrice = addonBaseTotal * taxRatio;
        const addonTotalPrice = addonBaseTotal + addonTaxPrice;

        return {
          name: addon.name || "Addon",
          basePrice: addon.price || 0,
          qty: addon.quantity || 1,
          taxPrice: parseFloat(addonTaxPrice.toFixed(2)),
          totalPrice: parseFloat(addonTotalPrice.toFixed(2)),
          isAddon: true,
          isFree: addon.isFree || false,
        };
      });

      return [baseItem, ...addonItems];
    });

    // Get product IDs from order
    const productIds = order.items
      .map((item) => {
        if (item.product) return item.product.id || item.product;
        return null;
      })
      .filter(Boolean);

    // Fetch products with category (via associations)
    const productsWithCategory = await Product.findAll({
      where: { id: { [Op.in]: productIds } },
      include: [{ model: require("../../models").Category, as: "category", attributes: ["name"] }],
    });

    const chineseProducts = productsWithCategory.filter(
      (p) => p.category?.name?.toLowerCase() === "chinese"
    );

    const chineseProductIds = chineseProducts.map((p) => p.id);

    const kotItems = order.items
      .filter((item) => {
        if (!item.product) return false;
        const productId = item.product.id || item.product;
        return chineseProductIds.includes(productId);
      })
      .map((item) => ({
        name: item.name,
        quantity: item.quantity,
      }));

    // Group payments
    const groupedPayments = (order.payments || []).reduce((acc, curr) => {
      const method = curr.paymentMethod;
      const amount = parseFloat(curr.amount) || 0;
      if (!acc[method]) acc[method] = 0;
      acc[method] += amount;
      return acc;
    }, {});

    const formattedPayments =
      Object.entries(groupedPayments)
        .map(
          ([method, total]) =>
            `${method}: ${shop?.currencySymbol || "₹"}${total.toFixed(2)}`
        )
        .join(", ") || "N/A";

    const locId = order.locationId;
    const LocationDetails = await Location.findOne({ where: { id: locId } });

    const invoice = {
      businessName: shop?.name || "BUSINESS NAME",
      address: LocationDetails
        ? `${LocationDetails.address || ""}, ${LocationDetails.city || ""}, ${LocationDetails.state || ""} ${LocationDetails.zipCode || ""}`
        : "N/A",
      phone: LocationDetails?.contactNumber || "N/A",
      gstNumber: LocationDetails?.gstNumber || "N/A",
      currencySymbol,
      printType: LocationDetails?.printType || "thermal",
      thermalIp: LocationDetails?.thermalIp || "N/A",
      connectionType: LocationDetails?.connectionType || "N/A",
      ipAddress: LocationDetails?.ipAddress || "N/A",
      invoice_items: invoiceItems,
      kot_items: kotItems,
      subtotal: parseFloat(subtotal.toFixed(2)),
      salesTax: parseFloat(tax.toFixed(2)),
      total: parseFloat(order.total?.toFixed(2) || "0"),
      orderNumber: order.orderNumber || "N/A",
      date: date_new.toLocaleString("en-US", {
        timeZone: "Asia/Kolkata",
        hour12: true,
      }),
      paidBy: formattedPayments,
      transactionId: `TXN-${dateStr}-${Math.floor(Math.random() * 1000000)
        .toString()
        .padStart(6, "0")}`,
      tableNum: order?.tableName || "N/A",
      waiterNum: order?.waiterName || "N/A",
    };

    return invoice;
  } catch (err) {
    console.error("Error in createInvoice:", err.message);
    return null;
  }
};


// 🟢 Get All Counter Orders
exports.getAllCounterOrders = async (req, res) => {
  try {
    const limitParam = req.query.limit;
    const offsetParam = req.query.offset;
    const { fromDate, toDate, search, operator, locationId, tableNo, waiter, orderType } = req.query;

    const limit = limitParam !== undefined ? parseInt(limitParam) : 50;
    const offset = offsetParam !== undefined ? parseInt(offsetParam) : 0;

    const whereCondition = {};
    const shop = await Shop.findOne();

    // 🗓️ Date filtering
    if (fromDate && toDate) {
      const from = new Date(fromDate);
      from.setHours(0, 0, 0, 0);
      const to = new Date(toDate);
      to.setHours(23, 59, 59, 999);
      whereCondition.createdAt = { [Op.between]: [from, to] };
    } else if (fromDate) {
      const from = new Date(fromDate);
      from.setHours(0, 0, 0, 0);
      whereCondition.createdAt = { [Op.gte]: from };
    } else if (toDate) {
      const to = new Date(toDate);
      to.setHours(23, 59, 59, 999);
      whereCondition.createdAt = { [Op.lte]: to };
    }

    // 🔍 Search by order number suffix
    if (search) {
      const numericSearch = search.replace(/\D/g, "");
      whereCondition.orderNumber = { [Op.like]: `%${numericSearch}` };
    }

    // 👤 Role-based filters
    if (req.user.role === "OPERATOR") {
      whereCondition.operatorId = req.user.id;
    }
    if (operator) {
      whereCondition.operatorId = operator;
    }

    if (locationId != null) {
      whereCondition.locationId = locationId;
    }

    if (tableNo) {
      whereCondition.tableNo = tableNo;
    }
    if (waiter) {
      whereCondition.waiter= waiter;
    }

    if (orderType) {
      whereCondition.orderType = orderType;
    }

    whereCondition.isDeleted = false;

    // 🧾 Query orders
    const { count: totalCount, rows: orders } = await Order.findAndCountAll({
      where: whereCondition,
      order: [["createdAt", "DESC"]],
      include: [
        { model: User, as: "operator", attributes: ["id", "name"] },
        { model: Table, as: "table", attributes: ["id", "name"] },
        { model: Waiter, as: "waiter", attributes: ["id", "name"] },
      ],
      offset,
      limit,
    });

    const orderIds = orders.map((order) => order.id);

    const payments = await Payment.findAll({
      where: { orderId: { [Op.in]: orderIds } },
    });

    const paymentsMap = payments.reduce((acc, payment) => {
      const orderId = payment.orderId.toString();
      if (!acc[orderId]) acc[orderId] = [];
      acc[orderId].push(payment);
      return acc;
    }, {});

    const ordersWithInvoices = await Promise.all(
      orders.map(async (order) => {
        try {
          const orderObj = order.toJSON();
          orderObj.payments = paymentsMap[order.id] || [];
          orderObj.tableName = order.table?.name || "N/A";
          orderObj.waiterName = order.waiter?.name || "N/A";

          const invoice = await createInvoice(shop, orderObj);

          let isEdit = false;
          if (req.user.role === "ADMIN") {
            isEdit = true;
          } else if (
            req.user.role === "OPERATOR" &&
            order.operatorId === req.user.id
          ) {
            isEdit = true;
          }

          orderObj.isEdit = isEdit;
          orderObj.invoice = invoice;

          return orderObj;
        } catch (innerErr) {
          console.error(`Failed to process order ${order.id}:`, innerErr.message);
          return {
            ...order.toJSON(),
            payments: paymentsMap[order.id] || [],
            tableName: "N/A",
            waiterName: "N/A",
            invoice: null,
            error: "Invoice generation failed",
          };
        }
      })
    );

    res.status(200).json({
      success: true,
      data: ordersWithInvoices,
      total: totalCount,
    });
  } catch (error) {
    console.error("Error in getAllCounterOrders:", error.message);
    res.status(500).json({ success: false, error: "Server error while fetching orders" });
  }
};



exports.getLastOrder = async (req, res) => {
  try {
    let locationId;
    if (req.user.role === "ADMIN") {
      if (!req.query.locationId) {
        return res.status(400).json({
          success: false,
          message: "Location ID is required",
        });
      }
      locationId = req.query.locationId;
    } else {
      locationId = req.user.locationId;
    }

    const orders = await Order.findAll({
      where: { isDeleted: false, locationId },
      order: [["createdAt", "DESC"]],
      limit: 1,
    });

    res.status(200).json({ success: true, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};


// 🟢 Change Order Number
exports.changeOrderNumber = async (req, res) => {
  try {
    const { orderId } = req.body;
    let locationId;

    if (req.user.role === "ADMIN") {
      if (!req.query.locationId) {
        return res.status(400).json({
          success: false,
          message: "Location ID is required",
        });
      }
      locationId = req.query.locationId;
    } else {
      locationId = req.user.locationId;
    }

    const currentOrder = await Order.findOne({
      where: {
        orderSequence: orderId,
        locationId,
        isDeleted: false,
      },
    });

    if (!currentOrder) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    await Order.update(
      { isDeleted: true },
      {
        where: {
          locationId,
          isDeleted: false,
          createdAt: { [Op.gt]: currentOrder.createdAt },
        },
      }
    );

    res.status(200).json({
      success: true,
      message: "All orders after selected order updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};







