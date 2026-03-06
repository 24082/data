const TaxAndCharge = require('../../models').TaxAndCharge;
const Discount = require('../../models').Discount;
const Product = require('../../models').Product;
const Order = require('../../models').Order;
const Shop = require('../../models').Shop;
const Category = require('../../models').Category;
const Location = require('../../models').Location;
const User = require('../../models').User;
const { Op } = require('sequelize');
const moment = require("moment-timezone");
exports.calculateBill = async (req, res) => {
  try {
    const { items = [], isApplicableDiscount = false } = req.body;
    const orderType = req.body.orderType;

    // Fetch default taxes, active discounts, and shop info in parallel
    const [taxes, allDiscounts, shop] = await Promise.all([
      TaxAndCharge.findAll({ where: { isDefault: true } }),
      Discount.findAll({ 
        where: { isActive: true },
        include: [{ model: Product, as: 'applicableProducts' }]
      }),
      Shop.findOne()
    ]);

    if (!taxes.length) {
      return res.status(400).json({ error: "No default taxes configured" });
    }

    const inclusiveTaxes = taxes.filter(t => t.isInclusive);
    const exclusiveTaxes = taxes.filter(t => !t.isInclusive);
    const totalInclusiveRate = inclusiveTaxes.reduce((sum, tax) => sum + tax.percentage / 100, 0);

    const productIds = [...new Set(items.map(item => item._id))];
    const products = await Product.findAll({ where: { id: productIds } });
    const productMap = new Map(products.map(p => [p.id.toString(), p]));

    let stockData = new Map();
    let soldQuantities = {};

    // Stock maintenance logic
    if (shop?.stockMaintenance) {
      const stockEntries = await StockProduct.findAll({
        where: { productId: productIds },
        include: ['stock'] // association with stock table to get date
      });

      const orders = await Order.findAll({
        where: { 
          '$items.productId$': { [Op.in]: productIds },
          isDeleted: false
        },
        include: ['items'] // include order items
      });

      const today = new Date();
      today.setHours(0,0,0,0);
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      // Organize stock entries by product
      stockEntries.forEach(entry => {
        const pid = entry.productId.toString();
        if (!stockData.has(pid)) stockData.set(pid, []);
        stockData.get(pid).push(entry);
      });

      // Calculate sold quantities
      orders.forEach(order => {
        order.items.forEach(item => {
          const pid = item.productId.toString();
          const product = productMap.get(pid);
          if (!product) return;
          const isDaily = product.dailyStockClear;
          const orderDate = new Date(order.createdAt);

          if (isDaily && !(orderDate >= today && orderDate < tomorrow)) return;

          soldQuantities[pid] = (soldQuantities[pid] || 0) + item.quantity;
        });
      });
    }

    const normalizedOrderType = orderType.toUpperCase().replace(" ", "-");

    let totalSubtotal = 0;
    let totalTaxAmount = 0;
    let totalDiscountAmount = 0;
    let grandTotal = 0;

    const processedItems = items.map(item => {
      const product = productMap.get(item._id.toString());
      if (!product) throw new Error(`Product not found: ${item._id}`);

      // Determine price based on order type
      let newbasePrice = product.basePrice;
      switch(normalizedOrderType){
        case "PARCEL": newbasePrice = product.parcelPrice; break;
        case "AC": newbasePrice = product.acPrice; break;
        case "HD":
        case "SWIGGY": newbasePrice = product.hdPrice; break;
      }

      const base = newbasePrice * item.qty;
      const addons = (item.selectedAddons || []).reduce((sum, addon) => 
        sum + (addon.isFree ? 0 : (addon.price || 0) * (addon.quantity || 1)), 0
      );

      const addonDetails = (item.selectedAddons || []).map(addon => ({
        _id: addon._id,
        name: addon.name,
        price: addon.price || 0,
        quantity: addon.quantity || 1,
        isFree: addon.isFree || false,
        isAvailable: addon.isAvailable || false,
        total: addon.isFree ? 0 : (addon.price || 0) * (addon.quantity || 1)
      }));

      let itemTotal = base + addons;
      let itemSubtotal = itemTotal;
      let itemTaxAmount = 0;
      let itemDiscountAmount = 0;
      let bestDiscount = null;

      // Apply Discounts
      const applicableDiscounts = allDiscounts.filter(discount => {
        if (discount.isAllProducts) return item.qty >= discount.minimumQuantity;
        return discount.applicableProducts.some(p => p.id.toString() === item._id.toString()) 
          && item.qty >= discount.minimumQuantity;
      });

      if(applicableDiscounts.length){
        let maxDiscountAmount = 0;
        let bestDiscountDetails = null;

        for(const discount of applicableDiscounts){
          let discountAmount = discount.discountType === "FIXED" 
            ? discount.value 
            : (itemTotal * discount.value / 100);

          if(discount.maxDiscountAmount && discountAmount > discount.maxDiscountAmount){
            discountAmount = discount.maxDiscountAmount;
          }

          discountAmount = Math.min(discountAmount, itemTotal);

          if(discountAmount > maxDiscountAmount){
            maxDiscountAmount = discountAmount;
            bestDiscountDetails = {
              _id: discount.id,
              name: discount.name,
              type: discount.discountType,
              value: discount.value,
              amount: parseFloat(discountAmount.toFixed(2)),
              maxDiscountAmount: discount.maxDiscountAmount,
              minimumQuantity: discount.minimumQuantity
            };
          }
        }

        if(bestDiscountDetails && maxDiscountAmount > 0){
          itemDiscountAmount = maxDiscountAmount;
          if(isApplicableDiscount) itemTotal -= itemDiscountAmount;
          bestDiscount = bestDiscountDetails;
        }
      }

      // Apply Taxes
      const appliedTaxes = [];
      if(inclusiveTaxes.length){
        const baseAmount = itemTotal / (1 + totalInclusiveRate);
        const totalInclusiveTax = itemTotal - baseAmount;
        itemTaxAmount += totalInclusiveTax;

        inclusiveTaxes.forEach(tax => {
          const rate = tax.percentage / 100;
          const taxAmount = baseAmount * rate;
          appliedTaxes.push({
            name: tax.name,
            percentage: tax.percentage,
            amount: parseFloat(taxAmount.toFixed(2)),
            isInclusive: true
          });
        });
        itemSubtotal = baseAmount;
      } else itemSubtotal = itemTotal;

      exclusiveTaxes.forEach(tax => {
        const rate = tax.percentage / 100;
        const taxAmount = itemSubtotal * rate;
        itemTaxAmount += taxAmount;
        itemTotal += taxAmount;
        appliedTaxes.push({
          name: tax.name,
          percentage: tax.percentage,
          amount: parseFloat(taxAmount.toFixed(2)),
          isInclusive: false
        });
      });

      // Stock calculations
      let purchasedQty = 0, soldQty = 0, availableQuantity = 0;
      if(shop?.stockMaintenance && product.isStock){
        const today = new Date(); today.setHours(0,0,0,0);
        const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);

        const productStockEntries = stockData.get(item._id.toString()) || [];
        const relevantStockEntries = productStockEntries.filter(entry => {
          if(!product.dailyStockClear) return true;
          const stockDate = new Date(entry.stock.date);
          return stockDate >= today && stockDate < tomorrow;
        });

        purchasedQty = relevantStockEntries.reduce((sum, entry) => sum + (entry.qty || 0), 0);
        soldQty = soldQuantities[item._id.toString()] || 0;
        availableQuantity = purchasedQty - soldQty;
      }

      totalSubtotal += itemSubtotal;
      totalTaxAmount += itemTaxAmount;
      totalDiscountAmount += itemDiscountAmount;
      grandTotal += itemTotal;

      return {
        _id: item._id,
        name: item.name,
        qty: item.qty,
        image: item.image,
        basePrice: parseFloat((itemSubtotal/item.qty).toFixed(2)),
        addonTotal: parseFloat(addons.toFixed(2)),
        selectedAddons: addonDetails,
        subtotal: parseFloat(itemSubtotal.toFixed(2)),
        discountAmount: parseFloat(itemDiscountAmount.toFixed(2)),
        appliedDiscount: bestDiscount,
        availableDiscounts: applicableDiscounts.length,
        totalTax: parseFloat(itemTaxAmount.toFixed(2)),
        total: parseFloat(itemTotal.toFixed(2)),
        appliedTaxes,
        availableQuantity,
        purchasedQty,
        soldQty,
        stockMaintenance: shop?.stockMaintenance || false,
        isStock: product.isStock
      };
    });

    return res.json({
      items: processedItems,
      subtotal: parseFloat(totalSubtotal.toFixed(2)),
      totalDiscount: parseFloat(totalDiscountAmount.toFixed(2)),
      totalTax: parseFloat(totalTaxAmount.toFixed(2)),
      total: parseFloat(grandTotal.toFixed(2)),
      discountSummary: {
        totalDiscountsApplied: processedItems.filter(item => item.appliedDiscount).length,
        totalDiscountAmount: parseFloat(totalDiscountAmount.toFixed(2)),
        averageDiscountPerItem: processedItems.length 
          ? parseFloat((totalDiscountAmount / processedItems.length).toFixed(2))
          : 0
      }
    });

  } catch (err) {
    console.error("Billing calc error:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};


exports.getAvailableDiscounts = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.query;

    if (!productId) {
      return res.status(400).json({ error: "Product ID is required" });
    }

    // Fetch all active discounts including their applicable products
    const allDiscounts = await Discount.findAll({
      where: { isActive: true },
      include: [
        {
          model: Product,
          as: 'applicableProducts',
          attributes: ['id']
        }
      ]
    });

    // Filter discounts applicable to this product & quantity
    const applicableDiscounts = allDiscounts.filter(discount => {
      if (discount.isAllProducts) return quantity >= discount.minimumQuantity;

      const isProductApplicable = discount.applicableProducts.some(
        p => p.id.toString() === productId.toString()
      );
      return isProductApplicable && quantity >= discount.minimumQuantity;
    });

    const discountsWithAmounts = applicableDiscounts.map(discount => ({
      _id: discount.id,
      name: discount.name,
      discountType: discount.discountType,
      value: discount.value,
      maxDiscountAmount: discount.maxDiscountAmount,
      minimumQuantity: discount.minimumQuantity,
      isAllProducts: discount.isAllProducts
    }));

    return res.json({
      productId,
      quantity,
      availableDiscounts: discountsWithAmounts,
      totalAvailable: discountsWithAmounts.length
    });
  } catch (err) {
    console.error("Error fetching available discounts:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

exports.createOrder = async (req, res) => {
  const t = await Sequelize.transaction(); // Start transaction
  try {
    const {
      items,
      subtotal,
      tax,
      total,
      orderType,
      payments,
      date,
      tableNo,
      waiter,
      orderStatus,
      isDiscountApplied,
      discountAmount,
      tipAmount,
      locationId: reqLocationId
    } = req.body;

    const operator = req?.user?.id;
    if (!items?.length || !subtotal || !total || !operator || !orderType) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const normalizedOrderType = orderType.toUpperCase().replace(" ", "-");
    if (!["LINE", "PARCEL", "AC", "HD", "SWIGGY"].includes(normalizedOrderType)) {
      return res.status(400).json({ message: "Invalid orderType" });
    }

    // Validate items
    const productIds = items.map(item => item.product);
    const products = await Product.findAll({ where: { id: { [Op.in]: productIds } }, transaction: t });

    if (products.length !== items.length) {
      return res.status(400).json({ message: "One or more products not found" });
    }

    // Stock validation if shop uses stock
    const shop = await Shop.findOne({ transaction: t });
    if (shop?.stockMaintenance) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      const stockEntries = await StockProduct.findAll({
        where: { productId: { [Op.in]: productIds } },
        include: ['stockId'],
        transaction: t
      });

      const purchasedQuantities = {};
      products.forEach(product => {
        const relevantEntries = stockEntries.filter(entry => {
          if (entry.productId !== product.id) return false;
          if (product.dailyStockClear) {
            const stockDate = new Date(entry.stockId.date);
            return stockDate >= today && stockDate < tomorrow;
          }
          return true;
        });
        purchasedQuantities[product.id] = relevantEntries.reduce((sum, e) => sum + e.qty, 0);
      });

      // Calculate sold quantities
      const completedOrders = await Order.findAll({
        where: { orderStatus: 'COMPLETED', locationId: reqLocationId || req.user?.locationId },
        include: ['items'],
        transaction: t
      });

      const soldQuantities = {};
      completedOrders.forEach(order => {
        order.items.forEach(item => {
          const product = products.find(p => p.id === item.productId);
          const isDaily = product?.dailyStockClear;
          const orderDate = new Date(order.createdAt);
          if (isDaily && (orderDate < today || orderDate >= tomorrow)) return;
          soldQuantities[item.productId] = (soldQuantities[item.productId] || 0) + item.quantity;
        });
      });

      // Check requested quantities against available stock
      for (const item of items) {
        const product = products.find(p => p.id === item.product);
        if (product?.isStock) {
          const available = (purchasedQuantities[product.id] || 0) - (soldQuantities[product.id] || 0);
          if (item.quantity > available) {
            return res.status(400).json({ message: `Only ${available} unit(s) available for product ${product.name}` });
          }
        }
      }
    }

    // Generate order number
    const dateStr = new Date().toISOString().slice(0,10).replace(/-/g,"");
    const lastOrder = await Order.findOne({
      where: { locationId: reqLocationId || req.user?.locationId, orderNumber: { [Op.like]: `ORD-${dateStr}-%` } },
      order: [['orderNumber', 'DESC']],
      transaction: t
    });

    let sequenceNumber = 1;
    if (lastOrder) {
      const parts = lastOrder.orderNumber.split("-");
      sequenceNumber = parseInt(parts[2]) + 1;
    }
    const orderNumber = `ORD-${dateStr}-${sequenceNumber.toString().padStart(4, '0')}`;

    // Create order
    const order = await Order.create({
      orderNumber,
      subtotal,
      tax,
      total,
      operator,
      orderType: normalizedOrderType,
      tableNo,
      waiter,
      orderStatus,
      isDiscountApplied,
      discountAmount: isDiscountApplied ? discountAmount : 0,
      tipAmount,
      locationId: reqLocationId || req.user?.locationId,
      createdAt: date || new Date()
    }, { transaction: t });

    // Create order items
    for (const item of items) {
      await OrderItem.create({
        orderId: order.id,
        productId: item.product,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
        addons: item.addons || []
      }, { transaction: t });
    }

    // Handle payments
    const paymentDocs = [];
    if (orderStatus === "COMPLETED") {
      for (const payment of payments) {
        const paymentDoc = await Payment.create({
          orderId: order.id,
          paymentMethod: payment.method,
          amount: payment.amount,
          balanceAmount: payment.method === "CASH" ? payment.balanceAmount || 0 : 0,
          status: "COMPLETED",
          createdAt: new Date()
        }, { transaction: t });
        paymentDocs.push(paymentDoc);
      }
    }

    await t.commit(); // Commit transaction

    return res.status(201).json({
      message: "Order created successfully",
      order,
      payments: paymentDocs
    });

  } catch (error) {
    await t.rollback();
    console.error("Error creating order:", error);
    return res.status(500).json({ message: error.message || "Server error" });
  }
};



exports.updateOrder = async (req, res) => {
  const t = await Sequelize.transaction();
  try {
    const orderId = req.params.id;
    const {
      items,
      subtotal,
      tax,
      total,
      orderType,
      tableNo,
      waiter,
      date,
      orderStatus,
      tipAmount,
      discountAmount,
      isDiscountApplied,
      payments: incomingPayments
    } = req.body;
    const operator = req?.user?.id;

    if (!orderId) return res.status(400).json({ message: "Order ID is required" });
    if (!items?.length || !subtotal || total == null || !operator || !orderType) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const normalizedOrderType = orderType.toUpperCase().replace(" ", "-");
    if (!["LINE","PARCEL","AC","HD","SWIGGY"].includes(normalizedOrderType)) {
      return res.status(400).json({ message: "Invalid orderType" });
    }

    // Validate each item
    const productIds = items.map(i => i.product);
    const products = await Product.findAll({ where: { id: { [Op.in]: productIds } }, transaction: t });
    if (products.length !== items.length) {
      return res.status(400).json({ message: "One or more products not found" });
    }

    if ((normalizedOrderType === "LINE" || normalizedOrderType === "AC") && !tableNo) {
      return res.status(400).json({ message: "Table number is required" });
    }
    if ((normalizedOrderType === "LINE" || normalizedOrderType === "AC") && !waiter) {
      return res.status(400).json({ message: "Waiter ID is required" });
    }

    const validatedTipAmount = tipAmount && tipAmount > 0 ? parseFloat(tipAmount) : 0;

    // Validate payments
    if (incomingPayments?.length) {
      for (const payment of incomingPayments) {
        if (!payment.method || !payment.amount) return res.status(400).json({ message: "Please select payment method" });
        if (!["CASH","CARD","UPI"].includes(payment.method)) return res.status(400).json({ message: "Invalid payment method" });
        if (payment.amount <= 0) return res.status(400).json({ message: "Payment amount must be greater than 0" });
        if (payment.method === "CASH" && payment.balanceAmount < 0) return res.status(400).json({ message: "Balance amount cannot be negative for CASH payments" });
      }
    }

    const order = await Order.findByPk(orderId, { include: ['items'], transaction: t });
    if (!order) return res.status(404).json({ message: "Order not found" });

    // --- STOCK VALIDATION ---
    const shop = await Shop.findOne({ transaction: t });
    if (shop?.stockMaintenance) {
      const today = new Date(); today.setHours(0,0,0,0);
      const tomorrow = new Date(today); tomorrow.setDate(today.getDate()+1);

      const stockEntries = await StockProduct.findAll({
        where: { productId: { [Op.in]: productIds } },
        include: ['stockId'],
        transaction: t
      });

      const purchasedQuantities = {};
      products.forEach(product => {
        const relevant = stockEntries.filter(e => e.productId === product.id && (!product.dailyStockClear || (new Date(e.stockId.date) >= today && new Date(e.stockId.date) < tomorrow)));
        purchasedQuantities[product.id] = relevant.reduce((sum, e) => sum + e.qty, 0);
      });

      // sold quantities (excluding current order)
      const otherOrders = await Order.findAll({
        where: { id: { [Op.ne]: order.id }, locationId: req?.user?.locationId || req.body?.locationId, isDeleted: false },
        include: ['items'],
        transaction: t
      });

      const soldQuantities = {};
      otherOrders.forEach(o => o.items.forEach(item => {
        const product = products.find(p => p.id === item.productId);
        const isDaily = product?.dailyStockClear;
        const orderDate = new Date(o.createdAt);
        if (isDaily && (orderDate < today || orderDate >= tomorrow)) return;
        soldQuantities[item.productId] = (soldQuantities[item.productId] || 0) + item.quantity;
      }));

      // Check requested quantities
      const existingItemsMap = {};
      order.items.forEach(item => {
        existingItemsMap[item.productId] = (existingItemsMap[item.productId] || 0) + item.quantity;
      });

      for (const item of items) {
        const product = products.find(p => p.id === item.product);
        if (product?.isStock) {
          const existingQty = existingItemsMap[item.product] || 0;
          const additionalNeeded = item.quantity - existingQty;
          const available = (purchasedQuantities[item.product] || 0) - (soldQuantities[item.product] || 0);
          if (additionalNeeded > available) {
            return res.status(400).json({ message: `Cannot increase quantity from ${existingQty} to ${item.quantity}. Only ${available} additional unit(s) available for product: ${product.name}` });
          }
        }
      }
    }

    // --- TAX CALCULATION ---
    let finalTaxes = [];
    if (tax) {
      const taxes = await TaxAndCharge.findAll({ where: { isDefault: true }, transaction: t });
      const inclusiveTaxes = taxes.filter(t => t.isInclusive);
      const exclusiveTaxes = taxes.filter(t => !t.isInclusive);

      let inclusiveResults = [];
      if (inclusiveTaxes.length) {
        const totalRate = inclusiveTaxes.reduce((sum,t)=>sum+t.percentage,0);
        const baseWithoutTax = (subtotal + tax) / (1 + totalRate / 100);
        inclusiveResults = inclusiveTaxes.map(tax => ({
          name: tax.name,
          percentage: tax.percentage,
          amount: parseFloat((baseWithoutTax * (tax.percentage/100)).toFixed(2))
        }));
      }

      const exclusiveResults = exclusiveTaxes.map(tax => ({
        name: tax.name,
        percentage: tax.percentage,
        amount: parseFloat((subtotal * (tax.percentage/100)).toFixed(2))
      }));

      finalTaxes = [...inclusiveResults, ...exclusiveResults];
    }

    // --- UPDATE ORDER ---
    await order.update({
      subtotal, tax, total, tipAmount: validatedTipAmount,
      orderType: normalizedOrderType, orderStatus, tableNo, waiter,
      finalTaxes, operator, isDiscountApplied, discountAmount: isDiscountApplied ? discountAmount : 0,
      locationId: req?.user?.locationId || req?.body?.locationId,
      updatedAt: new Date()
    }, { transaction: t });

    // Replace all items
    await OrderItem.destroy({ where: { orderId: order.id }, transaction: t });
    for (const item of items) {
      await OrderItem.create({
        orderId: order.id,
        productId: item.product,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
        addons: item.addons || []
      }, { transaction: t });
    }

    // --- PAYMENTS ---
    const paymentDocs = [];
    if (incomingPayments?.length) {
      await Payment.destroy({ where: { orderId: order.id }, transaction: t });
      for (const payment of incomingPayments) {
        const paymentDoc = await Payment.create({
          orderId: order.id,
          paymentMethod: payment.method,
          amount: payment.amount,
          balanceAmount: payment.method === "CASH" ? payment.balanceAmount || 0 : 0,
          status: "COMPLETED",
          createdAt: new Date()
        }, { transaction: t });
        paymentDocs.push(paymentDoc);
      }
    }

    await t.commit();

    return res.status(200).json({
      message: "Order updated successfully",
      order,
      payments: paymentDocs
    });

  } catch (err) {
    await t.rollback();
    console.error("Error updating order:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
};



async function processRefund(order, refundAmount, operator) {
  if (!order || !refundAmount || refundAmount <= 0) {
    throw new Error("Invalid order or refund amount");
  }

  return await sequelize.transaction(async (t) => {
    // Fetch completed payments for the order
    const completedPayments = await Payment.findAll({
      where: {
        orderId: order.id,
        status: "COMPLETED",
      },
      transaction: t,
    });

    if (!completedPayments.length) {
      throw new Error("No completed payments found to refund");
    }

    // Calculate total paid including previous refunds
    const allPayments = await Payment.findAll({
      where: { orderId: order.id },
      transaction: t,
    });

    const totalPaid = allPayments.reduce((sum, payment) => {
      const paidAmount = parseFloat(payment.amount) || 0;
      const balance = parseFloat(payment.balanceAmount) || 0;

      if (paidAmount < 0) return sum + paidAmount; // previous refund
      return sum + (paidAmount - balance);
    }, 0);

    if (refundAmount > totalPaid) {
      throw new Error(
        `Refund amount (₹${refundAmount.toFixed(
          2
        )}) exceeds total paid (₹${totalPaid.toFixed(2)})`
      );
    }

    // Create refund record
    const refundPayment = await Payment.create(
      {
        orderId: order.id,
        paymentMethod: "CASH", // default refund method
        amount: -refundAmount,
        balanceAmount: 0,
        status: "REFUNDED",
        transactionId: `REF-${Date.now()}-${Math.floor(Math.random() * 1000)
          .toString()
          .padStart(3, "0")}`,
        createdAt: new Date(),
        updatedAt: new Date(),
        operatorId: operator || null,
      },
      { transaction: t }
    );

    // Refund breakdown (tip vs order)
    let refundBreakdown = {
      refundedToOrder: refundAmount,
      refundedToTip: 0,
    };

    if (order.tipAmount && order.tipAmount > 0) {
      const previousTipAmount = parseFloat(order.tipAmount) || 0;
      const tipRefund = Math.min(refundAmount, previousTipAmount);
      refundBreakdown.refundedToTip = tipRefund;
      refundBreakdown.refundedToOrder = refundAmount - tipRefund;
    }

    return {
      totalRefund: refundAmount,
      refundByMethod: { CASH: refundAmount },
      refundBreakdown,
      refundPayments: [
        {
          id: refundPayment.id,
          paymentMethod: refundPayment.paymentMethod,
          amount: refundPayment.amount,
          transactionId: refundPayment.transactionId,
          status: refundPayment.status,
          createdAt: refundPayment.createdAt,
        },
      ],
      message: `Refund of ₹${refundAmount.toFixed(
        2
      )} processed successfully via CASH`,
    };
  });
}


const printOrderReport = async (req, res) => {
  try {
    const { from, to, location, operatorId } = req.query;
    let operatorDetails;

    if (!from || !to) {
      return res.status(400).json({ success: false, message: "From and To dates are required" });
    }

    // Convert input IST times into UTC Date objects
    const fromUtc = moment.tz(from, "YYYY-MM-DD hh:mm A", "Asia/Kolkata").utc().toDate();
    const toUtc = moment.tz(to, "YYYY-MM-DD hh:mm A", "Asia/Kolkata").utc().toDate();

    // Build Sequelize query
    const whereClause = {
      createdAt: { [Op.between]: [fromUtc, toUtc] },
      isDeleted: false,
    };

    if (location) {
      whereClause.locationId = location;
    }

    if (operatorId) {
      whereClause.operatorId = operatorId;
      operatorDetails = await User.findByPk(operatorId);
    }

    // Select only orderNumber and total
    const orders = await Order.findAll({
      where: whereClause,
      attributes: ["id", "orderNumber", "total", "createdAt"],
      order: [["createdAt", "ASC"]],
      raw: true,
    });

    console.log("Query range (UTC):", fromUtc, "→", toUtc);
    console.log("Orders found:", orders.length);

    return res.status(200).json({
      success: true,
      response: orders,
      operatorName: operatorDetails?.name,
      queryRangeUtc: { from: fromUtc, to: toUtc }, // for debugging
    });
  } catch (err) {
    console.error("Error printing order report:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};




module.exports.printOrderReport = printOrderReport;
const printSalesReport = async (req, res) => {
  try {
    const { from, to, location, operatorId, orderType } = req.query;
    let operatorDetails = null;

    // Convert IST dates to UTC
    const fromUtc = from
      ? moment.tz(from, "YYYY-MM-DD HH:mm", "Asia/Kolkata").utc().toDate()
      : null;
    const toUtc = to
      ? moment.tz(to, "YYYY-MM-DD HH:mm", "Asia/Kolkata").utc().toDate()
      : null;

    // Filter for Orders
    const whereClause = { isDeleted: false };

    if (fromUtc && toUtc) {
      whereClause.createdAt = { [Op.between]: [fromUtc, toUtc] };
    }
    if (location) {
      whereClause.locationId = location;
    }
    if (operatorId) {
      whereClause.operatorId = operatorId;
      operatorDetails = await User.findByPk(operatorId);
    }
    if (orderType) {
      whereClause.orderType = orderType;
    }

    // Fetch all orders with items and product details
    const orders = await Order.findAll({
      where: whereClause,
      include: [
        {
          model: Product,
          as: "products", // Assuming Order has many Products through items
          attributes: [
            "id",
            "basePrice",
            "acPrice",
            "hdPrice",
            "swiggyPrice",
            "parcelPrice",
          ],
          through: {
            attributes: ["quantity", "name"], // From the join table (items)
          },
        },
      ],
    });

    // Flatten items and calculate price per order type
    const flattened = [];
    orders.forEach((order) => {
      const orderType = order.orderType;
      order.products.forEach((product) => {
        const quantity = product.OrderProduct.quantity || 0;
        const name = product.OrderProduct.name || product.name;

        let itemPrice = product.basePrice;
        switch (orderType) {
          case "AC":
            itemPrice = product.acPrice || product.basePrice;
            break;
          case "HD":
            itemPrice = product.hdPrice || product.basePrice;
            break;
          case "SWIGGY":
            itemPrice = product.swiggyPrice || product.basePrice;
            break;
          case "PARCEL":
            itemPrice = product.parcelPrice || product.basePrice;
            break;
        }

        flattened.push({
          orderType,
          productId: product.id,
          name,
          totalQuantity: quantity,
          totalAmount: quantity * itemPrice,
        });
      });
    });

    // Group by orderType
    const grouped = flattened.reduce((acc, item) => {
      if (!acc[item.orderType]) acc[item.orderType] = [];
      acc[item.orderType].push({
        productId: item.productId,
        name: item.name,
        totalQuantity: item.totalQuantity,
        totalAmount: item.totalAmount,
      });
      return acc;
    }, {});

    return res.status(200).json({
      success: true,
      operator: operatorDetails || null,
      response: grouped,
    });
  } catch (err) {
    console.error("Error in printSalesReport:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};



module.exports.printSalesReport = printSalesReport;


exports.calculateBillCounter = async (req, res) => {
  try {
    const { items = [], isApplicableDiscount = false, orderType } = req.body;

    // 1. Preload taxes and discounts
    const taxes = await TaxAndCharge.findAll({ where: { isDefault: true } });
    if (!taxes.length) return res.status(400).json({ error: "No default taxes configured" });

    const allDiscounts = await Discount.findAll({
      where: { isActive: true },
      include: ["applicableProducts"], // assumes Discount has many-to-many with Product
    });

    // 2. Preload products for all items
    const productIds = items.map(i => i._id);
    const products = await Product.findAll({ where: { id: { [Op.in]: productIds } } });
    const productMap = new Map(products.map(p => [p.id.toString(), p]));

    // 3. Preload stock entries
    const stockEntries = await StockProduct.findAll({
      where: { productId: { [Op.in]: productIds } },
      include: ["stock"], // assumes StockProduct has relation 'stock' with date
    });

    // 4. Preload orders containing these products
    const orders = await Order.findAll({
      where: { isDeleted: false },
      include: [{
        association: "items",
        where: { productId: { [Op.in]: productIds } },
        include: ["product"]
      }]
    });

    const shop = await Shop.findOne();

    // Track totals
    let totalSubtotal = 0, totalTaxAmount = 0, totalDiscountAmount = 0, grandTotal = 0;
    const today = moment().startOf("day").toDate();
    const tomorrow = moment(today).add(1, "day").toDate();

    const processedItems = await Promise.all(
      items.map(async (item) => {
        const product = productMap.get(item._id.toString());
        if (!product) return null;

        // --- PRICE BASED ON ORDER TYPE ---
        const normalizedOrderType = (orderType || "").toUpperCase().replace(" ", "-");
        let basePrice = product.basePrice;
        switch (normalizedOrderType) {
          case "LINE": basePrice = product.basePrice; break;
          case "PARCEL": basePrice = product.parcelPrice; break;
          case "AC": basePrice = product.acPrice; break;
          case "HD": basePrice = product.hdPrice; break;
          case "SWIGGY": basePrice = product.swiggyPrice; break;
        }

        const grossBase = basePrice * item.qty;

        // --- ADDONS ---
        const addons = (item.selectedAddons || []).reduce((sum, addon) =>
          sum + (addon.isFree ? 0 : (addon.price || 0) * (addon.quantity || 1)), 0
        );

        const addonDetails = (item.selectedAddons || []).map(addon => ({
          _id: addon._id,
          name: addon.name,
          price: addon.price || 0,
          quantity: addon.quantity || 1,
          isFree: addon.isFree || false,
          isAvailable: addon.isAvailable || false,
          total: addon.isFree ? 0 : (addon.price || 0) * (addon.quantity || 1),
        }));

        let grossAmount = grossBase + addons;
        let netAmount = grossAmount;
        let discountAmount = 0;
        let appliedDiscount = null;

        // --- DISCOUNTS ---
        const applicableDiscounts = allDiscounts.filter(discount => {
          if (discount.isAllProducts) return item.qty >= discount.minimumQuantity;
          return discount.applicableProducts.some(p => p.id.toString() === item._id.toString()) &&
                 item.qty >= discount.minimumQuantity;
        });

        if (applicableDiscounts.length > 0) {
          let maxDiscountAmount = 0;
          let bestDiscountDetails = null;

          for (const discount of applicableDiscounts) {
            let dAmount = 0;
            if (discount.discountType === "FIXED") dAmount = discount.value;
            else if (discount.discountType === "PERCENTAGE") dAmount = (grossAmount * discount.value) / 100;

            if (discount.maxDiscountAmount && dAmount > discount.maxDiscountAmount)
              dAmount = discount.maxDiscountAmount;

            dAmount = Math.min(dAmount, grossAmount);

            if (dAmount > maxDiscountAmount) {
              maxDiscountAmount = dAmount;
              bestDiscountDetails = {
                _id: discount.id,
                name: discount.name,
                type: discount.discountType,
                value: discount.value,
                amount: +dAmount.toFixed(2),
                maxDiscountAmount: discount.maxDiscountAmount,
                minimumQuantity: discount.minimumQuantity,
              };
            }
          }

          if (bestDiscountDetails && maxDiscountAmount > 0) {
            discountAmount = maxDiscountAmount;
            if (isApplicableDiscount) netAmount -= discountAmount;
            appliedDiscount = bestDiscountDetails;
          }
        }

        // --- TAXES ---
        let taxAmount = 0;
        let finalAmount = netAmount;
        let taxableAmount = netAmount;
        const appliedTaxes = [];

        const inclusiveTaxes = taxes.filter(t => t.isInclusive);
        const exclusiveTaxes = taxes.filter(t => !t.isInclusive);

        if (inclusiveTaxes.length > 0) {
          const totalRate = inclusiveTaxes.reduce((sum, t) => sum + t.percentage, 0);
          const baseAmount = netAmount * (100 / (100 + totalRate));
          const inclusiveTotalTax = netAmount - baseAmount;

          inclusiveTaxes.forEach(t => {
            const portion = inclusiveTotalTax * (t.percentage / totalRate);
            taxAmount += portion;
            appliedTaxes.push({
              name: t.name,
              percentage: t.percentage,
              amount: +portion.toFixed(2),
              isInclusive: true,
            });
          });

          taxableAmount = baseAmount;
        }

        for (const tax of exclusiveTaxes) {
          const portion = taxableAmount * (tax.percentage / 100);
          taxAmount += portion;
          finalAmount += portion;
          appliedTaxes.push({
            name: tax.name,
            percentage: tax.percentage,
            amount: +portion.toFixed(2),
            isInclusive: false,
          });
        }

        // --- STOCK CALCULATION ---
        const relevantStocks = stockEntries.filter(entry =>
          entry.productId.toString() === item._id.toString() &&
          (!product.dailyStockClear || (entry.stock.date >= today && entry.stock.date < tomorrow))
        );
        const purchasedQty = relevantStocks.reduce((sum, e) => sum + (e.qty || 0), 0);

        let soldQty = 0;
        orders.forEach(order =>
          order.items.forEach(orderItem => {
            const p = orderItem.product;
            if (!p || p.id.toString() !== item._id.toString()) return;

            const orderDate = new Date(order.createdAt);
            if (p.dailyStockClear) {
              if (orderDate >= today && orderDate < tomorrow) soldQty += orderItem.quantity;
            } else soldQty += orderItem.quantity;
          })
        );

        // --- AGGREGATE TOTALS ---
        totalSubtotal += taxableAmount;
        totalTaxAmount += taxAmount;
        totalDiscountAmount += discountAmount;
        grandTotal += finalAmount;

        return {
          _id: item._id,
          name: item.name,
          qty: item.qty,
          image: item.image,
          basePrice: +(taxableAmount / item.qty).toFixed(2),
          addonTotal: +addons.toFixed(2),
          selectedAddons: addonDetails,
          subtotal: +taxableAmount.toFixed(2),
          discountAmount: +discountAmount.toFixed(2),
          appliedDiscount,
          availableDiscounts: applicableDiscounts.length,
          totalTax: +taxAmount.toFixed(2),
          total: +finalAmount.toFixed(2),
          appliedTaxes,
          availableQuantity: shop.stockMaintenance && product.isStock ? purchasedQty - soldQty : 0,
          purchasedQty,
          soldQty,
          stockMaintenance: shop.stockMaintenance,
          isEditingOrder: item.isEditingOrder,
          originalQty: item.originalQty,
          isStock: product.isStock,
        };
      })
    );

    return res.json({
      items: processedItems.filter(Boolean),
      subtotal: +totalSubtotal.toFixed(2),
      totalDiscount: +totalDiscountAmount.toFixed(2),
      totalTax: +totalTaxAmount.toFixed(2),
      total: +grandTotal.toFixed(2),
      discountSummary: {
        totalDiscountsApplied: processedItems.filter(i => i?.appliedDiscount).length,
        totalDiscountAmount: +totalDiscountAmount.toFixed(2),
        averageDiscountPerItem: processedItems.length > 0 ? +(totalDiscountAmount / processedItems.length).toFixed(2) : 0,
      },
    });

  } catch (err) {
    console.error("Billing calc error:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};


